import { db } from '@/lib/db';
import { currentUser, publicUser, jsonError, hashPassword } from '@/lib/auth';
import { unreadCounts } from '@/lib/data';
import { cleanGrade, normalizeKlass } from '@/lib/grades';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const u = currentUser();
  if (!u) return Response.json({ user: null }, { status: 200 });
  const d = db();
  const stats = {
    posts: d.prepare('SELECT COUNT(*) AS c FROM posts WHERE user_id = ?').get(u.id)?.c || 0,
    comments: d.prepare('SELECT COUNT(*) AS c FROM comments WHERE user_id = ?').get(u.id)?.c || 0,
    boards: d.prepare('SELECT COUNT(*) AS c FROM boards WHERE user_id = ?').get(u.id)?.c || 0,
    friends: d.prepare('SELECT COUNT(*) AS c FROM friendships WHERE a_id = ? OR b_id = ?').get(u.id, u.id)?.c || 0,
    likesReceived: d.prepare('SELECT COUNT(*) AS c FROM likes l JOIN posts p ON p.id = l.post_id WHERE p.user_id = ?').get(u.id)?.c || 0,
  };
  return Response.json({ user: publicUser(u), stats, badges: unreadCounts(u) });
}

export async function PATCH(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const body = await req.json().catch(() => ({}));
  const d = db();

  if (body.nickname !== undefined) {
    const nick = String(body.nickname).trim().slice(0, 12);
    if (nick.length < 1) return jsonError('昵称不能为空');
    d.prepare('UPDATE users SET nickname = ? WHERE id = ?').run(nick, u.id);
  }
  if (body.bio !== undefined) {
    d.prepare('UPDATE users SET bio = ? WHERE id = ?').run(String(body.bio).slice(0, 80), u.id);
  }
  if (body.grade !== undefined) {
    // 年级只接受初一到高三，其它值一律清空
    d.prepare('UPDATE users SET grade = ? WHERE id = ?').run(cleanGrade(body.grade), u.id);
  }
  if (body.klass !== undefined) {
    // 班级归一成「N班」，兼容旧数据里的 6 / 二 / 二班
    d.prepare('UPDATE users SET klass = ? WHERE id = ?').run(normalizeKlass(body.klass).slice(0, 20), u.id);
  }
  if (body.avatarSeed !== undefined) {
    d.prepare('UPDATE users SET avatar_seed = ? WHERE id = ?').run(Number(body.avatarSeed) || 0, u.id);
  }
  const fresh = d.prepare('SELECT * FROM users WHERE id = ?').get(u.id);
  return Response.json({ ok: true, user: publicUser(fresh) });
}
