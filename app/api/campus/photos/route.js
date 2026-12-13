import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const IMAGE_RE = /^\/(api\/images\/[A-Za-z0-9_-]{4,40}|img\/[\w./-]{1,80})$/;

export async function POST(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  if (u.muted_until && u.muted_until > Date.now()) return jsonError('你已被禁言，暂时不能发布实景', 403);
  const body = await req.json().catch(() => ({}));
  const imagePath = String(body.imagePath || '').trim();
  if (!IMAGE_RE.test(imagePath)) return jsonError('请先上传一张图片');
  const caption = String(body.caption || '').trim().slice(0, 80);
  const r = db().prepare('INSERT INTO campus_photos (user_id,image_path,caption,created_at) VALUES (?,?,?,?)')
    .run(u.id, imagePath, caption, Date.now());
  return Response.json({ ok: true, id: Number(r.lastInsertRowid) });
}
