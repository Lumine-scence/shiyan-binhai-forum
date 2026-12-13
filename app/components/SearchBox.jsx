'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { IconSearch, IconX } from './icons';

export default function SearchBox({ initial = '' }) {
  const router = useRouter();
  const params = useSearchParams();
  const [value, setValue] = useState(initial);
  const [collapsed, setCollapsed] = useState(false);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const threshold = useRef(60);

  useEffect(() => { setValue(initial); }, [initial]);

  useEffect(() => {
    const measure = () => {
      const el = wrapRef.current;
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - (document.querySelector('.topbar')?.offsetHeight ?? 58) - 8;
        threshold.current = Math.max(60, Math.round(top));
      }
    };
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const y = window.scrollY;
        setCollapsed((c) => (c ? y > threshold.current - 56 : y > threshold.current));
      });
    };
    const onResize = () => { measure(); onScroll(); };
    measure();
    onScroll();
    const t = window.setTimeout(() => { measure(); onScroll(); }, 700);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  function submit(e) {
    e.preventDefault();
    const q = value.trim();
    // 隐藏彩蛋：输入 welovesybh 进入星空视图，不写入地址栏参数
    if (q.toLowerCase() === 'welovesybh') {
      setValue('');
      router.push('/sky');
      return;
    }
    router.push(q ? `/?q=${encodeURIComponent(q)}` : '/');
  }

  return (
    <>
      <div className={`searchzone${collapsed ? ' is-collapsed' : ''}`} ref={wrapRef}>
        <form className={`searchbar home-search${collapsed ? ' is-collapsed' : ''}`} role="search" onSubmit={submit}>
          <IconSearch />
          <input
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="搜索帖子关键词，或同学昵称…"
            aria-label="搜索帖子"
            enterKeyHint="search"
            tabIndex={collapsed ? -1 : 0}
          />
          {value && (
            <button type="button" className="clear" aria-label="清空搜索" onClick={() => { setValue(''); router.push('/'); }}>
              <IconX width={14} height={14} />
            </button>
          )}
        </form>
      </div>
      <button
        type="button"
        className={`search-mini${collapsed ? ' show' : ''}`}
        aria-label="展开搜索"
        aria-hidden={!collapsed}
        tabIndex={collapsed ? 0 : -1}
        onClick={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setCollapsed(false);
          window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 180);
        }}
      >
        <IconSearch />
      </button>
    </>
  );
}
