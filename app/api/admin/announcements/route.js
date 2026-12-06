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
  const rows = db().prepare('SELECT * FROM announcements ORDER BY pinned DESC, created_at DESC LIMIT 100').all();
  return Response.json({
    announcements: rows.map((a) => ({
      id: a.id, title: a.title, body: a.body, tag: a.tag || '公告', pinned: !!a.pinned, createdAt: a.created_at,
    })),
  });
}

export async function POST(req) {
  const { me, error } = guard();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const title = String(body.title || '').trim().slice(0, 60);
  const text = String(body.body || '').trim().slice(0, 1000);
  if (title.length < 2) return jsonError('标题至少 2 个字');
  const tag = String(body.tag || '公告').trim().slice(0, 6) || '公告';
  const pinned = body.pinned ? 1 : 0;
  const now = Date.now();

  const d = db();
  const r = d.prepare('INSERT INTO announcements (title,body,tag,pinned,created_at) VALUES (?,?,?,?,?)')
    .run(title, text, tag, pinned, now);
  const id = Number(r.lastInsertRowid);

  // 给除自己外的所有正常账号发一条站内提醒
  const targets = d.prepare('SELECT id FROM users WHERE deactivated = 0 AND id <> ?').all(me.id);
  const ins = d.prepare('INSERT INTO notifications (user_id,kind,body,href,created_at) VALUES (?,?,?,?,?)');
  for (const t of targets) ins.run(t.id, 'announce', `新公告：${title}`, '/announcements', now);

  return Response.json({ ok: true, id });
}

export async function PATCH(req) {
  const { error } = guard();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const d = db();
  const row = d.prepare('SELECT * FROM announcements WHERE id = ?').get(Number(body.id));
  if (!row) return jsonError('公告不存在', 404);
  if (body.pinned !== undefined) {
    d.prepare('UPDATE announcements SET pinned = ? WHERE id = ?').run(body.pinned ? 1 : 0, row.id);
  }
  if (body.title !== undefined) {
    const title = String(body.title).trim().slice(0, 60);
    if (title.length < 2) return jsonError('标题至少 2 个字');
    d.prepare('UPDATE announcements SET title = ? WHERE id = ?').run(title, row.id);
  }
  if (body.body !== undefined) {
    d.prepare('UPDATE announcements SET body = ? WHERE id = ?').run(String(body.body).slice(0, 1000), row.id);
  }
  if (body.tag !== undefined) {
    d.prepare('UPDATE announcements SET tag = ? WHERE id = ?').run(String(body.tag).trim().slice(0, 6) || '公告', row.id);
  }
  return Response.json({ ok: true });
}

export async function DELETE(req) {
  const { error } = guard();
  if (error) return error;
  const url = new URL(req.url);
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id || url.searchParams.get('id'));
  if (!id) return jsonError('缺少公告 id');
  const row = db().prepare('SELECT * FROM announcements WHERE id = ?').get(id);
  if (!row) return jsonError('公告不存在', 404);
  db().prepare('DELETE FROM announcements WHERE id = ?').run(id);
  return Response.json({ ok: true });
}
