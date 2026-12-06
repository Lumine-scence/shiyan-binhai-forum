import { db } from '@/lib/db';
import { currentUser, jsonError, isAdmin } from '@/lib/auth';
import { postRow } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 只接受本站图片地址，避免外部链接混进帖子
const IMAGE_RE = /^\/(api\/images\/[A-Za-z0-9_-]{4,40}|img\/[\w./-]{1,80})$/;

function cleanImages(input) {
  if (!Array.isArray(input)) return [];
  return input
    .filter((s) => typeof s === 'string' && IMAGE_RE.test(s))
    .slice(0, 4);
}

function parseImages(raw) {
  try {
    const arr = JSON.parse(raw || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function loadPost(id, u) {
  const row = db().prepare(`
    SELECT p.*, u.nickname, u.number, u.avatar_seed, u.avatar_path, u.role
    FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?
  `).get(id);
  return row ? postRow(row, u) : null;
}

export async function GET(req, ctx) {
  const { id } = await ctx.params;
  const u = currentUser();
  const post = loadPost(Number(id), u);
  if (!post) return jsonError('帖子不存在', 404);
  const comments = db().prepare(`
    SELECT c.*, u.nickname, u.number, u.avatar_seed, u.avatar_path, u.role
    FROM comments c JOIN users u ON u.id = c.user_id
    WHERE c.post_id = ? AND c.hidden = 0 ORDER BY c.created_at ASC
  `).all(Number(id)).map((c) => ({
    id: c.id,
    body: c.body,
    createdAt: c.created_at,
    author: { id: c.user_id, nickname: c.nickname, number: c.number, avatarSeed: c.avatar_seed, avatarPath: c.avatar_path, role: c.role },
    canDelete: !!u && (u.id === c.user_id || isAdmin(u)),
  }));
  return Response.json({ post, comments });
}

// 编辑帖子：作者可改自己的；管理员可改任意帖子（含置顶、隐藏）
export async function PATCH(req, ctx) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const { id } = await ctx.params;
  const postId = Number(id);
  const row = db().prepare('SELECT * FROM posts WHERE id = ?').get(postId);
  if (!row) return jsonError('帖子不存在', 404);
  const admin = isAdmin(u);
  if (row.user_id !== u.id && !admin) return jsonError('只能编辑自己的帖子', 403);

  const body = await req.json().catch(() => ({}));
  const d = db();
  const sets = [];
  const args = [];

  if (body.title !== undefined) {
    const title = String(body.title || '').trim().slice(0, 80);
    sets.push('title = ?');
    args.push(title || null);
  }
  if (body.body !== undefined) {
    const text = String(body.body || '').trim();
    if (text.length > 2000) return jsonError('内容太长了（最多 2000 字）');
    sets.push('body = ?');
    args.push(text);
  }
  const nextImages = body.images !== undefined ? cleanImages(body.images) : parseImages(row.images);
  if (body.images !== undefined) {
    sets.push('images = ?');
    args.push(JSON.stringify(nextImages));
  }
  if (body.pinned !== undefined && admin) {
    sets.push('pinned = ?');
    args.push(body.pinned ? 1 : 0);
  }
  if (body.hidden !== undefined && admin) {
    sets.push('hidden = ?');
    args.push(body.hidden ? 1 : 0);
  }
  if (!sets.length) return jsonError('没有要修改的内容');

  const nextBody = body.body !== undefined ? String(body.body || '').trim() : row.body;
  if (!nextBody && nextImages.length === 0) return jsonError('文字和图片不能同时为空');

  sets.push('edited_at = ?');
  args.push(Date.now());
  args.push(postId);
  d.prepare(`UPDATE posts SET ${sets.join(', ')} WHERE id = ?`).run(...args);

  return Response.json({ ok: true, post: loadPost(postId, u) });
}

export async function DELETE(req, ctx) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const { id } = await ctx.params;
  const row = db().prepare('SELECT * FROM posts WHERE id = ?').get(Number(id));
  if (!row) return jsonError('帖子不存在', 404);
  if (row.user_id !== u.id && !isAdmin(u)) return jsonError('只能删除自己的帖子', 403);
  db().prepare('DELETE FROM posts WHERE id = ?').run(Number(id));
  return Response.json({ ok: true });
}
