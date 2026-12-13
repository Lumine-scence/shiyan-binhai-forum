'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { relTime } from '@/lib/format';
import { IconChevron, IconStar, IconX } from './icons';

const PLANE = { w: 2600, h: 1800 };

// 用帖子 id 派生稳定的坐标，刷新后星星不会乱跑
function starPos(id, n) {
  const seedA = Math.sin((id + 1) * 12.9898 + n * 0.731) * 43758.5453;
  const seedB = Math.sin((id + 3) * 78.233 + n * 1.137) * 12543.1234;
  const fx = seedA - Math.floor(seedA);
  const fy = seedB - Math.floor(seedB);
  return { x: 80 + fx * (PLANE.w - 160), y: 80 + fy * (PLANE.h - 160) };
}

export default function StarField({ posts = [] }) {
  const router = useRouter();
  const wrapRef = useRef(null);
  const [size, setSize] = useState({ w: 360, h: 460 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [moved, setMoved] = useState(false);
  const drag = useRef(null);
  const [activeId, setActiveId] = useState(null);

  const stars = useMemo(
    () => posts.map((p, i) => ({ ...p, ...starPos(p.id, i), size: 1.2 + ((p.id * 7) % 5) * 0.55 })),
    [posts],
  );

  // 视口尺寸
  useEffect(() => {
    const measure = () => {
      const el = wrapRef.current;
      if (!el) return;
      setSize({ w: el.clientWidth, h: el.clientHeight });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // 进入时随机挑一颗星放到正中间
  useEffect(() => {
    if (!stars.length) return;
    const pick = stars[Math.floor(Math.random() * stars.length)];
    setActiveId(pick.id);
    setOffset({ x: size.w / 2 - pick.x, y: size.h / 2 - pick.y });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stars.length, size.w, size.h]);

  // 视口中心在平面坐标里的位置 → 找最近的星
  const centerX = (-offset.x + size.w / 2);
  const centerY = (-offset.y + size.h / 2);
  const nearest = useMemo(() => {
    if (!stars.length) return null;
    let best = stars[0];
    let bestD = Infinity;
    for (const s of stars) {
      const d = (s.x - centerX) ** 2 + (s.y - centerY) ** 2;
      if (d < bestD) { bestD = d; best = s; }
    }
    return { star: best, dist: Math.sqrt(bestD) };
  }, [stars, centerX, centerY]);

  useEffect(() => {
    if (nearest && nearest.dist < 90) setActiveId(nearest.star.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nearest?.star?.id, nearest?.dist < 90]);

  const active = stars.find((s) => s.id === activeId) || stars[0] || null;

  function clampOffset(next) {
    const minX = size.w - PLANE.w;
    const minY = size.h - PLANE.h;
    return {
      x: Math.min(0, Math.max(minX, next.x)),
      y: Math.min(0, Math.max(minY, next.y)),
    };
  }

  function onPointerDown(e) {
    drag.current = { sx: e.clientX, sy: e.clientY, ox: offset.x, oy: offset.y };
    setDragging(true);
    setMoved(false);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function onPointerMove(e) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) setMoved(true);
    setOffset(clampOffset({ x: d.ox + dx, y: d.oy + dy }));
  }

  function onPointerUp() {
    drag.current = null;
    setDragging(false);
  }

  function goCenter() {
    if (!active) return;
    if (moved) return;
    router.push(`/t?id=${active.id}`);
  }

  return (
    <div className="sky-wrap" ref={wrapRef}>
      <div
        className={`sky-plane${dragging ? ' is-dragging' : ''}`}
        style={{
          width: PLANE.w,
          height: PLANE.h,
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {stars.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`sky-star${s.id === active?.id ? ' is-on' : ''}${s.kind === 'poll' ? ' is-poll' : ''}${s.anonymous ? ' is-anon' : ''}`}
            style={{ left: s.x, top: s.y, width: s.size * 3, height: s.size * 3 }}
            aria-label={s.title || s.body.slice(0, 12) || '星星'}
            onClick={(e) => {
              e.stopPropagation();
              if (moved) return;
              setActiveId(s.id);
              setOffset(clampOffset({ x: size.w / 2 - s.x, y: size.h / 2 - s.y }));
            }}
          />
        ))}
      </div>

      <div className="sky-vignette" aria-hidden="true" />
      <div className="sky-cross" aria-hidden="true">
        <span className="sky-cross-ring" />
        <span className="sky-cross-h" />
        <span className="sky-cross-v" />
      </div>

      <div className="sky-topbar">
        <span className="sky-title">星空</span>
        <span className="sky-hint">拖动看看别的星星，正中间那颗就是它</span>
        <Link href="/" className="sky-exit" aria-label="回到广场">
          <IconX width={16} height={16} />
        </Link>
      </div>

      {active && (
        <button type="button" className="sky-card" onClick={goCenter}>
          <span className="sky-card-head">
            <IconStar width={13} height={13} />
            <span>{active.nickname}</span>
            <span className="sky-card-time">{relTime(active.createdAt)}</span>
          </span>
          {active.title && <b className="sky-card-title">{active.title}</b>}
          <span className="sky-card-body">{active.body || '（只有一张图）'}</span>
          <span className="sky-card-more">
            打开这颗星 <IconChevron width={12} height={12} />
          </span>
        </button>
      )}

      <div className="sky-empty">
        {posts.length === 0 && <p className="muted">天上还没有星星，先去广场发一条吧。</p>}
      </div>
    </div>
  );
}
