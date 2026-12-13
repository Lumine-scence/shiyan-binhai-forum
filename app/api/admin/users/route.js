import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { currentUser, jsonError, isAdmin, publicUser, hashPassword } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 永久禁言用一个远期时间表示，避免 0 被当成「没禁言」
const FOREVER = 4102444800000; // 2100-01-01

function guard() {
  const u = currentUser();
  if (!u) return { error: jsonError('未登录', 401) };
  if (!isAdmin(u)) return { error: jsonError('需要管理员权限', 403) };
  return { me: u };
}

export async function GET(req) {
  const { error } = guard();
  if (error) return error;
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').trim();
  const d = db();
  const rows = q
    ? d.prepare(`
        SELECT u.*, (SELECT COUNT(*) FROM posts p WHERE p.user_id = u.id) AS post_count
        FROM users u
        WHERE u.nickname LIKE ? OR CAST(u.number AS TEXT) LIKE ?
        ORDER BY u.number LIMIT 100
      `).all(`%${q}%`, `%${q}%`)
    : d.prepare(`
        SELECT u.*, (SELECT COUNT(*) FROM posts p WHERE p.user_id = u.id) AS post_count
        FROM users u ORDER BY u.number LIMIT 100
      `).all();
  return Response.json({
    users: rows.map((r) => ({
      ...publicUser(r),
      deactivated: !!r.deactivated,
      postCount: r.post_count || 0,
    })),
  });
}

// 统一入口：{ id, action: mute | unmute | ban | unban, minutes }
// 或 { id, action: promote | demote }（调整管理员身份）
export async function PATCH(req) {
  const { me, error } = guard();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const d = db();
  const target = d.prepare('SELECT * FROM users WHERE id = ?').get(Number(body.id));
  if (!target) return jsonError('用户不存在', 404);
  if (target.id === me.id) return jsonError('不能对自己执行该操作', 400);

  const action = String(body.action || '');

  // 角色变更：管理员可以给他人升/降权限（自己无论如何都改不了）
  if (action === 'promote' || action === 'demote') {
    const role = action === 'promote' ? 'admin' : 'member';
    if (target.role === role) return Response.json({ ok: true, role, unchanged: true });
    d.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, target.id);
    return Response.json({ ok: true, role });
  }

  // 重置密码：8 位小写字母，只在这次响应里返回明文
  if (action === 'resetpwd') {
    if (target.role === 'admin') return jsonError('不能重置其他管理员的密码', 403);
    const chars = 'abcdefghijklmnopqrstuvwxyz';
    const bytes = crypto.randomBytes(8);
    let password = '';
    for (const b of bytes) password += chars[b % 26];
    d.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(password), target.id);
    // 重置后强制下线，避免旧会话继续有效
    d.prepare('DELETE FROM sessions WHERE user_id = ?').run(target.id);
    return Response.json({ ok: true, password, nickname: target.nickname, number: target.number });
  }

  if (target.role === 'admin') return jsonError('不能对其他管理员执行该操作', 403);

  if (action === 'mute') {
    const minutes = Number(body.minutes);
    const until = minutes === -1 ? FOREVER : Date.now() + Math.max(1, minutes) * 60000;
    d.prepare('UPDATE users SET muted_until = ? WHERE id = ?').run(until, target.id);
    return Response.json({ ok: true, mutedUntil: until });
  }

  if (action === 'unmute') {
    d.prepare('UPDATE users SET muted_until = 0 WHERE id = ?').run(target.id);
    return Response.json({ ok: true, mutedUntil: 0 });
  }

  if (action === 'ban') {
    d.prepare('UPDATE users SET deactivated = 1 WHERE id = ?').run(target.id);
    // 封号后立刻失效所有登录态
    d.prepare('DELETE FROM sessions WHERE user_id = ?').run(target.id);
    return Response.json({ ok: true, deactivated: true });
  }

  if (action === 'unban') {
    d.prepare('UPDATE users SET deactivated = 0 WHERE id = ?').run(target.id);
    return Response.json({ ok: true, deactivated: false });
  }

  return jsonError('未知操作');
}
