import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';
import { notify } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const body = await req.json().catch(() => ({}));
  const requestId = Number(body.requestId);
  const accept = !!body.accept;
  const d = db();
  const r = d.prepare('SELECT * FROM friend_requests WHERE id = ? AND to_id = ?').get(requestId, u.id);
  if (!r || r.status !== 'pending') return jsonError('申请不存在或已处理', 404);
  if (accept) {
    d.prepare("UPDATE friend_requests SET status = 'accepted' WHERE id = ?").run(r.id);
    const a = Math.min(r.from_id, r.to_id), b = Math.max(r.from_id, r.to_id);
    d.prepare('INSERT OR IGNORE INTO friendships (a_id,b_id,created_at) VALUES (?,?,?)').run(a, b, Date.now());
    notify(r.from_id, 'friend', `${u.nickname} 接受了你的好友申请`, '/messages');
  } else {
    d.prepare("UPDATE friend_requests SET status = 'rejected' WHERE id = ?").run(r.id);
  }
  return Response.json({ ok: true, accepted: accept });
}
