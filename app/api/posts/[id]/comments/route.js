import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';
import { notify } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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
  if (!text) return jsonError('评论不能为空');
  if (text.length > 500) return jsonError('评论最多 500 字');
  const now = Date.now();
  const r = d.prepare('INSERT INTO comments (post_id,user_id,body,created_at) VALUES (?,?,?,?)')
    .run(postId, u.id, text, now);
  if (post.user_id !== u.id) {
    notify(post.user_id, 'comment', `${u.nickname} 评论了你的帖子`, `/t?id=${postId}`);
  }
  return Response.json({
    ok: true,
    id: Number(r.lastInsertRowid),
    comment: {
      id: Number(r.lastInsertRowid),
      body: text,
      createdAt: now,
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
