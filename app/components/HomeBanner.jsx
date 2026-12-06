'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const SLIDES = [
  {
    id: 'campus-gate',
    tag: '校园名片',
    title: '欣荣道 80 号\n红砖与蓝天的正午',
    desc: '——门牌石前，毕业照的固定机位',
    cta: { label: '看看校园', href: '/campus' },
    image: '/img/campus-gate.jpg',
    wide: true,
  },
  {
    id: 'boards',
    tag: '校园榜单',
    title: '年度最佳教师\n等你来投票',
    desc: '——为最想再上一节课的老师投一票',
    cta: { label: '去投票', href: '/boards' },
    gradient: 'linear-gradient(120deg, #04331a 0%, #00602c 45%, #00843d 100%)',
  },
];

export default function HomeBanner() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [hover, setHover] = useState(false);
  const touch = useRef(null);
  const viewport = useRef(null);
  const moved = useRef(false);
  const n = SLIDES.length;

  const go = (i) => setIndex(((i % n) + n) % n);

  function endDrag() {
    const t = touch.current;
    touch.current = null;
    setDragging(false);
    if (Math.abs(drag) > 8) {
      moved.current = true;
      window.setTimeout(() => { moved.current = false; }, 320);
    }
    if (!t || t.lock !== 'x') { setDrag(0); return; }
    const width = viewport.current?.clientWidth ?? 320;
    if (Math.abs(drag) > Math.min(64, width * 0.18)) {
      go(index + (drag < 0 ? 1 : -1));
    }
    setDrag(0);
  }

  useEffect(() => {
    if (n < 2 || hover || dragging) return;
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % n), 5000);
    return () => window.clearTimeout(t);
  }, [index, n, hover, dragging]);

  const translate = `calc(${-(100 * index)}% + ${drag}px)`;

  return (
    <section
      className={`hb${dragging ? ' hb-dragging' : ''}`}
      aria-roledescription="轮播"
      aria-label="校园运营位"
      onMouseEnter={() => { if (window.matchMedia('(hover: hover)').matches) setHover(true); }}
      onMouseLeave={() => setHover(false)}
    >
      <div
        className="hb-viewport"
        ref={viewport}
        onTouchStart={(e) => {
          if (n < 2) return;
          const t = e.touches[0];
          touch.current = { x: t.clientX, y: t.clientY, lock: null };
        }}
        onTouchMove={(e) => {
          const t = touch.current;
          if (!t) return;
          const dx = e.touches[0].clientX - t.x;
          const dy = e.touches[0].clientY - t.y;
          if (!t.lock) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            t.lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
            if (t.lock === 'x') setDragging(true);
          }
          if (t.lock === 'x') {
            setDrag((index === 0 && dx > 0) || (index === n - 1 && dx < 0) ? dx * 0.35 : dx);
          }
        }}
        onTouchEnd={endDrag}
        onTouchCancel={endDrag}
      >
        <div className="hb-track" style={{ transform: `translate3d(${translate}, 0, 0)` }}>
          {SLIDES.map((s, i) => {
            const active = i === index;
            const style = s.image
              ? undefined
              : { backgroundImage: s.gradient };
            return (
              <div
                key={s.id}
                className={`hb-slide${s.wide ? ' hb-wide' : ''}${s.image ? ' has-photo' : ''}`}
                aria-hidden={!active}
                role="link"
                tabIndex={active ? 0 : -1}
                aria-label={`${s.title.split('\n').join('，')}，${s.cta.label}`}
                onClick={() => { if (active && !moved.current) router.push(s.cta.href); }}
                onKeyDown={(e) => {
                  if (active && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    router.push(s.cta.href);
                  }
                }}
                style={{
                  cursor: 'pointer',
                  ...style,
                  ...(s.image ? { backgroundImage: `url(${s.image})` } : {}),
                }}
              >
                <span className="hb-arc" aria-hidden="true" />
                <div className="hb-body">
                  <div className="hb-top">
                    <span className="hb-tag">{s.tag}</span>
                  </div>
                  <h2 className="hb-title">{s.title}</h2>
                  {s.desc && <p className="hb-desc">{s.desc}</p>}
                </div>
                <Link
                  className="hb-cta"
                  href={s.cta.href}
                  tabIndex={active ? 0 : -1}
                  onClick={(e) => { e.stopPropagation(); if (moved.current) e.preventDefault(); }}
                >
                  <span className="hb-play" aria-hidden="true">▶</span>
                  {s.cta.label}
                </Link>
              </div>
            );
          })}
        </div>
      </div>
      {n > 1 && (
        <div className="hb-dots">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={`hb-dot${i === index ? ' on' : ''}`}
              aria-label={`切换到第 ${i + 1} 条：${s.tag}`}
              aria-current={i === index}
              onClick={() => go(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
