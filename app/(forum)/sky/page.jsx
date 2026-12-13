import { db } from '@/lib/db';
import { seed } from '@/lib/seed';
import StarField from '../../components/StarField';

export const dynamic = 'force-dynamic';
export const metadata = { title: '星空' };

export default async function SkyPage() {
  seed();
  const rows = db().prepare(`
    SELECT p.id, p.title, p.body, p.kind, p.anonymous, p.created_at, u.nickname, u.number
    FROM posts p JOIN users u ON u.id = p.user_id
    WHERE p.hidden = 0
    ORDER BY p.created_at DESC LIMIT 80
  `).all();

  const posts = rows.map((r) => ({
    id: r.id,
    title: r.title || '',
    body: String(r.body || '').slice(0, 160),
    kind: r.kind,
    anonymous: !!r.anonymous,
    nickname: r.anonymous ? '匿名同学' : r.nickname,
    number: r.anonymous ? 0 : r.number,
    createdAt: r.created_at,
  }));

  return <StarField posts={posts} />;
}
