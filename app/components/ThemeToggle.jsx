'use client';

import { useEffect, useState, useCallback } from 'react';
import { IconSun, IconMoon } from './icons';

const KEY = 'sybh-theme';

export default function ThemeToggle({ compact = false }) {
  const [theme, setTheme] = useState('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme || 'light');
    setMounted(true);
  }, []);

  const toggle = useCallback((e) => {
    if (document.documentElement.dataset.switching === '1') return;
    const next = theme === 'dark' ? 'light' : 'dark';
    const rect = e.currentTarget.getBoundingClientRect();
    const origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };

    document.documentElement.dataset.switching = '1';
    window.setTimeout(() => { delete document.documentElement.dataset.switching; }, 700);
    setTheme(next);

    const apply = () => {
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;
      try { localStorage.setItem(KEY, next); } catch {}
    };

    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.documentElement.classList.add('theme-fade');
      apply();
      window.setTimeout(() => document.documentElement.classList.remove('theme-fade'), 460);
      return;
    }
    const radius = Math.hypot(
      Math.max(origin.x, window.innerWidth - origin.x),
      Math.max(origin.y, window.innerHeight - origin.y)
    );
    document.startViewTransition(apply).ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [`circle(0px at ${origin.x}px ${origin.y}px)`, `circle(${radius}px at ${origin.x}px ${origin.y}px)`],
          filter: ['brightness(1.07)', 'brightness(1)'],
        },
        { duration: 620, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  }, [theme]);

  return (
    <button
      type="button"
      onClick={toggle}
      className={`theme-toggle${compact ? ' icon-btn' : ' btn btn-ghost btn-sm'}`}
      aria-label={theme === 'dark' ? '切换到白天模式' : '切换到夜间模式'}
      title={theme === 'dark' ? '白天模式' : '夜间模式'}
      style={compact ? undefined : { height: 38, paddingInline: 12 }}
    >
      <span className="theme-icon">
        {mounted && theme === 'dark' ? <IconSun width={18} height={18} /> : <IconMoon width={18} height={18} />}
      </span>
      {!compact && <span>{theme === 'dark' ? '白天' : '夜间'}</span>}
    </button>
  );
}
