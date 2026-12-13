import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const d = db();
  const url = new URL(req.url);
  const withId = Number(url.searchParams.get('with') || 0);

  // 会话列表
  const convRows = d.prepare(`
    SELECT other_id, MAX(created_at) AS last_at
    FROM (
      SELECT CASE WHEN from_id = ? THEN to_id ELSE from_id END AS other_id, created_at
      FROM messages WHERE from_id = ? OR to_id = ?
    ) GROUP BY other_id ORDER BY last_at DESC
  `).all(u.id, u.id, u.id);

  const conversations = convRows.map((c) => {
    const other = d.prepare('SELECT * FROM users WHERE id = ?').get(c.other_id);
    const last = d.prepare(`
      SELECT * FROM messages
      WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)
      ORDER BY created_at DESC LIMIT 1
    `).get(u.id, c.other_id, c.other_id, u.id);
    const unread = d.prepare('SELECT COUNT(*) AS c FROM messages WHERE from_id = ? AND to_id = ? AND read_at = 0')
      .get(c.other_id, u.id)?.c || 0;
    return {
      other: other ? { id: other.id, nickname: other.nickname, number: other.number, avatarSeed: other.avatar_seed, avatarPath: other.avatar_path, role: other.role } : null,
      lastMessage: last ? { body: last.body, createdAt: last.created_at, mine: last.from_id === u.id } : null,
      unread,
    };
  }).filter((c) => c.other);

  let thread = [];
  let peer = null;
  if (withId) {
    const p = d.prepare('SELECT * FROM users WHERE id = ?').get(withId);
    if (p) {
      peer = { id: p.id, nickname: p.nickname, number: p.number, avatarSeed: p.avatar_seed, avatarPath: p.avatar_path, role: p.role };
      thread = d.prepare(`
        SELECT * FROM messages
        WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)
        ORDER BY created_at ASC LIMIT 200
      `).all(u.id, withId, withId, u.id).map((m) => ({
        id: m.id, body: m.body, createdAt: m.created_at, mine: m.from_id === u.id,
      }));
      d.prepare('UPDATE messages SET read_at = ? WHERE from_id = ? AND to_id = ? AND read_at = 0')
        .run(Date.now(), withId, u.id);
    }
  }

  return Response.json({ conversations, thread, peer });
}

export async function POST(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const body = await req.json().catch(() => ({}));
  const toId = Number(body.toId);
  const text = String(body.body || '').trim();
  if (!toId || !text) return jsonError('消息不能为空');
  if (text.length > 1000) return jsonError('消息最多 1000 字');
  const d = db();
  const target = d.prepare('SELECT * FROM users WHERE id = ? AND deactivated = 0').get(toId);
  if (!target) return jsonError('对方不存在', 404);
  const a = Math.min(u.id, toId), b = Math.max(u.id, toId);
  const isFriend = !!d.prepare('SELECT 1 FROM friendships WHERE a_id = ? AND b_id = ?').get(a, b);
  // 管理员和用户之间不需要先加好友：给管理员发是临时会话，管理员也能直接联系任何人
  const toAdmin = target.role === 'admin';
  const fromAdmin = u.role === 'admin';
  if (!isFriend && !toAdmin && !fromAdmin) {
    return jsonError('只有互为好友才能私信（给管理员发消息不受此限制）', 403);
  }
  const r = d.prepare('INSERT INTO messages (from_id,to_id,body,read_at,created_at) VALUES (?,?,?,0,?)')
    .run(u.id, toId, text, Date.now());
  return Response.json({ ok: true, id: Number(r.lastInsertRowid) });
}
