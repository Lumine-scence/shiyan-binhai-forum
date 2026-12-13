import { db } from '@/lib/db';
import { currentUser, jsonError, isAdmin } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const IMAGE_RE = /^\/(api\/images\/[A-Za-z0-9_-]{4,40}|img\/[\w./-]{1,80})$/;

function load(id) {
  return db().prepare('SELECT * FROM campus_photos WHERE id = ?').get(Number(id));
}

export async function PATCH(req, ctx) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const { id } = await ctx.params;
  const row = load(id);
  if (!row) return jsonError('实景不存在', 404);
  if (row.user_id !== u.id && !isAdmin(u)) return jsonError('只能修改自己发布的实景', 403);

  const body = await req.json().catch(() => ({}));
  const sets = [];
  const args = [];
  if (body.caption !== undefined) { sets.push('caption = ?'); args.push(String(body.caption).trim().slice(0, 80)); }
  if (body.imagePath !== undefined) {
    const p = String(body.imagePath || '').trim();
    if (!IMAGE_RE.test(p)) return jsonError('图片地址不合法');
    sets.push('image_path = ?'); args.push(p);
  }
  if (!sets.length) return jsonError('没有要修改的内容');
  args.push(row.id);
  db().prepare(`UPDATE campus_photos SET ${sets.join(', ')} WHERE id = ?`).run(...args);
  return Response.json({ ok: true });
}

export async function DELETE(req, ctx) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const { id } = await ctx.params;
  const row = load(id);
  if (!row) return jsonError('实景不存在', 404);
  if (row.user_id !== u.id && !isAdmin(u)) return jsonError('只能删除自己发布的实景', 403);
  db().prepare('DELETE FROM campus_photos WHERE id = ?').run(row.id);
  return Response.json({ ok: true });
}
