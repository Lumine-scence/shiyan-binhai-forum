import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 客户端已压到 1MB 以内；这里留一点余量给封装开销
const MAX_BYTES = 1.2 * 1024 * 1024;
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp']);

export async function POST(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);

  const mime = String(req.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!ALLOWED.has(mime)) return jsonError('只接受 JPG / PNG / WebP 图片', 415);

  let buf;
  try {
    buf = new Uint8Array(await req.arrayBuffer());
  } catch {
    return jsonError('图片读取失败，请重试');
  }
  if (!buf.byteLength) return jsonError('图片是空的');
  if (buf.byteLength > MAX_BYTES) {
    return jsonError(`图片超过 1MB（当前 ${(buf.byteLength / 1048576).toFixed(1)}MB），请重新选择`);
  }

  const id = crypto.randomBytes(9).toString('base64url');
  const d = db();
  const owned = d.prepare('SELECT COUNT(*) AS c FROM images WHERE user_id = ?').get(u.id)?.c || 0;
  if (owned >= 300) return jsonError('上传的图片数量已达上限（300 张）', 429);
  d.prepare('INSERT INTO images (id,user_id,mime,bytes,created_at) VALUES (?,?,?,?,?)')
    .run(id, u.id, mime, buf, Date.now());

  return Response.json({ ok: true, id, url: `/api/images/${id}`, size: buf.byteLength });
}
