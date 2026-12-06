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

function loadPost(id) {
  return db().prepare(`
    SELECT p.*, u.nickname, u.number
    FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?
  `).get(Number(id));
}

// { id, pinned?: boolean, hidden?: boolean }
export async function PATCH(req) {
  const { error } = guard();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const row = loadPost(body.id);
  if (!row) return jsonError('帖子不存在', 404);
  const d = db();
  if (body.pinned !== undefined) {
    d.prepare('UPDATE posts SET pinned = ? WHERE id = ?').run(body.pinned ? 1 : 0, row.id);
  }
  if (body.hidden !== undefined) {
    d.prepare('UPDATE posts SET hidden = ? WHERE id = ?').run(body.hidden ? 1 : 0, row.id);
  }
  const fresh = loadPost(row.id);
  return Response.json({ ok: true, post: { id: fresh.id, pinned: !!fresh.pinned, hidden: !!fresh.hidden } });
}

export async function DELETE(req) {
  const { error } = guard();
  if (error) return error;
  const url = new URL(req.url);
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id || url.searchParams.get('id'));
  if (!id) return jsonError('缺少帖子 id');
  const row = loadPost(id);
  if (!row) return jsonError('帖子不存在', 404);
  db().prepare('DELETE FROM posts WHERE id = ?').run(id);
  return Response.json({ ok: true });
}
