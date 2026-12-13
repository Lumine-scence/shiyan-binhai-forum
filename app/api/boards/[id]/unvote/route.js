import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';
import { boardDetail } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 撤回投票：带着 optionId 就只撤回那一个候选，不带就撤回本榜所有票
export async function POST(req, ctx) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const { id } = await ctx.params;
  const boardId = Number(id);
  const d = db();
  const b = d.prepare('SELECT * FROM boards WHERE id = ?').get(boardId);
  if (!b) return jsonError('榜单不存在', 404);

  const body = await req.json().catch(() => ({}));
  const optionId = Number(body.optionId);
  if (optionId) {
    d.prepare('DELETE FROM board_votes WHERE board_id = ? AND user_id = ? AND option_id = ?')
      .run(boardId, u.id, optionId);
  } else {
    d.prepare('DELETE FROM board_votes WHERE board_id = ? AND user_id = ?').run(boardId, u.id);
  }
  return Response.json({ ok: true, detail: boardDetail(boardId, u) });
}
