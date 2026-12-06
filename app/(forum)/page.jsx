import Link from 'next/link';
import { currentUser, publicUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { postRow } from '@/lib/data';
import { SITE } from '@/lib/site';
import { seed } from '@/lib/seed';
import HomeBanner from '../components/HomeBanner';
import SearchBox from '../components/SearchBox';
import Composer from '../components/Composer';
import PostCard from '../components/PostCard';

export const dynamic = 'force-dynamic';

export default async function HomePage({ searchParams }) {
  seed();
  const sp = (await searchParams) || {};
  const u = currentUser();
  const me = publicUser(u);
  const d = db();
  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  const sort = sp.sort === 'hot' ? 'hot' : 'latest';

  let where = 'WHERE p.hidden = 0';
  const params = [];
  if (q) {
    // 匿名帖不参与昵称匹配，避免搜昵称就能翻出匿名内容
    where += ' AND (p.body LIKE ? OR p.title LIKE ? OR (p.anonymous = 0 AND u.nickname LIKE ?))';
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const order = sort === 'hot'
    ? 'ORDER BY (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) DESC, p.created_at DESC'
    : 'ORDER BY p.pinned DESC, p.created_at DESC';

  const rows = d.prepare(`
    SELECT p.*, u.nickname, u.number, u.avatar_seed, u.avatar_path, u.role
    FROM posts p JOIN users u ON u.id = p.user_id
    ${where} ${order} LIMIT 30
  `).all(...params);
  const posts = rows.map((r) => postRow(r, u));

  const totalPosts = d.prepare('SELECT COUNT(*) AS c FROM posts WHERE hidden = 0').get()?.c || 0;
  const totalUsers = d.prepare('SELECT COUNT(*) AS c FROM users WHERE deactivated = 0').get()?.c || 0;
  const totalBoards = d.prepare("SELECT COUNT(*) AS c FROM boards WHERE status = 'active'").get()?.c || 0;
  const totalPolls = d.prepare('SELECT COUNT(*) AS c FROM polls').get()?.c || 0;

  const hotBoards = d.prepare(`
    SELECT b.id, b.title, b.intro,
      (SELECT COUNT(*) FROM board_options o WHERE o.board_id = b.id) AS option_count,
      (SELECT COUNT(*) FROM board_votes v WHERE v.board_id = b.id) AS vote_count
    FROM boards b WHERE b.status = 'active'
    ORDER BY vote_count DESC LIMIT 3
  `).all();

  return (
    <div className="shell">
      {!q && <HomeBanner />}

      <SearchBox initial={q} />

      {!q && (
        <div className="motto-strip">
          <span>{SITE.fullName}</span>
          <span style={{ marginLeft: 'auto', opacity: 0.9 }}>{SITE.motto}</span>
        </div>
      )}

      {!q && (
        <section className="section-head" style={{ marginTop: 22 }}>
          <h2 className="section-title">校园热榜</h2>
          <Link href="/boards" className="small" style={{ color: 'var(--brand-text)', fontWeight: 600 }}>全部榜单 ›</Link>
        </section>
      )}
      {!q && (
        <div className="bd-list">
          {hotBoards.map((b) => (
            <Link className="bd-board card" href={`/boards/view?id=${b.id}`} key={b.id}>
              <span className="bd-board-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M4 20h16" /><rect x="5" y="11" width="3.4" height="7" rx="1" /><rect x="10.3" y="6" width="3.4" height="12" rx="1" /><rect x="15.6" y="9" width="3.4" height="9" rx="1" />
                </svg>
              </span>
              <span className="bd-board-main">
                <span className="bd-board-title">{b.title}</span>
                {b.intro && <span className="bd-board-intro">{b.intro}</span>}
                <span className="bd-board-meta">{b.option_count} 个候选 · {b.vote_count} 票</span>
              </span>
              <span className="bd-board-arrow" aria-hidden="true">›</span>
            </Link>
          ))}
        </div>
      )}

      {!q && (
        <section className="section-head">
          <h2 className="section-title">{me ? `你好，${me.nickname}` : '校园广场'}</h2>
          <div className="sort-switch" style={{ display: 'flex', gap: 6 }}>
            <Link href="/?sort=latest" className={`btn btn-sm${sort === 'latest' ? ' btn-primary' : ' btn-ghost'}`}>最新</Link>
            <Link href="/?sort=hot" className={`btn btn-sm${sort === 'hot' ? ' btn-primary' : ' btn-ghost'}`}>最热</Link>
          </div>
        </section>
      )}

      {q && (
        <section className="section-head" style={{ marginTop: 8 }}>
          <h2 className="section-title">「{q}」的搜索结果</h2>
          <Link href="/" className="small" style={{ color: 'var(--brand-text)', fontWeight: 600 }}>清除</Link>
        </section>
      )}

      {me && !q && <Composer me={me} />}

      {posts.length === 0 ? (
        <div className="empty">
          <img src="/logos/emblem-128.png" alt="" className="empty-seal" />
          <p className="muted">{q ? '没有找到相关帖子' : '还没有帖子，来发第一条吧'}</p>
        </div>
      ) : (
        <div className="feed">
          {posts.map((p) => <PostCard key={p.id} post={p} />)}
        </div>
      )}

      <section className="section-head">
        <h2 className="section-title">关于{SITE.shortName}</h2>
      </section>
      <div className="school-card">
        <img className="school-card-photo" src="/img/campus-gate.jpg" alt={`${SITE.fullName}校门`} />
        <div className="school-card-body">
          <h3 className="school-card-title">{SITE.fullName}</h3>
          <p className="school-card-en">{SITE.enName}</p>
          <p className="school-card-intro">{SITE.intro}</p>
          <dl className="school-facts">
            <div className="school-fact"><dt>校训</dt><dd>{SITE.motto}</dd></div>
            <div className="school-fact"><dt>建校</dt><dd>{SITE.founded}</dd></div>
            <div className="school-fact"><dt>性质</dt><dd>{SITE.nature}</dd></div>
            <div className="school-fact"><dt>地址</dt><dd>{SITE.address}</dd></div>
          </dl>
          <div style={{ marginTop: 14, display: 'flex', gap: 8 }}>
            <Link href="/campus" className="btn btn-sm btn-primary">校园地图</Link>
            <Link href="/features" className="btn btn-sm">更多功能</Link>
          </div>
        </div>
      </div>

      <div style={{ height: 8 }} />
      <p className="small muted" style={{ textAlign: 'center', padding: '10px 0 0' }}>
        {totalUsers} 位同学 · {totalPosts} 条帖子 · {totalBoards} 个榜单 · {totalPolls} 个投票
      </p>
    </div>
  );
}
