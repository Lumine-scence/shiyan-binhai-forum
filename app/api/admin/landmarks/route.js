import { db } from '@/lib/db';
import { currentUser, jsonError, isAdmin, getSetting, setSetting } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ICONS = ['building', 'book', 'lab', 'sport', 'food', 'home', 'hall', 'heart', 'gate', 'map', 'star', 'spark'];

function guard() {
  const u = currentUser();
  if (!u) return { error: jsonError('未登录', 401) };
  if (!isAdmin(u)) return { error: jsonError('需要管理员权限', 403) };
  return { me: u };
}

function shape(l) {
  return { id: l.id, name: l.name, intro: l.intro || '', icon: l.icon || 'building', x: l.x, y: l.y, ord: l.ord || 0 };
}

function clampCoord(v, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(96, Math.max(4, Math.round(n * 10) / 10));
}

const IMAGE_RE = /^\/(api\/images\/[A-Za-z0-9_-]{4,40}|img\/[\w./-]{1,80})$/;
const DEFAULT_MAP = '/img/campus-aerial.jpg';

export async function GET() {
  const { error } = guard();
  if (error) return error;
  const rows = db().prepare('SELECT * FROM landmarks ORDER BY ord, id').all();
  return Response.json({ landmarks: rows.map(shape), mapImage: getSetting('map_image', DEFAULT_MAP) });
}

export async function POST(req) {
  const { error } = guard();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim().slice(0, 20);
  if (!name) return jsonError('地标名称必填');
  const d = db();
  const icon = ICONS.includes(body.icon) ? body.icon : 'building';
  const r = d.prepare('INSERT INTO landmarks (name,intro,icon,x,y,ord) VALUES (?,?,?,?,?,?)')
    .run(name, String(body.intro || '').trim().slice(0, 120), icon, clampCoord(body.x, 50), clampCoord(body.y, 50), Number(body.ord) || 99);
  const row = d.prepare('SELECT * FROM landmarks WHERE id = ?').get(Number(r.lastInsertRowid));
  return Response.json({ ok: true, landmark: shape(row) });
}

export async function PATCH(req) {
  const { error } = guard();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const d = db();
  // 只改地图底图时不需要地标 id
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
  if (body.intro !== undefined) { sets.push('intro = ?'); args.push(String(body.intro).trim().slice(0, 120)); }
  if (body.icon !== undefined) { sets.push('icon = ?'); args.push(ICONS.includes(body.icon) ? body.icon : 'building'); }
  if (body.x !== undefined) { sets.push('x = ?'); args.push(clampCoord(body.x, row.x)); }
  if (body.y !== undefined) { sets.push('y = ?'); args.push(clampCoord(body.y, row.y)); }
  if (body.ord !== undefined && Number.isFinite(Number(body.ord))) { sets.push('ord = ?'); args.push(Number(body.ord)); }
  if (!sets.length) return jsonError('没有要修改的内容');

  args.push(row.id);
  d.prepare(`UPDATE landmarks SET ${sets.join(', ')} WHERE id = ?`).run(...args);
  const fresh = d.prepare('SELECT * FROM landmarks WHERE id = ?').get(row.id);
  return Response.json({ ok: true, landmark: shape(fresh) });
}

export async function DELETE(req) {
  const { error } = guard();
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
