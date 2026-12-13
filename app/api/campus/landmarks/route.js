import { db } from '@/lib/db';
import { currentUser, jsonError, getSetting, setSetting } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 校园地图与地标：所有人可看，登录后任何人都能编辑（校园共建，不做管理员限制）
const ICONS = ['building', 'book', 'lab', 'sport', 'food', 'home', 'hall', 'heart', 'gate', 'map', 'star', 'spark'];
const IMAGE_RE = /^\/(api\/images\/[A-Za-z0-9_-]{4,40}|img\/[\w./-]{1,80})$/;
const DEFAULT_MAP = '/img/campus-aerial.jpg';
const MAX_IMAGES = 6;

function needLogin() {
  const u = currentUser();
  if (!u) return { error: jsonError('登录后才能编辑地图', 401) };
  return { me: u };
}

function parseImages(raw) {
  let arr = [];
  try {
    arr = JSON.parse(raw || '[]');
  } catch {
    arr = [];
  }
  if (!Array.isArray(arr)) arr = [];
  return arr.filter((s) => typeof s === 'string' && IMAGE_RE.test(s)).slice(0, MAX_IMAGES);
}

function cleanImages(input) {
  if (!Array.isArray(input)) return [];
  return input.filter((s) => typeof s === 'string' && IMAGE_RE.test(s)).slice(0, MAX_IMAGES);
}

function shape(l) {
  return {
    id: l.id,
    name: l.name,
    intro: l.intro || '',
    icon: l.icon || 'building',
    x: l.x,
    y: l.y,
    ord: l.ord || 0,
    image: l.image || '',
    images: parseImages(l.images),
    updatedAt: l.updated_at || 0,
  };
}

function clampCoord(v, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(96, Math.max(4, Math.round(n * 10) / 10));
}

export async function GET() {
  const rows = db().prepare('SELECT * FROM landmarks ORDER BY ord, id').all();
  return Response.json({
    landmarks: rows.map(shape),
    mapImage: getSetting('map_image', DEFAULT_MAP),
    editable: !!currentUser(),
  });
}

export async function POST(req) {
  const { me, error } = needLogin();
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim().slice(0, 20);
  if (!name) return jsonError('地标名称必填');

  const d = db();
  const icon = ICONS.includes(body.icon) ? body.icon : 'building';
  const now = Date.now();
  const r = d.prepare(`
    INSERT INTO landmarks (name,intro,icon,x,y,ord,image,images,created_by,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?)
  `).run(
    name,
    String(body.intro || '').trim().slice(0, 600),
    icon,
    clampCoord(body.x, 50),
    clampCoord(body.y, 50),
    Number(body.ord) || 99,
    String(body.image || '').trim().match(IMAGE_RE) ? String(body.image).trim() : '',
    JSON.stringify(cleanImages(body.images)),
    me.id,
    now,
  );
  const row = d.prepare('SELECT * FROM landmarks WHERE id = ?').get(Number(r.lastInsertRowid));
  return Response.json({ ok: true, landmark: shape(row) });
}

export async function PATCH(req) {
  const { error } = needLogin();
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const d = db();

  // 只换底图时不需要地标 id
  if (body.mapImage !== undefined) {
    const img = String(body.mapImage || '').trim();
    if (img && !IMAGE_RE.test(img)) return jsonError('底图地址不合法');
    setSetting('map_image', img || DEFAULT_MAP);
    if (body.id === undefined) return Response.json({ ok: true, mapImage: img || DEFAULT_MAP });
  }

  const row = d.prepare('SELECT * FROM landmarks WHERE id = ?').get(Number(body.id));
  if (!row) return jsonError('地标不存在', 404);

  const sets = [];
  const args = [];
  if (body.name !== undefined) {
    const n = String(body.name).trim().slice(0, 20);
    if (!n) return jsonError('地标名称不能为空');
    sets.push('name = ?'); args.push(n);
  }
  if (body.intro !== undefined) { sets.push('intro = ?'); args.push(String(body.intro).trim().slice(0, 600)); }
  if (body.icon !== undefined) { sets.push('icon = ?'); args.push(ICONS.includes(body.icon) ? body.icon : 'building'); }
  if (body.x !== undefined) { sets.push('x = ?'); args.push(clampCoord(body.x, row.x)); }
  if (body.y !== undefined) { sets.push('y = ?'); args.push(clampCoord(body.y, row.y)); }
  if (body.ord !== undefined && Number.isFinite(Number(body.ord))) { sets.push('ord = ?'); args.push(Number(body.ord)); }
  if (body.image !== undefined) {
    const img = String(body.image || '').trim();
    if (img && !IMAGE_RE.test(img)) return jsonError('封面图地址不合法');
    sets.push('image = ?'); args.push(img);
  }
  if (body.images !== undefined) { sets.push('images = ?'); args.push(JSON.stringify(cleanImages(body.images))); }
  if (!sets.length) return jsonError('没有要修改的内容');

  sets.push('updated_at = ?'); args.push(Date.now());
  args.push(row.id);
  d.prepare(`UPDATE landmarks SET ${sets.join(', ')} WHERE id = ?`).run(...args);
  const fresh = d.prepare('SELECT * FROM landmarks WHERE id = ?').get(row.id);
  return Response.json({ ok: true, landmark: shape(fresh) });
}

export async function DELETE(req) {
  const { error } = needLogin();
  if (error) return error;

  const url = new URL(req.url);
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id || url.searchParams.get('id'));
  if (!id) return jsonError('缺少 id');
  const row = db().prepare('SELECT * FROM landmarks WHERE id = ?').get(id);
  if (!row) return jsonError('地标不存在', 404);
  db().prepare('DELETE FROM landmarks WHERE id = ?').run(id);
  return Response.json({ ok: true });
}
