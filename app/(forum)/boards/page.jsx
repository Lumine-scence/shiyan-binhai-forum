import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { SITE } from '@/lib/site';
import { relTime } from '@/lib/format';
import { BoardCreateForm, BoardSearch } from '../../components/BoardForms';

export const dynamic = 'force-dynamic';
export const metadata = { title: '榜单' };

export default async function BoardsPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const d = db();
  const u = currentUser();
  const q = typeof sp.q === 'string' ? sp.q.trim() : '';

  let where = "WHERE b.status = 'active'";
  const params = [];
  if (q) {
    where += ' AND (b.title LIKE ? OR b.intro LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }

  const rows = d.prepare(`
    SELECT b.*, u.nickname, u.number, u.avatar_seed,
      (SELECT COUNT(*) FROM board_options o WHERE o.board_id = b.id) AS option_count,
      (SELECT COUNT(*) FROM board_votes v WHERE v.board_id = b.id) AS vote_count
    FROM boards b JOIN users u ON u.id = b.user_id
    ${where} ORDER BY vote_count DESC, b.created_at DESC LIMIT 60
  `).all(...params);

  return (
    <div className="shell">
      <div className="page-head">
        <div className="page-head-row">
          <div className="page-head-main">
            <span className="page-kicker">RANKING</span>
            <h1 className="page-title">全部榜单</h1>
          </div>
        </div>
        <p className="muted small" style={{ margin: '6px 0 0' }}>
          {SITE.shortName}的同学们自己开的榜，人人可提名、可投票。
        </p>
      </div>

      <BoardSearch initial={q} />

      {u && <BoardCreateForm />}

      {rows.length === 0 ? (
        <div className="empty">
          <img src="/logos/emblem-128.png" alt="" className="empty-seal" />
          <p className="muted">{q ? '没有找到相关榜单' : '还没有榜单，来开第一个吧'}</p>
        </div>
      ) : (
        <div className="bd-list">
          {rows.map((b) => (
            <Link className="bd-board card" href={`/boards/view?id=${b.id}`} key={b.id}>
              <span className="bd-board-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M4 20h16" /><rect x="5" y="11" width="3.4" height="7" rx="1" /><rect x="10.3" y="6" width="3.4" height="12" rx="1" /><rect x="15.6" y="9" width="3.4" height="9" rx="1" />
                </svg>
              </span>
              <span className="bd-board-main">
                <span className="bd-board-title">{b.title}</span>
                {b.intro && <span className="bd-board-intro">{b.intro}</span>}
                <span className="bd-board-meta">
                  {b.nickname} · {relTime(b.created_at)}发起 · {b.option_count} 个候选 · {b.vote_count} 票
                </span>
              </span>
              <span className="bd-board-arrow" aria-hidden="true">›</span>
            </Link>
          ))}
        </div>
      )}
      <div style={{ height: 16 }} />
    </div>
  );
}
