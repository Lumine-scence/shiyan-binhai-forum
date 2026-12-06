import { db } from '@/lib/db';
import { currentUser, jsonError, isAdmin } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 删除评论：评论作者本人或管理员
export async function DELETE(req, ctx) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const { id } = await ctx.params;
  const row = db().prepare('SELECT * FROM comments WHERE id = ?').get(Number(id));
  if (!row) return jsonError('评论不存在', 404);
  if (row.user_id !== u.id && !isAdmin(u)) return jsonError('只能删除自己的评论', 403);
  db().prepare('DELETE FROM comments WHERE id = ?').run(row.id);
  return Response.json({ ok: true });
}
