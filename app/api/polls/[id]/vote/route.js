import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';
import { pollPayload } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req, ctx) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const { id } = await ctx.params;
  const pollId = Number(id);
  const d = db();
  const poll = d.prepare('SELECT * FROM polls WHERE id = ?').get(pollId);
  if (!poll) return jsonError('投票不存在', 404);
  if (poll.closes_at <= Date.now()) return jsonError('这个投票已经截止了', 403);

  const body = await req.json().catch(() => ({}));
  const optionIds = Array.isArray(body.optionIds)
    ? body.optionIds.map(Number).filter(Boolean)
    : [Number(body.optionId)].filter(Boolean);
  if (!optionIds.length) return jsonError('请选择选项');
  if (poll.mode === 'single' && optionIds.length > 1) return jsonError('这是单选投票');
  if (optionIds.length > 3) return jsonError('多选最多 3 项');

  const valid = d.prepare('SELECT id FROM poll_options WHERE poll_id = ?').all(pollId).map((r) => r.id);
  if (optionIds.some((id2) => !valid.includes(id2))) return jsonError('选项不存在', 400);

  d.prepare('DELETE FROM poll_votes WHERE poll_id = ? AND user_id = ?').run(pollId, u.id);
  const ins = d.prepare('INSERT OR IGNORE INTO poll_votes (poll_id,option_id,user_id,created_at) VALUES (?,?,?,?)');
  const now = Date.now();
  optionIds.forEach((oid) => ins.run(pollId, oid, u.id, now));
  return Response.json({ ok: true, poll: pollPayload(pollId, u) });
}
