import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const d = db();
  const rows = d.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 60').all(u.id);
  const unread = d.prepare('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND read_at = 0').get(u.id)?.c || 0;
  return Response.json({
    unread,
    items: rows.map((n) => ({ id: n.id, kind: n.kind, body: n.body, href: n.href, read: !!n.read_at, createdAt: n.created_at })),
  });
}

export async function POST() {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  db().prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at = 0').run(Date.now(), u.id);
  return Response.json({ ok: true });
}
