import { db } from '@/lib/db';
import { currentUser, jsonError, isAdmin } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CATEGORIES = ['功能建议', '问题反馈', '内容举报', '其他'];

function shape(r) {
  return {
    id: r.id,
    category: r.category || '其他',
    body: r.body,
    contact: r.contact || '',
    status: r.status === 'done' ? 'done' : 'open',
    reply: r.reply || '',
    createdAt: r.created_at,
    handledAt: r.handled_at || 0,
    author: r.user_id
      ? { id: r.user_id, nickname: r.nickname || '已注销用户', number: r.number || 0, role: r.role || 'member' }
      : null,
  };
}

export async function GET() {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const d = db();

  if (isAdmin(u)) {
    const rows = d.prepare(`
      SELECT f.*, u.nickname, u.number, u.role
      FROM feedback f LEFT JOIN users u ON u.id = f.user_id
      ORDER BY CASE f.status WHEN 'open' THEN 0 ELSE 1 END, f.created_at DESC
      LIMIT 200
    `).all();
    const open = rows.filter((r) => r.status !== 'done').length;
    return Response.json({ feedback: rows.map(shape), open, mine: false });
  }

  const rows = d.prepare(`
    SELECT f.*, u.nickname, u.number, u.role
    FROM feedback f LEFT JOIN users u ON u.id = f.user_id
    WHERE f.user_id = ? ORDER BY f.created_at DESC LIMIT 50
  `).all(u.id);
  return Response.json({ feedback: rows.map(shape), open: 0, mine: true });
}

export async function POST(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const body = await req.json().catch(() => ({}));
  const text = String(body.body || '').trim();
  const category = CATEGORIES.includes(String(body.category)) ? String(body.category) : '其他';
  const contact = String(body.contact || '').trim().slice(0, 40);

  if (text.length < 5) return jsonError('至少写 5 个字，方便我们看懂问题');
  if (text.length > 1000) return jsonError('最多 1000 字');

  // 同一人 1 小时内最多 5 条，避免刷屏
  const recent = db()
    .prepare('SELECT COUNT(*) AS c FROM feedback WHERE user_id = ? AND created_at > ?')
    .get(u.id, Date.now() - 3600 * 1000)?.c || 0;
  if (recent >= 5) return jsonError('提交太频繁了，过一会儿再来');

  const r = db()
    .prepare('INSERT INTO feedback (user_id,category,body,contact,status,created_at) VALUES (?,?,?,?,?,?)')
    .run(u.id, category, text, contact, 'open', Date.now());

  return Response.json({ ok: true, id: Number(r.lastInsertRowid) });
}

export async function PATCH(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  if (!isAdmin(u)) return jsonError('需要管理员权限', 403);

  const body = await req.json().catch(() => ({}));
  const d = db();
  const row = d.prepare('SELECT * FROM feedback WHERE id = ?').get(Number(body.id));
  if (!row) return jsonError('反馈不存在', 404);

  const status = body.status === 'done' ? 'done' : body.status === 'open' ? 'open' : row.status;
  const reply = body.reply === undefined ? row.reply : String(body.reply).trim().slice(0, 500);
  const done = status === 'done';

  d.prepare('UPDATE feedback SET status = ?, reply = ?, handled_by = ?, handled_at = ? WHERE id = ?')
    .run(status, reply, done ? u.id : null, done ? Date.now() : null, row.id);

  // 回复了就给提交者发一条通知
  if (done && reply && row.user_id && reply !== row.reply) {
    d.prepare('INSERT INTO notifications (user_id,kind,body,href,read_at,created_at) VALUES (?,?,?,?,0,?)')
      .run(row.user_id, 'feedback', '你的意见反馈有回复了', '/feedback', Date.now());
  }

  return Response.json({ ok: true, status, reply });
}

export async function DELETE(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const id = Number(new URL(req.url).searchParams.get('id') || 0);
  const d = db();
  const row = d.prepare('SELECT * FROM feedback WHERE id = ?').get(id);
  if (!row) return jsonError('反馈不存在', 404);

  const mine = row.user_id === u.id;
  if (!mine && !isAdmin(u)) return jsonError('无权删除这条反馈', 403);
  // 本人只能撤回还没被处理的那条
  if (!isAdmin(u) && row.status === 'done') return jsonError('已经处理过的反馈不能撤回', 400);

  d.prepare('DELETE FROM feedback WHERE id = ?').run(id);
  return Response.json({ ok: true });
}
