import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';
import { notify, postLikers } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req, ctx) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const { id } = await ctx.params;
  const postId = Number(id);
  const d = db();
  const post = d.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
  if (!post) return jsonError('帖子不存在', 404);
  const existing = d.prepare('SELECT 1 FROM likes WHERE post_id = ? AND user_id = ?').get(postId, u.id);
  let liked;
  if (existing) {
    d.prepare('DELETE FROM likes WHERE post_id = ? AND user_id = ?').run(postId, u.id);
    liked = false;
  } else {
    d.prepare('INSERT INTO likes (post_id,user_id,created_at) VALUES (?,?,?)').run(postId, u.id, Date.now());
    liked = true;
    if (post.user_id !== u.id) notify(post.user_id, 'like', `${u.nickname} 赞了你的帖子`, `/t?id=${postId}`);
  }
  const count = d.prepare('SELECT COUNT(*) AS c FROM likes WHERE post_id = ?').get(postId)?.c || 0;
  return Response.json({ ok: true, liked, likeCount: count, likers: postLikers(postId) });
}
