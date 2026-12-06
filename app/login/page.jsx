import { redirect } from 'next/navigation';
import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { seed } from '@/lib/seed';
import { db } from '@/lib/db';
import { SITE } from '@/lib/site';
import AuthClient from '../components/AuthClient';
import ThemeToggle from '../components/ThemeToggle';
import { IconChat, IconPodium, IconPoll, IconMap } from '../components/icons';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: '登录',
  description: SITE.description,
};

const FEATURES = [
  { Icon: IconChat, title: '校园广场', desc: '发帖讨论、热榜排行与 @同学 互动' },
  { Icon: IconPodium, title: '领奖台榜单', desc: '人人可提名，每天 5 票投出校园前三' },
  { Icon: IconPoll, title: '校园投票', desc: '发起单选或多选，截止自动揭晓结果' },
  { Icon: IconMap, title: '地图与私信', desc: '14 处校园建筑导览，双向好友才可私聊' },
];

// 只接受站内相对路径，避免 ?next=//evil.com 这类跳转被利用
function safeNext(v) {
  if (typeof v !== 'string') return '';
  if (!v.startsWith('/') || v.startsWith('//') || v.includes('\\')) return '';
  return v;
}

export default async function LoginPage({ searchParams }) {
  seed();
  const u = currentUser();
  const sp = (await searchParams) || {};
  const next = safeNext(sp.next);
  if (u) redirect(next || '/');
  const changed = sp.changed === '1';

  // 真实站内数据（新站为 0，不再使用示例数字）
  const d = db();
  const stats = {
    members: d.prepare('SELECT COUNT(*) AS c FROM users WHERE deactivated = 0').get()?.c || 0,
    posts: d.prepare('SELECT COUNT(*) AS c FROM posts WHERE hidden = 0').get()?.c || 0,
    boards:
      (d.prepare('SELECT COUNT(*) AS c FROM boards').get()?.c || 0) +
      (d.prepare('SELECT COUNT(*) AS c FROM polls').get()?.c || 0),
  };

  return (
    <div className="welcome">
      <header className="welcome-bar">
        <div className="welcome-brand">
          <img src="/logos/emblem-128.png" alt={`${SITE.shortName}校徽`} className="welcome-emblem logo-light" />
          <img src="/logos/emblem-dark-128.png" alt="" aria-hidden="true" className="welcome-emblem logo-dark" />
          <div className="welcome-brand-text">
            <strong>{SITE.name}</strong>
            <span>{SITE.shortName} · 校内</span>
          </div>
        </div>
        <div className="welcome-bar-right">
          <span className="welcome-motto-chip">{SITE.motto}</span>
          <ThemeToggle compact />
        </div>
      </header>

      <main className="welcome-stage">
        <section className="welcome-showcase" aria-label="论坛特色">
          <div className="welcome-banner">
            <div className="welcome-pill">
              <i className="welcome-pill-dot" aria-hidden="true" />
              <span>{SITE.pill}</span>
            </div>
            <h1 className="welcome-headline">
              {SITE.tagline.split('，')[0]}，<br />
              {SITE.tagline.split('，')[1] || '此处发声。'}
            </h1>
            <p className="welcome-lead">{SITE.lead}</p>
            <dl className="welcome-stats">
              <div className="welcome-stat">
                <dt>已入驻同学</dt>
                <dd>{stats.members}</dd>
              </div>
              <div className="welcome-stat">
                <dt>校园帖子</dt>
                <dd>{stats.posts}</dd>
              </div>
              <div className="welcome-stat">
                <dt>投票与榜单</dt>
                <dd>{stats.boards}</dd>
              </div>
            </dl>
          </div>

          <div className="welcome-features-wrap">
            <div className="welcome-features-head">在{SITE.shortName}，你可以</div>
            <ul className="welcome-features">
              {FEATURES.map(({ Icon, title, desc }) => (
                <li className="welcome-feature" key={title}>
                  <span className="welcome-feature-icon" aria-hidden="true">
                    <Icon width={22} height={22} />
                  </span>
                  <div className="welcome-feature-body">
                    <b>{title}</b>
                    <span>{desc}</span>
                  </div>
                </li>
              ))}
            </ul>
            <div className="welcome-showcase-foot">
              <span>免学号注册 · 自动发放专属 # 编号</span>
              <span>SINCE {SITE.since} · {SITE.city}</span>
            </div>
          </div>
        </section>

        <section className="welcome-panel" aria-label="账号登录与注册">
          <div className="welcome-panel-head">
            <h2>进入{SITE.name}</h2>
            <p>已有编号直接登录；新同学免学号注册，系统自动分配专属编号。</p>
          </div>
          <AuthClient next={next} changed={changed} />
        </section>
      </main>

      <footer className="welcome-footer">
        <span>{SITE.shortName} · {SITE.name}</span>
        <span aria-hidden="true">·</span>
        <span>{SITE.mottoFull}</span>
      </footer>
    </div>
  );
}
