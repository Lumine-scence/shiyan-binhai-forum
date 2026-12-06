import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { seed } from '@/lib/seed';
import { SITE } from '@/lib/site';
import { relTime, formatDateTime, normalizeHref } from '@/lib/format';
import MarkNotificationsRead from '../../components/MarkNotificationsRead';
import { IconMegaphone, IconSpark, IconUsers, IconStar } from '../../components/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: '动态' };

export default async function AnnouncementsPage() {
  seed();
  const d = db();
  const u = currentUser();

  const announcements = d.prepare('SELECT * FROM announcements ORDER BY pinned DESC, created_at DESC LIMIT 20').all();
  const activities = d.prepare('SELECT * FROM activities ORDER BY starts_at ASC LIMIT 20').all();
  const notifications = u
    ? d.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20').all(u.id)
    : [];

  return (
    <div className="shell">
      <div className="page-head">
        <div className="page-head-row">
          <div className="page-head-main">
            <span className="page-kicker">CAMPUS</span>
            <h1 className="page-title">校园动态</h1>
          </div>
        </div>
        <p className="muted small" style={{ margin: '6px 0 0' }}>
          公告、活动与你的消息，都在这里。
        </p>
      </div>

      <section className="section-head">
        <h2 className="section-title">公告 · {announcements.length}</h2>
      </section>
      <div className="notice-list">
        {announcements.map((a) => (
          <article className="notice-card card" key={a.id}>
            <div className="notice-card-head">
              <span className={`tag${a.pinned ? ' tag-brand' : ''}`}>{a.pinned ? '置顶' : a.tag}</span>
              <span className="muted small" style={{ marginLeft: 'auto' }}>{relTime(a.created_at)}</span>
            </div>
            <h3 className="notice-title">{a.title}</h3>
            <p className="notice-body">{a.body}</p>
          </article>
        ))}
      </div>

      <section className="section-head">
        <h2 className="section-title">近期活动 · {activities.length}</h2>
      </section>
      <div className="poll-list">
        {activities.map((a) => (
          <article className="poll-card card" key={a.id}>
            <div className="poll-card-head">
              <span className="poll-feed-tag">活动</span>
              {a.place && <span className="muted small">· {a.place}</span>}
              <span className="muted small" style={{ marginLeft: 'auto' }}>{a.starts_at ? formatDateTime(a.starts_at) : '时间待定'}</span>
            </div>
            <h3 className="poll-card-title">{a.title}</h3>
            <p className="poll-card-body">{a.body}</p>
          </article>
        ))}
      </div>

      {u && <MarkNotificationsRead hasUnread={notifications.some((n) => !n.read_at)} />}

      {u && (
        <>
          <section className="section-head">
            <h2 className="section-title">我的消息 · {notifications.length}</h2>
          </section>
          {notifications.length === 0 ? (
            <div className="empty" style={{ padding: '28px 16px' }}>
              <p className="muted">还没有新消息</p>
            </div>
          ) : (
            <div className="notice-list">
              {notifications.map((n) => (
                <Link
                  className="notice-card card"
                  href={normalizeHref(n.href)}
                  key={n.id}
                  style={{ display: 'block' }}
                >
                  <div className="notice-card-head">
                    <span className="tag">{n.kind === 'like' ? '赞' : n.kind === 'comment' ? '评论' : n.kind === 'friend' ? '好友' : '消息'}</span>
                    {!n.read_at && <span className="notice-dot" aria-label="未读" />}
                    <span className="muted small" style={{ marginLeft: 'auto' }}>{relTime(n.created_at)}</span>
                  </div>
                  <p className="notice-body" style={{ margin: 0 }}>{n.body}</p>
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      <section className="section-head">
        <h2 className="section-title">关于{SITE.shortName}</h2>
      </section>
      <div className="culture-grid">
        <dl className="culture-card is-motto"><dt>校训</dt><dd>{SITE.culture.motto}</dd></dl>
        <dl className="culture-card"><dt>校风</dt><dd style={{ fontSize: 13 }}>{SITE.culture.ethos}</dd></dl>
        <dl className="culture-card"><dt>教风</dt><dd style={{ fontSize: 13 }}>{SITE.culture.teaching}</dd></dl>
        <dl className="culture-card"><dt>学风</dt><dd style={{ fontSize: 13 }}>{SITE.culture.learning}</dd></dl>
      </div>

      <div className="school-card" style={{ marginTop: 14 }}>
        <img className="school-card-photo" src="/img/campus-hall.jpg" alt="报告厅" />
        <div className="school-card-body">
          <h3 className="school-card-title">学校简介</h3>
          <p className="school-card-intro">{SITE.intro}</p>
          <dl className="school-facts">
            <div className="school-fact"><dt>举办方</dt><dd>{SITE.sponsor}</dd></div>
            <div className="school-fact"><dt>校区</dt><dd>{SITE.address}<br />{SITE.campus2}</dd></div>
          </dl>
        </div>
      </div>
      <div style={{ height: 16 }} />
    </div>
  );
}
