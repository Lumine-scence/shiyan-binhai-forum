import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';
import { notify } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const IMAGE_RE = /^\/(api\/images\/[A-Za-z0-9_-]{4,40}|img\/[\w./-]{1,80})$/;

function cleanImages(input) {
  if (!Array.isArray(input)) return [];
  return input.filter((s) => typeof s === 'string' && IMAGE_RE.test(s)).slice(0, 3);
}

export async function POST(req, ctx) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  if (u.muted_until && u.muted_until > Date.now()) return jsonError('你已被禁言，暂时不能评论', 403);
  const { id } = await ctx.params;
  const postId = Number(id);
  const d = db();
  const post = d.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
  if (!post) return jsonError('帖子不存在', 404);

  const body = await req.json().catch(() => ({}));
  const text = String(body.body || '').trim();
  const images = cleanImages(body.images);
  if (!text && images.length === 0) return jsonError('说点什么，或者放张图吧');
  if (text.length > 500) return jsonError('评论最多 500 字');

  // 回复对象：可以是某条评论，也可以是某条回复（回复的回复会拍平到同一层）
  const replyToId = Number(body.replyTo || body.replyToId || 0) || 0;
  const parentHint = Number(body.parentId || body.parent || 0) || 0;

  let parentId = 0;
  let replyRow = null;

  const target = replyToId
    ? d.prepare('SELECT * FROM comments WHERE id = ? AND post_id = ?').get(replyToId, postId)
    : null;
  if (replyToId && !target) return jsonError('要回复的评论不存在', 404);
  if (target) {
    replyRow = target;
    parentId = target.parent_id || target.id;
  } else if (parentHint) {
    const p = d.prepare('SELECT * FROM comments WHERE id = ? AND post_id = ?').get(parentHint, postId);
    if (!p) return jsonError('评论不存在', 404);
    parentId = p.parent_id || p.id;
  }

  const now = Date.now();
  const r = d.prepare('INSERT INTO comments (post_id,user_id,body,images,parent_id,reply_to,created_at) VALUES (?,?,?,?,?,?,?)')
    .run(postId, u.id, text, JSON.stringify(images), parentId || null, replyRow ? replyRow.id : null, now);
  const newId = Number(r.lastInsertRowid);

  // 通知：先通知被回复的人，再通知帖主（同一个人只发一条）
  const repliedUserId = replyRow?.user_id || 0;
  if (repliedUserId && repliedUserId !== u.id) {
    notify(repliedUserId, 'reply', `${u.nickname} 回复了你的评论`, `/t?id=${postId}`);
  }
  if (post.user_id !== u.id && post.user_id !== repliedUserId) {
    notify(post.user_id, 'comment', `${u.nickname} 评论了你的帖子`, `/t?id=${postId}`);
  }

  return Response.json({
    ok: true,
    id: newId,
    comment: {
      id: newId,
      body: text,
      images,
      parentId,
      createdAt: now,
      replyTo: replyRow
        ? { id: replyRow.id, nickname: '', number: 0, userId: replyRow.user_id }
        : null,
      author: {
        id: u.id,
        nickname: u.nickname,
        number: u.number,
        avatarSeed: u.avatar_seed,
        avatarPath: u.avatar_path,
        role: u.role,
      },
      canDelete: true,
    },
  });
}
