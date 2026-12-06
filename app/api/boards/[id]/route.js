import { db } from '@/lib/db';
import { currentUser, jsonError, isAdmin } from '@/lib/auth';
import { boardDetail } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req, ctx) {
  const { id } = await ctx.params;
  const u = currentUser();
  const detail = boardDetail(Number(id), u);
  if (!detail) return jsonError('榜单不存在', 404);
  return Response.json(detail);
}

export async function PATCH(req, ctx) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const { id } = await ctx.params;
  const d = db();
  const b = d.prepare('SELECT * FROM boards WHERE id = ?').get(Number(id));
  if (!b) return jsonError('榜单不存在', 404);
  if (b.user_id !== u.id && !isAdmin(u)) return jsonError('只有创建者可以修改榜单', 403);
  const body = await req.json().catch(() => ({}));
  if (body.title !== undefined) {
    const t = String(body.title).trim();
    if (t.length < 2 || t.length > 20) return jsonError('榜单名称需要 2~20 个字');
    d.prepare('UPDATE boards SET title = ? WHERE id = ?').run(t, b.id);
  }
  if (body.intro !== undefined) {
    d.prepare('UPDATE boards SET intro = ? WHERE id = ?').run(String(body.intro).trim().slice(0, 120), b.id);
  }
  if (body.status !== undefined) {
    const s = body.status === 'disabled' ? 'disabled' : 'active';
    d.prepare('UPDATE boards SET status = ? WHERE id = ?').run(s, b.id);
  }
  return Response.json({ ok: true, board: boardDetail(b.id, u) });
}

export async function POST(req, ctx) {
  // 恢复已下线的榜单
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const { id } = await ctx.params;
  const d = db();
  const b = d.prepare('SELECT * FROM boards WHERE id = ?').get(Number(id));
  if (!b) return jsonError('榜单不存在', 404);
  if (b.user_id !== u.id && !isAdmin(u)) return jsonError('只有管理员可以恢复榜单', 403);
  d.prepare("UPDATE boards SET status = 'active' WHERE id = ?").run(b.id);
  return Response.json({ ok: true });
}

export async function DELETE(req, ctx) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const { id } = await ctx.params;
  const d = db();
  const b = d.prepare('SELECT * FROM boards WHERE id = ?').get(Number(id));
  if (!b) return jsonError('榜单不存在', 404);
  if (b.user_id !== u.id && !isAdmin(u)) return jsonError('只有创建者可以删除榜单', 403);
  d.prepare('DELETE FROM boards WHERE id = ?').run(b.id);
  return Response.json({ ok: true });
}
