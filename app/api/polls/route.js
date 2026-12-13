import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';
import { cleanGrade } from '@/lib/grades';
import { pollPayload } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const u = currentUser();
  const d = db();
  const url = new URL(req.url);
  const status = url.searchParams.get('status') || 'active';
  const now = Date.now();
  let where = 'WHERE p.hidden = 0';
  if (status === 'active') where += ' AND pl.closes_at > ?';
  else if (status === 'closed') where += ' AND pl.closes_at <= ?';
  const params = status === 'all' ? [] : [now];

  const rows = d.prepare(`
    SELECT pl.id AS poll_id, pl.mode, pl.closes_at, p.id AS post_id, p.title, p.body, p.created_at, p.user_id,
           u.nickname, u.number, u.avatar_seed, u.avatar_path
    FROM polls pl JOIN posts p ON p.id = pl.post_id JOIN users u ON u.id = p.user_id
    ${where} ORDER BY pl.closes_at ASC LIMIT 50
  `).all(...params);

  return Response.json({
    polls: rows.map((r) => ({
      pollId: r.poll_id,
      postId: r.post_id,
      title: r.title,
      body: r.body,
      createdAt: r.created_at,
      author: { id: r.user_id, nickname: r.nickname, number: r.number, avatarSeed: r.avatar_seed, avatarPath: r.avatar_path },
      ...pollPayload(r.poll_id, u),
    })),
  });
}

export async function POST(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  if (u.muted_until && u.muted_until > Date.now()) return jsonError('你已被禁言，暂时不能发起投票', 403);
  const body = await req.json().catch(() => ({}));
  const title = String(body.title || '').trim();
  const desc = String(body.body || '').trim().slice(0, 2000);
  const mode = body.mode === 'multiple' ? 'multiple' : 'single';
  const options = Array.isArray(body.options) ? body.options.map((s) => String(s).trim()).filter(Boolean) : [];
  const closesAt = Date.parse(body.closesAt || '');

  if (!title) return jsonError('标题必填');
  if (title.length > 20) return jsonError('标题最多 20 字');
  if (options.length < 2) return jsonError('至少需要 2 个选项');
  if (options.length > 8) return jsonError('最多 8 个选项');
  if (options.some((o) => o.length > 20)) return jsonError('每个选项最多 20 字');
  if (!Number.isFinite(closesAt)) return jsonError('请选择截止时间');
  const now = Date.now();
  if (closesAt < now + 3600e3) return jsonError('截止时间至少 1 小时后');
  if (closesAt > now + 30 * 86400e3) return jsonError('截止时间最多 30 天内');

  const d = db();
  const anonymous = body.anonymous ? 1 : 0;
  const grade = cleanGrade(body.grade);
  const pid = Number(d.prepare('INSERT INTO posts (user_id,kind,body,title,grade,anonymous,created_at) VALUES (?,?,?,?,?,?,?)')
    .run(u.id, 'poll', desc, title, grade, anonymous, now).lastInsertRowid);
  const pollId = Number(d.prepare('INSERT INTO polls (post_id,mode,closes_at) VALUES (?,?,?)')
    .run(pid, mode, closesAt).lastInsertRowid);
  const insOpt = d.prepare('INSERT INTO poll_options (poll_id,label,ord) VALUES (?,?,?)');
  options.forEach((label, i) => insOpt.run(pollId, label, i));
  return Response.json({ ok: true, postId: pid, pollId, anonymous: !!anonymous });
}
