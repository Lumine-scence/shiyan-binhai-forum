import { db } from '@/lib/db';
import { currentUser, jsonError } from '@/lib/auth';
import { boardDetail } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const d = db();
  const u = currentUser();
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').trim();
  const status = url.searchParams.get('status') || 'active';

  let where = 'WHERE 1=1';
  const params = [];
  if (status === 'active') where += " AND b.status = 'active'";
  else if (status === 'disabled') where += " AND b.status = 'disabled'";
  if (q) {
    where += ' AND (b.title LIKE ? OR b.intro LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }

  const rows = d.prepare(`
    SELECT b.*, u.nickname, u.number, u.avatar_seed, u.avatar_path, u.role,
      (SELECT COUNT(*) FROM board_options o WHERE o.board_id = b.id) AS option_count,
      (SELECT COUNT(*) FROM board_votes v WHERE v.board_id = b.id) AS vote_count
    FROM boards b JOIN users u ON u.id = b.user_id
    ${where} ORDER BY b.created_at DESC LIMIT 60
  `).all(...params);

  return Response.json({
    boards: rows.map((b) => ({
      id: b.id,
      title: b.title,
      intro: b.intro || '',
      status: b.status,
      createdAt: b.created_at,
      optionCount: b.option_count,
      voteCount: b.vote_count,
      owner: { id: b.user_id, nickname: b.nickname, number: b.number, avatarSeed: b.avatar_seed, avatarPath: b.avatar_path, role: b.role },
      canManage: !!u && (u.id === b.user_id || u.role === 'admin'),
    })),
  });
}

export async function POST(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const body = await req.json().catch(() => ({}));
  const title = String(body.title || '').trim();
  const intro = String(body.intro || '').trim().slice(0, 120);
  if (title.length < 2) return jsonError('榜单名称至少 2 个字');
  if (title.length > 20) return jsonError('榜单名称最多 20 个字');
  const d = db();
  const mine = d.prepare("SELECT COUNT(*) AS c FROM boards WHERE user_id = ? AND created_at > ?").get(u.id, Date.now() - 86400000)?.c || 0;
  if (mine >= 5) return jsonError('一天最多创建 5 个榜单');
  const r = d.prepare('INSERT INTO boards (user_id,title,intro,created_at) VALUES (?,?,?,?)')
    .run(u.id, title, intro, Date.now());
  return Response.json({ ok: true, id: Number(r.lastInsertRowid) });
}
