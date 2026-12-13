import { currentUser } from '@/lib/auth';
import { optionDetail } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req, ctx) {
  const { id } = await ctx.params;
  const optionId = Number(id);
  if (!optionId) return Response.json({ error: '缺少候选 id' }, { status: 400 });
  const detail = optionDetail(optionId, currentUser());
  if (!detail) return Response.json({ error: '这个候选不在了' }, { status: 404 });
  return Response.json({ option: detail });
}
