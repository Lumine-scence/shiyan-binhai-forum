import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { pollPayload } from '@/lib/data';
import { countdown, relTime } from '@/lib/format';
import { SITE } from '@/lib/site';
import PollCreateForm from '../../components/PollCreateForm';
import Avatar from '../../components/Avatar';

export const dynamic = 'force-dynamic';
export const metadata = { title: '投票' };

export default async function PollsPage() {
  const d = db();
  const u = currentUser();
  const now = Date.now();

  const rows = d.prepare(`
    SELECT pl.id AS poll_id, pl.mode, pl.closes_at, p.id AS post_id, p.title, p.body, p.created_at, p.user_id, p.anonymous,
           u.nickname, u.number, u.avatar_seed, u.avatar_path, u.role
    FROM polls pl JOIN posts p ON p.id = pl.post_id JOIN users u ON u.id = p.user_id
    WHERE p.hidden = 0
    ORDER BY (pl.closes_at > ?) DESC, pl.closes_at ASC LIMIT 40
  `).all(now);

  const polls = rows.map((r) => ({
    pollId: r.poll_id,
    postId: r.post_id,
    title: r.title,
    body: r.body,
    createdAt: r.created_at,
    author: r.anonymous
      ? { id: 0, nickname: '匿名同学', number: 0, avatarSeed: 7, avatarPath: null, role: 'member' }
      : { id: r.user_id, nickname: r.nickname, number: r.number, avatarSeed: r.avatar_seed, avatarPath: r.avatar_path, role: r.role },
    ...pollPayload(r.poll_id, u),
  }));

  const active = polls.filter((p) => !p.closed);
  const closed = polls.filter((p) => p.closed);

  return (
    <div className="shell">
      <div className="page-head">
        <div className="page-head-row">
          <div className="page-head-main">
            <span className="page-kicker">POLL</span>
            <h1 className="page-title">校园投票</h1>
          </div>
        </div>
        <p className="muted small" style={{ margin: '6px 0 0' }}>
          单选或多选都可以，截止时间一到自动揭晓结果。
        </p>
      </div>

      {u && <PollCreateForm />}

      <section className="section-head">
        <h2 className="section-title">进行中 · {active.length}</h2>
      </section>
      {active.length === 0 ? (
        <div className="empty">
          <img src="/logos/emblem-128.png" alt="" className="empty-seal" />
          <p className="muted">暂时没有进行中的投票</p>
        </div>
      ) : (
        <div className="poll-list">
          {active.map((p) => (
            <Link className="poll-card card" href={`/t?id=${p.postId}`} key={p.pollId}>
              <div className="poll-card-head">
                <Avatar name={p.author.nickname} number={p.author.number} seed={p.author.avatarSeed} size={28} src={p.author.avatarPath} />
                <span className="poll-card-author">{p.author.nickname}</span>
                <span className="poll-feed-tag">{p.mode === 'multiple' ? '多选' : '单选'}</span>
                <span className="muted small" style={{ marginLeft: 'auto' }}>{p.totalVotes} 票</span>
              </div>
              <h3 className="poll-card-title">{p.title}</h3>
              {p.body && <p className="poll-card-body">{p.body}</p>}
              <div className="poll-card-foot">
                <span className="small muted">{countdown(p.closesAt)}</span>
                <span className="poll-row-arrow" aria-hidden="true">›</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {closed.length > 0 && (
        <>
          <section className="section-head">
            <h2 className="section-title">已截止 · {closed.length}</h2>
          </section>
          <div className="poll-list">
            {closed.map((p) => {
              const winner = [...p.options].sort((a, b) => b.votes - a.votes)[0];
              return (
                <Link className="poll-card card poll-locked" href={`/t?id=${p.postId}`} key={p.pollId}>
                  <div className="poll-card-head">
                    <span className="poll-feed-tag">已截止</span>
                    <span className="muted small" style={{ marginLeft: 'auto' }}>{p.totalVotes} 票</span>
                  </div>
                  <h3 className="poll-card-title">{p.title}</h3>
                  {winner && (
                    <p className="poll-card-body">
                      结果：<b style={{ color: 'var(--brand-text)' }}>{winner.label}</b>（{winner.votes} 票 · {winner.percent}%）
                    </p>
                  )}
                  <div className="poll-card-foot">
                    <span className="small muted">{relTime(p.closesAt)}截止</span>
                    <span className="poll-row-arrow" aria-hidden="true">›</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}
      <div style={{ height: 16 }} />
    </div>
  );
}
