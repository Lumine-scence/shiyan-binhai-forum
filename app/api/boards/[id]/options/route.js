import { db } from '@/lib/db';
import { currentUser, jsonError, isAdmin } from '@/lib/auth';
import { boardDetail } from '@/lib/data';

const IMAGE_RE = /^\/(api\/images\/[A-Za-z0-9_-]{4,40}|img\/[\w./-]{1,80})$/;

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
  if (b.status !== 'active') return jsonError('该榜单已下线', 403);

  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  const intro = String(body.intro || '').trim().slice(0, 80);
  if (name.length < 1) return jsonError('候选名称不能为空');
  if (name.length > 20) return jsonError('候选名称最多 20 字');

  let image = String(body.image || '').trim();
  if (image && !IMAGE_RE.test(image)) return jsonError('图片地址不合法');

  const dupe = d.prepare('SELECT 1 FROM board_options WHERE board_id = ? AND name = ?').get(boardId, name);
  if (dupe) return jsonError('这个候选已经在榜上了');

  const r = d.prepare('INSERT INTO board_options (board_id,name,intro,image_path,created_by,created_at) VALUES (?,?,?,?,?,?)')
    .run(boardId, name, intro, image || null, u.id, Date.now());
  const newId = Number(r.lastInsertRowid);
  return Response.json({ ok: true, id: newId, option: { id: newId, name, intro, imagePath: image || null, votes: 0 } });
}
