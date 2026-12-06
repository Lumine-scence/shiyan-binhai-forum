import Link from 'next/link';
import { currentUser, publicUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { postRow } from '@/lib/data';
import { SITE } from '@/lib/site';
import MePanel from '../../components/MePanel';
import PostCard from '../../components/PostCard';
import { formatDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: '个人中心' };

export default async function MePage({ searchParams }) {
  const sp = (await searchParams) || {};
  const u = currentUser();
  const me = publicUser(u);
  const d = db();
  const welcome = sp.welcome === '1';

  const stats = {
    posts: d.prepare('SELECT COUNT(*) AS c FROM posts WHERE user_id = ?').get(u.id)?.c || 0,
    comments: d.prepare('SELECT COUNT(*) AS c FROM comments WHERE user_id = ?').get(u.id)?.c || 0,
    boards: d.prepare('SELECT COUNT(*) AS c FROM boards WHERE user_id = ?').get(u.id)?.c || 0,
    friends: d.prepare('SELECT COUNT(*) AS c FROM friendships WHERE a_id = ? OR b_id = ?').get(u.id, u.id)?.c || 0,
    likesReceived: d.prepare('SELECT COUNT(*) AS c FROM likes l JOIN posts p ON p.id = l.post_id WHERE p.user_id = ?').get(u.id)?.c || 0,
  };

  const rows = d.prepare(`
    SELECT p.*, u.nickname, u.number, u.avatar_seed, u.avatar_path, u.role
    FROM posts p JOIN users u ON u.id = p.user_id
    WHERE p.user_id = ? AND p.hidden = 0 ORDER BY p.created_at DESC LIMIT 20
  `).all(u.id);
  const myPosts = rows.map((r) => postRow(r, u));

  const myBoards = d.prepare(`
    SELECT b.*, (SELECT COUNT(*) FROM board_options o WHERE o.board_id = b.id) AS option_count,
      (SELECT COUNT(*) FROM board_votes v WHERE v.board_id = b.id) AS vote_count
    FROM boards b WHERE b.user_id = ? ORDER BY b.created_at DESC LIMIT 10
  `).all(u.id);

  return (
    <div className="shell">
      {welcome && (
        <div className="notice" style={{ marginTop: 14 }}>
          欢迎加入{SITE.shortName}！你的专属编号是 <b>#{String(me.number).padStart(4, '0')}</b>，它就是你的登录账号，昵称随时能改。
        </div>
      )}

      {me.mutedUntil > Date.now() && (
        <div className="notice notice-warn" style={{ marginTop: 14 }}>
          你已被管理员{me.mutedUntil >= 4102444800000 ? '永久禁言' : <>禁言至 <b>{formatDateTime(me.mutedUntil)}</b></>}，期间不能发帖、评论和发起投票。
        </div>
      )}

      <div className="page-head">
        <div className="page-head-row">
          <div className="page-head-main">
            <span className="page-kicker">ME</span>
            <h1 className="page-title">个人中心</h1>
          </div>
        </div>
      </div>

      <MePanel user={me} stats={stats} />

      {myBoards.length > 0 && (
        <>
          <section className="section-head">
            <h2 className="section-title">我开的榜单 · {myBoards.length}</h2>
            <Link href="/boards" className="small" style={{ color: 'var(--brand-text)', fontWeight: 600 }}>全部 ›</Link>
          </section>
          <div className="bd-list">
            {myBoards.map((b) => (
              <Link className="bd-board card" href={`/boards/view?id=${b.id}`} key={b.id}>
                <span className="bd-board-main">
                  <span className="bd-board-title">{b.title}{b.status !== 'active' && <span className="tag" style={{ marginLeft: 8 }}>已下线</span>}</span>
                  <span className="bd-board-meta">{b.option_count} 个候选 · {b.vote_count} 票</span>
                </span>
                <span className="bd-board-arrow" aria-hidden="true">›</span>
              </Link>
            ))}
          </div>
        </>
      )}

      <section className="section-head">
        <h2 className="section-title">我的帖子 · {myPosts.length}</h2>
      </section>      {myPosts.length === 0 ? (
        <div className="empty" style={{ padding: '32px 16px' }}>
          <p className="muted">还没有发过帖子，<Link href="/compose" style={{ color: 'var(--brand-text)' }}>去发一条</Link></p>
        </div>
      ) : (
        <div className="feed">
          {myPosts.map((p) => <PostCard key={p.id} post={p} />)}
        </div>
      )}
      <div style={{ height: 16 }} />
    </div>
  );
}
