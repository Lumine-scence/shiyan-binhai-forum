import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { postRow } from '@/lib/data';
import { normalizeKlass } from '@/lib/grades';
import { relTime, padNumber } from '@/lib/format';
import Avatar from '../../components/Avatar';
import PostCard from '../../components/PostCard';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }) {
  const sp = (await searchParams) || {};
  const row = db().prepare('SELECT nickname FROM users WHERE number = ?').get(Number(sp.n));
  return { title: row ? `${row.nickname} 的主页` : '用户' };
}

export default async function UserPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const number = Number(sp.n);
  if (!number) notFound();

  const d = db();
  const u = currentUser();
  const target = d.prepare('SELECT * FROM users WHERE number = ? AND deactivated = 0').get(number);
  if (!target) notFound();

  const rows = d.prepare(`
    SELECT p.*, u.nickname, u.number, u.avatar_seed, u.avatar_path, u.role
    FROM posts p JOIN users u ON u.id = p.user_id
    WHERE p.user_id = ? AND p.hidden = 0 AND p.anonymous = 0 ORDER BY p.created_at DESC LIMIT 20
  `).all(target.id);
  const posts = rows.map((r) => postRow(r, u));

  const boards = d.prepare(`
    SELECT b.*, (SELECT COUNT(*) FROM board_options o WHERE o.board_id = b.id) AS option_count,
      (SELECT COUNT(*) FROM board_votes v WHERE v.board_id = b.id) AS vote_count
    FROM boards b WHERE b.user_id = ? AND b.status = 'active' ORDER BY b.created_at DESC LIMIT 10
  `).all(target.id);

  const isMe = u?.id === target.id;
  const isFriend = u
    ? !!d.prepare('SELECT 1 FROM friendships WHERE a_id = ? AND b_id = ?')
        .get(Math.min(u.id, target.id), Math.max(u.id, target.id))
    : false;
  const canDm = isFriend || target.role === 'admin' || u?.role === 'admin';

  return (
    <div className="shell">
      <div className="page-head">
        <div className="page-head-row">
          <div className="page-head-main">
            <span className="page-kicker">PROFILE</span>
            <h1 className="page-title">{target.nickname}</h1>
          </div>
        </div>
      </div>

      <div className="school-card" style={{ marginBottom: 14 }}>
        <div className="school-card-body" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <Avatar name={target.nickname} number={target.number} seed={target.avatar_seed} size={64} admin={target.role === 'admin'} src={target.avatar_path} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 className="school-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {target.nickname}
              {target.role === 'admin' && <span className="tag tag-brand">管理员</span>}
            </h2>
            <p className="school-card-en">{padNumber(target.number)}</p>
            {target.bio && <p className="small muted" style={{ margin: '6px 0 0' }}>{target.bio}</p>}
            <p className="small muted" style={{ margin: '4px 0 0' }}>
              {[target.grade, normalizeKlass(target.klass)].filter(Boolean).join(' ')}
              {target.grade || target.klass ? ' · ' : ''}
              加入于 {relTime(target.created_at)}
            </p>
          </div>
          {isMe ? (
            <Link href="/me" className="btn btn-sm">编辑资料</Link>
          ) : !u ? (
            <Link href="/login?next=%2Fu" className="btn btn-sm">登录后私信</Link>
          ) : canDm ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
              <Link href={`/messages?with=${target.id}`} className="btn btn-sm btn-primary">发私信</Link>
              {!isFriend && <span className="small muted">和管理员聊天不用先加好友</span>}
            </div>
          ) : (
            <Link href="/messages" className="btn btn-sm">加好友后私信</Link>
          )}
        </div>
      </div>

      {boards.length > 0 && (
        <>
          <section className="section-head">
            <h2 className="section-title">TA 的榜单 · {boards.length}</h2>
          </section>
          <div className="bd-list">
            {boards.map((b) => (
              <Link className="bd-board card" href={`/boards/view?id=${b.id}`} key={b.id}>
                <span className="bd-board-main">
                  <span className="bd-board-title">{b.title}</span>
                  <span className="bd-board-meta">{b.option_count} 个候选 · {b.vote_count} 票</span>
                </span>
                <span className="bd-board-arrow" aria-hidden="true">›</span>
              </Link>
            ))}
          </div>
        </>
      )}

      <section className="section-head">
        <h2 className="section-title">TA 的帖子 · {posts.length}</h2>
      </section>
      {posts.length === 0 ? (
        <div className="empty" style={{ padding: '32px 16px' }}>
          <p className="muted">还没有发过帖子</p>
        </div>
      ) : (
        <div className="feed">
          {posts.map((p) => <PostCard key={p.id} post={p} />)}
        </div>
      )}
      <div style={{ height: 16 }} />
    </div>
  );
}
