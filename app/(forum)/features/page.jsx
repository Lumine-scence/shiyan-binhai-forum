import Link from 'next/link';
import { db } from '@/lib/db';
import { seed } from '@/lib/seed';
import { currentUser } from '@/lib/auth';
import { SITE, FEATURES } from '@/lib/site';
import { ICON_MAP, IconPodium, IconPoll, IconMap, IconChat, IconMegaphone, IconUsers, IconShield, IconStar, IconChevron } from '../../components/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: '功能' };

export default async function FeaturesPage() {
  seed();
  const d = db();
  const u = currentUser();
  const boardCount = d.prepare("SELECT COUNT(*) AS c FROM boards WHERE status='active'").get()?.c || 0;
  const pollCount = d.prepare('SELECT COUNT(*) AS c FROM polls').get()?.c || 0;
  const postCount = d.prepare('SELECT COUNT(*) AS c FROM posts WHERE hidden = 0').get()?.c || 0;
  const userCount = d.prepare('SELECT COUNT(*) AS c FROM users WHERE deactivated = 0').get()?.c || 0;
  const lmCount = d.prepare('SELECT COUNT(*) AS c FROM landmarks').get()?.c || 0;
  const openFeedback = u?.role === 'admin'
    ? d.prepare("SELECT COUNT(*) AS c FROM feedback WHERE status = 'open'").get()?.c || 0
    : 0;

  const entries = [
    { href: '/boards', Icon: IconPodium, title: '榜单', desc: `${boardCount} 个进行中的榜，人人可提名、可投票`, badge: boardCount },
    { href: '/polls', Icon: IconPoll, title: '投票', desc: `${pollCount} 个投票，单选或多选，截止自动揭晓`, badge: pollCount },
    { href: '/campus', Icon: IconMap, title: '校园地图', desc: `${lmCount} 处地标导览，配校园实景图`, badge: lmCount },
    { href: '/feedback', Icon: IconChat, title: '意见反馈', desc: u?.role === 'admin' ? `${openFeedback} 条待处理，点进去逐条看` : '想加什么功能、哪里不好用，直接说', badge: u?.role === 'admin' ? openFeedback : undefined },
    { href: '/messages', Icon: IconChat, title: '私信', desc: '好友之间私聊，安全一点' },
    { href: '/announcements', Icon: IconMegaphone, title: '动态', desc: '公告、活动与我的消息' },
    { href: '/me', Icon: IconUsers, title: '个人中心', desc: '改昵称、换头像、看我的帖子' },
  ];
  if (u?.role === 'admin') {
    entries.push({ href: '/admin', Icon: IconShield, title: '管理后台', desc: '禁言、封号、置顶、隐藏、公告与活动' });
  }

  return (
    <div className="shell">
      <div className="page-head">
        <div className="page-head-row">
          <div className="page-head-main">
            <span className="page-kicker">FEATURES</span>
            <h1 className="page-title">功能</h1>
          </div>
        </div>
        <p className="muted small" style={{ margin: '6px 0 0' }}>
          {SITE.shortName}论坛能做的事。
        </p>
      </div>

      <div className="motto-strip" style={{ marginTop: 14 }}>
        <span>{postCount} 条帖子</span>
        <span style={{ opacity: 0.7 }}>·</span>
        <span>{userCount} 位同学</span>
        <span style={{ marginLeft: 'auto', opacity: 0.9 }}>{SITE.motto}</span>
      </div>

      <div className="feature-grid" style={{ marginTop: 16 }}>
        {entries.map(({ href, Icon, title, desc, badge }) => (
          <Link className="feature-tile" href={href} key={href}>
            <span className="feature-tile-icon"><Icon width={20} height={20} /></span>
            <b>{title}{badge !== undefined && <span className="muted" style={{ fontWeight: 500 }}> · {badge}</span>}</b>
            <span>{desc}</span>
          </Link>
        ))}
      </div>

      <section className="section-head">
        <h2 className="section-title">在{SITE.shortName}，你可以</h2>
      </section>
      <ul className="welcome-features" style={{ padding: 0, margin: 0, listStyle: 'none' }}>
        {FEATURES.map((f) => {
          const Icon = ICON_MAP[f.icon] || IconStar;
          return (
            <li className="welcome-feature card" key={f.title} style={{ marginBottom: 10 }}>
              <span className="welcome-feature-icon" aria-hidden="true"><Icon width={20} height={20} /></span>
              <div className="welcome-feature-body">
                <b>{f.title}</b>
                <span>{f.desc}</span>
              </div>
            </li>
          );
        })}
      </ul>

      <section className="section-head">
        <h2 className="section-title">论坛规则</h2>
      </section>
      <div className="notice-list">
        <article className="notice-card card">
          <h3 className="notice-title">友善发言</h3>
          <p className="notice-body">不人身攻击、不泄露同学隐私。涉及具体个人的评价请私下沟通，公开榜单只写公开信息。</p>
        </article>
        <article className="notice-card card">
          <h3 className="notice-title">一人一号</h3>
          <p className="notice-body">注册免学号，系统按顺序发放编号。请勿批量注册或代人注册，违规账号会被禁言或停用。</p>
        </article>
        <article className="notice-card card">
          <h3 className="notice-title">私信需要双向好友</h3>
          <p className="notice-body">只有互相通过好友申请的同学才能私信，避免陌生打扰。</p>
        </article>
      </div>
      <div style={{ height: 16 }} />
    </div>
  );
}
