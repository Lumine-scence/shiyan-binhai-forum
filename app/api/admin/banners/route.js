import { db } from '@/lib/db';
import { currentUser, jsonError, isAdmin } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function guard() {
  const u = currentUser();
  if (!u) return { error: jsonError('未登录', 401) };
  if (!isAdmin(u)) return { error: jsonError('需要管理员权限', 403) };
  return { me: u };
}

function shape(b) {
  return {
    id: b.id,
    tag: b.tag || '',
    title: b.title,
    desc: b.desc || '',
    ctaLabel: b.cta_label || '',
    ctaHref: b.cta_href || '/',
    image: b.image || null,
    gradient: b.gradient || null,
    ord: b.ord || 0,
  };
}

function normalizeHref(v) {
  const h = String(v || '').trim();
  if (!h) return '/';
  if (h.startsWith('/') && !h.startsWith('//')) return h;
  if (/^https?:\/\//i.test(h)) return h;
  return '/';
}

export async function GET() {
  const { error } = guard();
  if (error) return error;
  const rows = db().prepare('SELECT * FROM banners ORDER BY ord, id').all();
  return Response.json({ banners: rows.map(shape) });
}

export async function POST(req) {
  const { error } = guard();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const title = String(body.title || '').trim().slice(0, 60);
  if (!title) return jsonError('标题必填');
  const d = db();
  const ord = Number.isFinite(Number(body.ord)) ? Number(body.ord) : 99;
  const r = d.prepare(`INSERT INTO banners (tag,title,desc,cta_label,cta_href,image,gradient,ord,created_at)
    VALUES (?,?,?,?,?,?,?,?,?)`).run(
    String(body.tag || '').trim().slice(0, 8),
    title,
    String(body.desc || '').trim().slice(0, 60),
    String(body.ctaLabel || '').trim().slice(0, 10) || '查看',
    normalizeHref(body.ctaHref),
    body.image ? String(body.image) : null,
    body.image ? null : String(body.gradient || 'linear-gradient(120deg, #04331a, #00843d)'),
    ord,
    Date.now(),
  );
  const row = d.prepare('SELECT * FROM banners WHERE id = ?').get(Number(r.lastInsertRowid));
  return Response.json({ ok: true, banner: shape(row) });
}

export async function PATCH(req) {
  const { error } = guard();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const d = db();
  const row = d.prepare('SELECT * FROM banners WHERE id = ?').get(Number(body.id));
  if (!row) return jsonError('轮播项不存在', 404);

  const sets = [];
  const args = [];
  if (body.tag !== undefined) { sets.push('tag = ?'); args.push(String(body.tag).trim().slice(0, 8)); }
  if (body.title !== undefined) {
    const t = String(body.title).trim().slice(0, 60);
    if (!t) return jsonError('标题不能为空');
    sets.push('title = ?'); args.push(t);
  }
  if (body.desc !== undefined) { sets.push('desc = ?'); args.push(String(body.desc).trim().slice(0, 60)); }
  if (body.ctaLabel !== undefined) { sets.push('cta_label = ?'); args.push(String(body.ctaLabel).trim().slice(0, 10)); }
  if (body.ctaHref !== undefined) { sets.push('cta_href = ?'); args.push(normalizeHref(body.ctaHref)); }
  if (body.image !== undefined) {
    sets.push('image = ?');
    args.push(body.image ? String(body.image) : null);
    if (!body.image) { sets.push('gradient = ?'); args.push(String(body.gradient || 'linear-gradient(120deg, #04331a, #00843d)')); }
  }
  if (body.gradient !== undefined && !body.image) {
    sets.push('gradient = ?'); args.push(String(body.gradient));
  }
  if (body.ord !== undefined && Number.isFinite(Number(body.ord))) { sets.push('ord = ?'); args.push(Number(body.ord)); }
  if (!sets.length) return jsonError('没有要修改的内容');

  args.push(row.id);
  d.prepare(`UPDATE banners SET ${sets.join(', ')} WHERE id = ?`).run(...args);
  const fresh = d.prepare('SELECT * FROM banners WHERE id = ?').get(row.id);
  return Response.json({ ok: true, banner: shape(fresh) });
}

export async function DELETE(req) {
  const { error } = guard();
  if (error) return error;
  const url = new URL(req.url);
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id || url.searchParams.get('id'));
  if (!id) return jsonError('缺少 id');
  const row = db().prepare('SELECT * FROM banners WHERE id = ?').get(id);
  if (!row) return jsonError('轮播项不存在', 404);
  db().prepare('DELETE FROM banners WHERE id = ?').run(id);
  return Response.json({ ok: true });
}
