import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';
import { boardDetail } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req, ctx) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const { id } = await ctx.params;
  const boardId = Number(id);
  const d = db();
  const b = d.prepare('SELECT * FROM boards WHERE id = ?').get(boardId);
  if (!b) return jsonError('榜单不存在', 404);
  d.prepare('DELETE FROM board_votes WHERE board_id = ? AND user_id = ?').run(boardId, u.id);
  return Response.json({ ok: true, detail: boardDetail(boardId, u) });
}
