import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';
import { postRow } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const d = db();
  const u = currentUser();
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').trim();
  const sort = url.searchParams.get('sort') === 'hot' ? 'hot' : 'latest';
  const cursor = Number(url.searchParams.get('cursor') || 0);
  const limit = Math.min(30, Math.max(1, Number(url.searchParams.get('limit') || 20)));

  let where = 'WHERE p.hidden = 0';
  const params = [];
  if (q) {
    where += ' AND (p.body LIKE ? OR p.title LIKE ? OR u.nickname LIKE ?)';
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (cursor) {
    where += ' AND p.created_at < ?';
    params.push(cursor);
  }

  const order = sort === 'hot'
    ? 'ORDER BY (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) DESC, p.created_at DESC'
    : 'ORDER BY p.pinned DESC, p.created_at DESC';

  const rows = d.prepare(`
    SELECT p.*, u.nickname, u.number, u.avatar_seed, u.avatar_path, u.role
    FROM posts p JOIN users u ON u.id = p.user_id
    ${where} ${order} LIMIT ?
  `).all(...params, limit);

  return Response.json({
    posts: rows.map((r) => postRow(r, u)),
    nextCursor: rows.length ? rows[rows.length - 1].created_at : null,
  });
}

export async function POST(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  if (u.muted_until && u.muted_until > Date.now()) return jsonError('你已被禁言，暂时不能发帖', 403);
  const body = await req.json().catch(() => ({}));
  const text = String(body.body || '').trim();
  if (text.length > 2000) return jsonError('内容太长了（最多 2000 字）');
  const title = String(body.title || '').trim().slice(0, 80);
  // 匿名发帖：只影响展示，作者关系仍记录在库里，便于作者自己管理
  const anonymous = body.anonymous ? 1 : 0;
  // 只接受本站图片地址，避免把外部链接塞进帖子
  const images = (Array.isArray(body.images) ? body.images : [])
    .filter((s) => typeof s === 'string' && /^\/(api\/images\/[A-Za-z0-9_-]{4,40}|img\/[\w./-]{1,80})$/.test(s))
    .slice(0, 4);
  if (!text && images.length === 0) return jsonError('说点什么，或者放张图吧');
  const now = Date.now();
  const r = db().prepare('INSERT INTO posts (user_id,kind,body,title,images,anonymous,created_at) VALUES (?,?,?,?,?,?,?)')
    .run(u.id, 'post', text, title || null, JSON.stringify(images), anonymous, now);
  const id = Number(r.lastInsertRowid);
  return Response.json({ ok: true, id, anonymous: !!anonymous });
}
