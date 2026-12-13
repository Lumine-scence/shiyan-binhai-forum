import { notFound } from 'next/navigation';
import { currentUser, publicUser, isAdmin, getSetting } from '@/lib/auth';
import { db } from '@/lib/db';
import AdminPanel from '../../components/AdminPanel';

export const dynamic = 'force-dynamic';
export const metadata = { title: '管理后台' };

export default async function AdminPage() {
  const u = currentUser();
  if (!u || !isAdmin(u)) notFound();
  const d = db();

  const users = d.prepare(`
    SELECT u.*, (SELECT COUNT(*) FROM posts p WHERE p.user_id = u.id) AS post_count
    FROM users u ORDER BY u.number
  `).all().map((r) => ({
    ...publicUser(r),
    deactivated: !!r.deactivated,
    postCount: r.post_count || 0,
  }));

  const posts = d.prepare(`
    SELECT p.id, p.title, p.body, p.kind, p.pinned, p.hidden, p.anonymous, p.created_at,
           u.nickname, u.number AS author_number
    FROM posts p JOIN users u ON u.id = p.user_id
    ORDER BY p.created_at DESC LIMIT 100
  `).all().map((r) => ({
    id: r.id,
    title: r.title || null,
    body: r.body || '',
    kind: r.kind,
    pinned: !!r.pinned,
    hidden: !!r.hidden,
    anonymous: !!r.anonymous,
    createdAt: r.created_at,
    authorNickname: r.nickname,
    authorNumber: r.author_number,
  }));

  const announcements = d.prepare('SELECT * FROM announcements ORDER BY pinned DESC, created_at DESC LIMIT 100').all()
    .map((a) => ({ id: a.id, title: a.title, body: a.body, tag: a.tag || '公告', pinned: !!a.pinned, createdAt: a.created_at }));

  const activities = d.prepare('SELECT * FROM activities ORDER BY COALESCE(starts_at, created_at) DESC LIMIT 100').all()
    .map((a) => ({ id: a.id, title: a.title, body: a.body, place: a.place || '', startsAt: a.starts_at || null, createdAt: a.created_at }));

  return (
    <div className="shell">
      <div className="page-head">
        <div className="page-head-row">
          <div className="page-head-main">
            <span className="page-kicker">ADMIN</span>
            <h1 className="page-title">管理后台</h1>
          </div>
        </div>
        <p className="muted small" style={{ margin: '6px 0 0' }}>
          只管内容和秩序：禁言、封号、置顶、隐藏、公告、活动。私信依旧只有收发双方能看到。
        </p>
      </div>

      <AdminPanel
        me={publicUser(u)}
        backupToken={getSetting('backup_token', '')}
        initialUsers={users}
        initialPosts={posts}
        initialAnnouncements={announcements}
        initialActivities={activities}
      />
      <div style={{ height: 16 }} />
    </div>
  );
}
