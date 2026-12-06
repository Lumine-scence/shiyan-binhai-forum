import { db } from '@/lib/db';
import { currentUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').trim();
  if (!q) return Response.json({ users: [] });
  const rows = db().prepare(`
    SELECT id, nickname, number, avatar_seed, avatar_path, role, grade, klass
    FROM users WHERE deactivated = 0 AND (nickname LIKE ? OR CAST(number AS TEXT) LIKE ?)
    ORDER BY number LIMIT 20
  `).all(`%${q}%`, `%${q}%`);
  return Response.json({
    users: rows.map((r) => ({
      id: r.id, nickname: r.nickname, number: r.number, avatarSeed: r.avatar_seed, avatarPath: r.avatar_path, role: r.role, grade: r.grade, klass: r.klass,
    })),
  });
}
