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
import FeedFilters from '../components/FeedFilters';
import { resolveSort, resolveRange, rangeSince, rangeLabel } from '@/lib/feed';
import { isGrade } from '@/lib/grades';

export const dynamic = 'force-dynamic';

export default async function HomePage({ searchParams }) {
  seed();
  const sp = (await searchParams) || {};
  const u = currentUser();
  const me = publicUser(u);
  const d = db();
  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  const sort = resolveSort(sp.sort);
  const range = resolveRange(sp.range);
  const PAGE_SIZE = 30;
  const pageRaw = Number(sp.page || 1);
  const pageAsked = Number.isFinite(pageRaw) && pageRaw > 0 ? Math.floor(pageRaw) : 1;
  const myGrade = isGrade(me?.grade) ? me.grade : '';
  const gradeOnly = sort === 'grade';
  const needGrade = gradeOnly && !myGrade;

  let where = 'WHERE p.hidden = 0';
  const params = [];
  if (q) {
    // 匿名帖不参与昵称匹配，避免搜昵称就能翻出匿名内容
    where += ' AND (p.body LIKE ? OR p.title LIKE ? OR (p.anonymous = 0 AND u.nickname LIKE ?))';
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  // 同级：只看同年级的帖子；没填年级时返回空并提示
  if (gradeOnly && myGrade) {
    where += ' AND p.grade = ?';
    params.push(myGrade);
  }
  if (needGrade) where += ' AND 1 = 0';

  const since = rangeSince(range);
  if (since) {
    where += ' AND p.created_at >= ?';
    params.push(since);
  }

  const order = sort === 'hot'
    ? 'ORDER BY (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) DESC, p.created_at DESC'
    : 'ORDER BY p.pinned DESC, p.created_at DESC';

  // 总数用于算页数（where 里可能引用 u.nickname，所以同样要 JOIN）
  const totalMatched = d.prepare(`
    SELECT COUNT(*) AS c FROM posts p JOIN users u ON u.id = p.user_id ${where}
  `).get(...params)?.c || 0;
  const totalPages = Math.max(1, Math.ceil(totalMatched / PAGE_SIZE));
  const curPage = Math.min(pageAsked, totalPages);
  const offset = (curPage - 1) * PAGE_SIZE;

  const rows = d.prepare(`
    SELECT p.*, u.nickname, u.number, u.avatar_seed, u.avatar_path, u.role
    FROM posts p JOIN users u ON u.id = p.user_id
    ${where} ${order} LIMIT ? OFFSET ?
  `).all(...params, PAGE_SIZE, offset);
  const posts = rows.map((r) => postRow(r, u));

  // 翻页链接：保留搜索/排序/时间范围，回到列表位置
  const hrefFor = (p) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (sort !== 'latest') params.set('sort', sort);
    if (range !== 'all') params.set('range', range);
    if (p > 1) params.set('page', String(p));
    const s = params.toString();
    return s ? `/?${s}#feed` : '/#feed';
  };

  // 页码窗口：首尾 + 当前附近，中间用省略号
  const pageNumbers = [];
  if (totalPages > 1) {
    const wanted = new Set([1, totalPages, curPage, curPage - 1, curPage + 1]);
    const nums = [...wanted].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
    let prev = 0;
    for (const n of nums) {
      if (prev && n - prev > 1) pageNumbers.push('…');
      pageNumbers.push(n);
      prev = n;
    }
  }

  const totalPosts = d.prepare('SELECT COUNT(*) AS c FROM posts WHERE hidden = 0').get()?.c || 0;
  const totalUsers = d.prepare('SELECT COUNT(*) AS c FROM users WHERE deactivated = 0').get()?.c || 0;
  const totalBoards = d.prepare("SELECT COUNT(*) AS c FROM boards WHERE status = 'active'").get()?.c || 0;
  const totalPolls = d.prepare('SELECT COUNT(*) AS c FROM polls').get()?.c || 0;

  const banners = d.prepare('SELECT * FROM banners ORDER BY ord, id LIMIT 6').all().map((b) => ({
    id: b.id,
    tag: b.tag || '',
    title: b.title,
    desc: b.desc || '',
    ctaLabel: b.cta_label || '查看',
    ctaHref: b.cta_href || '/',
    image: b.image || null,
    gradient: b.gradient || null,
  }));

  const hotBoards = d.prepare(`
    SELECT b.id, b.title, b.intro,
      (SELECT COUNT(*) FROM board_options o WHERE o.board_id = b.id) AS option_count,
      (SELECT COUNT(*) FROM board_votes v WHERE v.board_id = b.id) AS vote_count
    FROM boards b WHERE b.status = 'active'
    ORDER BY vote_count DESC LIMIT 3
  `).all();

  return (
    <div className="shell">
      {!q && <HomeBanner banners={banners} />}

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
        </section>
      )}

      {q && (
        <section className="section-head" style={{ marginTop: 8 }}>
          <h2 className="section-title">「{q}」的搜索结果{range !== 'all' ? ` · ${rangeLabel(range)}` : ''}</h2>
          <Link href="/" className="small" style={{ color: 'var(--brand-text)', fontWeight: 600 }}>清除</Link>
        </section>
      )}

      <FeedFilters sort={sort} range={range} q={q} hasGrade={!!myGrade} />

      {needGrade && (
        <div className="notice" style={{ marginBottom: 12 }}>
          你还没填写年级，没法只看同级。去<Link href="/me" style={{ color: 'var(--brand-text)', fontWeight: 600 }}>个人中心</Link>填一下，或者切回「最新」。
        </div>
      )}

      {me && !q && <Composer me={me} />}

      {posts.length === 0 ? (
        <div className="empty">
          <img src="/logos/emblem-128.png" alt="" className="empty-seal" />
          <p className="muted">
            {needGrade
              ? '填写年级后就能看到同级的帖子了'
              : q
                ? `没有找到${range === 'all' ? '' : rangeLabel(range) + '内的'}相关帖子`
                : range === 'all'
                  ? '还没有帖子，来发第一条吧'
                  : `${rangeLabel(range)}还没有新帖子`}
          </p>
        </div>
      ) : (
        <>
          <div className="feed" id="feed">
            {posts.map((p) => <PostCard key={p.id} post={p} />)}
          </div>

          {totalPages > 1 && (
            <nav className="pager" aria-label="分页">
              {curPage > 1 ? (
                <Link className="pg pg-nav" href={hrefFor(curPage - 1)} rel="prev">上一页</Link>
              ) : (
                <span className="pg pg-nav is-off" aria-disabled="true">上一页</span>
              )}

              {pageNumbers.map((n, i) => (
                n === '…'
                  ? <span className="pg pg-gap" key={`gap-${i}`} aria-hidden="true">…</span>
                  : n === curPage
                    ? <span className="pg is-current" key={n} aria-current="page">{n}</span>
                    : <Link className="pg" key={n} href={hrefFor(n)}>{n}</Link>
              ))}

              {curPage < totalPages ? (
                <Link className="pg pg-nav" href={hrefFor(curPage + 1)} rel="next">下一页</Link>
              ) : (
                <span className="pg pg-nav is-off" aria-disabled="true">下一页</span>
              )}

              <span className="pg pg-info">第 {curPage}/{totalPages} 页 · 共 {totalMatched} 条</span>
            </nav>
          )}
        </>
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
