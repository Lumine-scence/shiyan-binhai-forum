import { db } from '@/lib/db';
import { currentUser, jsonError, isAdmin } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function guard() {
  const u = currentUser();
  if (!u) return { error: jsonError('未登录', 401) };
  if (!isAdmin(u)) return { error: jsonError('需要管理员权限', 403) };
  return { me: u };
}

export async function GET() {
  const { error } = guard();
  if (error) return error;
  const rows = db().prepare('SELECT * FROM activities ORDER BY COALESCE(starts_at, created_at) DESC LIMIT 100').all();
  return Response.json({
    activities: rows.map((a) => ({
      id: a.id, title: a.title, body: a.body, place: a.place || '', startsAt: a.starts_at || null, createdAt: a.created_at,
    })),
  });
}

export async function POST(req) {
  const { me, error } = guard();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const title = String(body.title || '').trim().slice(0, 60);
  const text = String(body.body || '').trim().slice(0, 1000);
  if (title.length < 2) return jsonError('活动名称至少 2 个字');
  const place = String(body.place || '').trim().slice(0, 40);
  const startsAt = body.startsAt ? Number(body.startsAt) : null;
  if (startsAt !== null && !Number.isFinite(startsAt)) return jsonError('开始时间格式不对');
  const now = Date.now();

  const d = db();
  const r = d.prepare('INSERT INTO activities (title,body,place,starts_at,created_at) VALUES (?,?,?,?,?)')
    .run(title, text, place, startsAt, now);
  const id = Number(r.lastInsertRowid);

  const targets = d.prepare('SELECT id FROM users WHERE deactivated = 0 AND id <> ?').all(me.id);
  const ins = d.prepare('INSERT INTO notifications (user_id,kind,body,href,created_at) VALUES (?,?,?,?,?)');
  for (const t of targets) ins.run(t.id, 'activity', `新活动：${title}`, '/announcements', now);

  return Response.json({ ok: true, id });
}

export async function DELETE(req) {
  const { error } = guard();
  if (error) return error;
  const url = new URL(req.url);
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id || url.searchParams.get('id'));
  if (!id) return jsonError('缺少活动 id');
  const row = db().prepare('SELECT * FROM activities WHERE id = ?').get(id);
  if (!row) return jsonError('活动不存在', 404);
  db().prepare('DELETE FROM activities WHERE id = ?').run(id);
  return Response.json({ ok: true });
}
