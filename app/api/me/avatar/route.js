import { db } from '@/lib/db';
import { currentUser, jsonError, publicUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 设置头像：{ imageId }（传 null / 空串表示恢复默认底色头像）
export async function POST(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);

  const body = await req.json().catch(() => ({}));
  const imageId = body.imageId ? String(body.imageId) : null;
  const d = db();

  if (!imageId) {
    d.prepare('UPDATE users SET avatar_path = NULL WHERE id = ?').run(u.id);
    return Response.json({ ok: true, avatarPath: null });
  }

  // 只能用自己的图，避免把别人的图片挂到自己头上
  const img = d.prepare('SELECT id, user_id FROM images WHERE id = ?').get(imageId);
  if (!img) return jsonError('图片不存在，请重新上传', 404);
  if (img.user_id !== u.id) return jsonError('不能使用别人的图片', 403);

  const path = `/api/images/${img.id}`;
  d.prepare('UPDATE users SET avatar_path = ? WHERE id = ?').run(path, u.id);

  // 顺手清掉上一张头像，避免占库
  const old = u.avatar_path || '';
  if (old.startsWith('/api/images/')) {
    const oldId = old.slice('/api/images/'.length);
    if (oldId && oldId !== img.id) {
      const used = d.prepare("SELECT COUNT(*) AS c FROM posts WHERE images LIKE ?").get(`%${old}%`)?.c || 0;
      if (!used) d.prepare('DELETE FROM images WHERE id = ? AND user_id = ?').run(oldId, u.id);
    }
  }

  return Response.json({ ok: true, avatarPath: path, user: publicUser(d.prepare('SELECT * FROM users WHERE id = ?').get(u.id)) });
}
