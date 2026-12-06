import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';
import { boardDetail } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req, ctx) {
  const { id } = await ctx.params;
  const boardId = Number(id);
  const d = db();
  const b = d.prepare('SELECT * FROM boards WHERE id = ?').get(boardId);
  if (!b) return jsonError('榜单不存在', 404);
  if (b.status !== 'active') return jsonError('该榜单已下线', 403);

  const u = currentUser();
  const body = await req.json().catch(() => ({}));
  const optionId = Number(body.optionId);
  const opt = d.prepare('SELECT * FROM board_options WHERE id = ? AND board_id = ?').get(optionId, boardId);
  if (!opt) return jsonError('候选不存在', 404);

  const now = Date.now();
  if (u) {
    const existing = d.prepare('SELECT * FROM board_votes WHERE board_id = ? AND user_id = ?').get(boardId, u.id);
    if (existing) {
      if (existing.option_id === optionId) {
        return Response.json({ ok: true, already: true, detail: boardDetail(boardId, u) });
      }
      d.prepare('UPDATE board_votes SET option_id = ?, created_at = ? WHERE id = ?').run(optionId, now, existing.id);
      return Response.json({ ok: true, switched: true, detail: boardDetail(boardId, u) });
    }
    d.prepare('INSERT INTO board_votes (board_id,option_id,user_id,created_at) VALUES (?,?,?,?)')
      .run(boardId, optionId, u.id, now);
    return Response.json({ ok: true, detail: boardDetail(boardId, u) });
  }

  // 游客：用 clientToken 去重
  const token = String(body.clientToken || '').slice(0, 80);
  if (!token) return jsonError('缺少访客标识', 400);
  const existing = d.prepare('SELECT * FROM board_votes WHERE board_id = ? AND client_token = ?').get(boardId, token);
  if (existing) {
    if (existing.option_id === optionId) {
      return Response.json({ ok: true, already: true, detail: boardDetail(boardId, null) });
    }
    d.prepare('UPDATE board_votes SET option_id = ?, created_at = ? WHERE id = ?').run(optionId, now, existing.id);
    return Response.json({ ok: true, switched: true, detail: boardDetail(boardId, null) });
  }
  d.prepare('INSERT INTO board_votes (board_id,option_id,client_token,created_at) VALUES (?,?,?,?)')
    .run(boardId, optionId, token, now);
  return Response.json({ ok: true, detail: boardDetail(boardId, null) });
}
