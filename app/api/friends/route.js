import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';
import { notify } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const d = db();
  const friends = d.prepare(`
    SELECT u.* FROM friendships f
    JOIN users u ON u.id = CASE WHEN f.a_id = ? THEN f.b_id ELSE f.a_id END
    WHERE f.a_id = ? OR f.b_id = ?
    ORDER BY u.nickname
  `).all(u.id, u.id, u.id).map((r) => ({
    id: r.id, nickname: r.nickname, number: r.number, avatarSeed: r.avatar_seed, avatarPath: r.avatar_path, role: r.role,
  }));
  const incoming = d.prepare(`
    SELECT r.*, u.nickname, u.number, u.avatar_seed, u.avatar_path
    FROM friend_requests r JOIN users u ON u.id = r.from_id
    WHERE r.to_id = ? AND r.status = 'pending' ORDER BY r.created_at DESC
  `).all(u.id).map((r) => ({
    id: r.id, message: r.message, createdAt: r.created_at,
    from: { id: r.from_id, nickname: r.nickname, number: r.number, avatarSeed: r.avatar_seed, avatarPath: r.avatar_path },
  }));
  const outgoing = d.prepare(`
    SELECT r.*, u.nickname, u.number, u.avatar_seed
    FROM friend_requests r JOIN users u ON u.id = r.to_id
    WHERE r.from_id = ? AND r.status = 'pending' ORDER BY r.created_at DESC
  `).all(u.id).map((r) => ({
    id: r.id, createdAt: r.created_at,
    to: { id: r.to_id, nickname: r.nickname, number: r.number, avatarSeed: r.avatar_seed },
  }));
  return Response.json({ friends, incoming, outgoing });
}

export async function POST(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const body = await req.json().catch(() => ({}));
  const targetId = Number(body.userId);
  if (!targetId) return jsonError('缺少用户', 400);
  if (targetId === u.id) return jsonError('不能加自己为好友');
  const d = db();
  const target = d.prepare('SELECT * FROM users WHERE id = ? AND deactivated = 0').get(targetId);
  if (!target) return jsonError('用户不存在', 404);
  const a = Math.min(u.id, targetId), b = Math.max(u.id, targetId);
  const already = d.prepare('SELECT 1 FROM friendships WHERE a_id = ? AND b_id = ?').get(a, b);
  if (already) return jsonError('你们已经是好友了');
  const pending = d.prepare("SELECT * FROM friend_requests WHERE from_id = ? AND to_id = ? AND status = 'pending'").get(u.id, targetId);
  if (pending) return jsonError('已发送过申请，等待对方处理');
  const reverse = d.prepare("SELECT * FROM friend_requests WHERE from_id = ? AND to_id = ? AND status = 'pending'").get(targetId, u.id);
  if (reverse) {
    // 对方已申请，直接成为好友
    d.prepare("UPDATE friend_requests SET status = 'accepted' WHERE id = ?").run(reverse.id);
    d.prepare('INSERT OR IGNORE INTO friendships (a_id,b_id,created_at) VALUES (?,?,?)').run(a, b, Date.now());
    notify(targetId, 'friend', `${u.nickname} 接受了你的好友申请`, '/messages');
    return Response.json({ ok: true, becameFriends: true });
  }
  const msg = String(body.message || '').slice(0, 60);
  d.prepare('INSERT INTO friend_requests (from_id,to_id,status,message,created_at) VALUES (?,?,?,?,?)')
    .run(u.id, targetId, 'pending', msg, Date.now());
  notify(targetId, 'friend', `${u.nickname} 想加你为好友`, '/messages');
  return Response.json({ ok: true });
}
