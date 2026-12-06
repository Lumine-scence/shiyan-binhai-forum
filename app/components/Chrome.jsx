'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import ThemeToggle from './ThemeToggle';
import Avatar from './Avatar';
import { SITE } from '@/lib/site';
import { IconHome, IconBell, IconGrid, IconChat, IconPlus, IconMenu, IconX, IconPodium, IconPoll, IconMap, IconShield, IconUsers, IconStar, IconSearch, IconBook } from './icons';

const NAV = [
  { href: '/', label: '主页', Icon: IconHome, match: ['/', '/t'] },
  { href: '/announcements', label: '动态', Icon: IconBell, match: ['/announcements', '/activities', '/n'] },
  { href: '/features', label: '功能', Icon: IconGrid, match: ['/features', '/campus', '/polls', '/boards'] },
  { href: '/messages', label: '私信', Icon: IconChat, match: ['/messages'] },
];

export function TopBar({ user, badges = {} }) {
  const pathname = usePathname() || '/';
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setScrolled(window.scrollY > 8));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  const isMe = pathname === '/me' || pathname.startsWith('/me/');
  const pending = (badges?.['/messages']?.count || 0);

  return (
    <header className={`topbar m3-topbar${scrolled ? ' is-scrolled' : ''}`}>
      <div className="topbar-inner m3-topbar-inner">
        <Link href="/" className="brand m3-brand" aria-label={`${SITE.name}首页`}>
          <span className="brand-mark m3-brand-mark">
            <img src="/logos/emblem-128.png" alt={`${SITE.shortName}校徽`} className="logo-light" />
            <img src="/logos/emblem-dark-128.png" alt="" aria-hidden="true" className="logo-dark" />
          </span>
          <span className="brand-text">
            <span className="brand-name">{SITE.name}</span>
            <span className="brand-sub">{SITE.shortName} · {SITE.since}</span>
          </span>
        </Link>
        <div className="topbar-actions m3-topbar-actions">
          <ThemeToggle compact />
          {user && (
            <Link
              href="/me"
              className={`m3-avatar-btn${isMe ? ' is-active' : ''}`}
              aria-label={pending > 0 ? `个人中心，${pending} 条未读` : '个人中心'}
              aria-current={isMe ? 'page' : undefined}
              title={`${user.nickname} · 个人中心`}
            >
              <Avatar name={user.nickname} number={user.number} seed={user.avatarSeed} size={34} admin={user.role === 'admin'} src={user.avatarPath} />
              {pending > 0 && <span className="m3-badge m3-badge-gold" aria-hidden="true">{pending > 99 ? '99+' : pending}</span>}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function BottomNav({ badges = {} }) {
  const pathname = usePathname() || '/';
  const [popped, setPopped] = useState(null);
  const timer = useRef(null);
  const seq = useRef(0);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return (
    <nav className="m3-nav" aria-label="主导航">
      <div className="m3-nav-inner">
        {NAV.map(({ href, label, Icon, match }) => {
          const active = match.some((m) => (m === '/' ? pathname === '/' : pathname === m || pathname.startsWith(`${m}/`)));
          const isPopped = popped?.href === href;
          const count = badges?.[href]?.count ?? 0;
          return (
            <Link
              key={href}
              href={href}
              className={`m3-nav-item${active ? ' is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              aria-label={count > 0 ? `${label}，${count} 条未读` : label}
              onClick={() => {
                seq.current += 1;
                setPopped({ href, n: seq.current });
                if (timer.current) clearTimeout(timer.current);
                timer.current = window.setTimeout(() => setPopped(null), 480);
              }}
            >
              <span className="m3-nav-indicator">
                <span className={`m3-nav-ico${isPopped ? ' is-pop' : ''}`} key={isPopped ? seq.current : 'idle'}>
                  <Icon width={22} height={22} />
                </span>
                {count > 0 && (
                  <span className={`m3-badge${badges?.[href]?.tone === 'gold' ? ' m3-badge-gold' : ''}`}>
                    {count > 99 ? '99+' : count}
                  </span>
                )}
              </span>
              <span className="m3-nav-label">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function FloatingComposeFab() {
  const pathname = usePathname() || '/';
  const [compact, setCompact] = useState(false);
  const last = useRef(0);
  const hidden = pathname === '/compose' || pathname.startsWith('/compose/') || pathname.startsWith('/messages/')
    || pathname === '/t' || pathname === '/me' || pathname === '/login';

  useEffect(() => {
    if (hidden) return;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const y = window.scrollY;
        const delta = y - last.current;
        if (y < 48) setCompact(false);
        else if (delta > 8) setCompact(true);
        else if (delta < -10) setCompact(false);
        last.current = y;
      });
    };
    last.current = window.scrollY;
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [hidden]);

  if (hidden) return null;
  return (
    <Link href="/compose" className={`m3-fab${compact ? ' is-compact' : ''}`} aria-label="发新帖">
      <span className="m3-fab-icon" aria-hidden="true"><IconPlus width={22} height={22} /></span>
      <span className="m3-fab-label">发新帖</span>
    </Link>
  );
}

export function TopProgressBar() {
  const pathname = usePathname();
  const [state, setState] = useState('idle');
  const timer = useRef(null);

  const clear = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };

  useEffect(() => {
    setState((s) => (s === 'idle' ? 'idle' : 'done'));
    clear();
    timer.current = window.setTimeout(() => setState('idle'), 260);
    return clear;
  }, [pathname]);

  useEffect(() => {
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target?.closest?.('a[href]');
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      let url;
      try { url = new URL(a.href, window.location.href); } catch { return; }
      if (url.origin === window.location.origin && (url.pathname !== window.location.pathname || url.search !== window.location.search)) {
        setState('loading');
        clear();
        timer.current = window.setTimeout(() => setState('idle'), 8000);
      }
    };
    document.addEventListener('click', onClick, true);
    return () => { document.removeEventListener('click', onClick, true); clear(); };
  }, []);

  if (state === 'idle') return null;
  return (
    <div className={`m3-progress is-${state}`} role="progressbar" aria-label="页面加载中">
      <div className="m3-progress-bar" />
    </div>
  );
}
