'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ICON_MAP } from './icons';

export default function CampusMap({
  landmarks,
  mapImage = '/img/campus-aerial.jpg',
  editable = false,
  picking = false,
  onPick,
  onEdit,
}) {
  const [active, setActive] = useState(landmarks[0]?.id ?? null);
  const current = landmarks.find((l) => l.id === active) || landmarks[0];
  const Icon = ICON_MAP[current?.icon] || ICON_MAP.building;

  function handleClick(e) {
    if (!picking || !onPick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    onPick({
      x: Math.min(96, Math.max(4, Math.round(x * 10) / 10)),
      y: Math.min(96, Math.max(4, Math.round(y * 10) / 10)),
    });
  }

  return (
    <>
      <div
        className={`cmap${picking ? ' is-picking' : ''}`}
        onClick={handleClick}
        role={picking ? 'button' : undefined}
        tabIndex={picking ? 0 : undefined}
        aria-label={picking ? '点击地图选择地标位置' : undefined}
      >
        <img className="cmap-photo" src={mapImage} alt="校园地图底图" />
        <div className="cmap-overlay" aria-hidden="true" />
        {landmarks.map((l) => {
          const PinIcon = ICON_MAP[l.icon] || ICON_MAP.building;
          const activePin = l.id === current?.id;
          return (
            <button
              key={l.id}
              type="button"
              className={`cmap-pin${activePin ? ' active' : ''}`}
              style={{ left: `${l.x}%`, top: `${l.y}%` }}
              onClick={(e) => {
                e.stopPropagation();
                setActive(l.id);
              }}
              aria-label={l.name}
              aria-pressed={activePin}
              title={l.name}
            >
              <span className="cmap-pin-dot"><PinIcon width={16} height={16} /></span>
              {activePin && <span className="cmap-pin-label">{l.name}</span>}
            </button>
          );
        })}
      </div>

      {current && (
        <div className="cmap-detail" key={current.id}>
          <div className="cmap-detail-head">
            <span className="cmap-detail-icon"><Icon width={20} height={20} /></span>
            <div className="cmap-detail-title">
              <h3 className="cmap-detail-name">{current.name}</h3>
              <span className="small muted">{landmarks.findIndex((l) => l.id === current.id) + 1} / {landmarks.length}</span>
            </div>
            {editable && (
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => onEdit?.(current)}>
                编辑
              </button>
            )}
          </div>
          {current.intro && <p className="cmap-detail-intro">{current.intro}</p>}
          <Link className="cmap-detail-more" href={`/campus/landmark?id=${current.id}`}>
            查看详情与图片 ›
          </Link>
        </div>
      )}

      <div className="bd-list" style={{ marginTop: 14 }}>
        {landmarks.map((l) => {
          const RowIcon = ICON_MAP[l.icon] || ICON_MAP.building;
          const on = l.id === current?.id;
          return (
            <Link
              key={l.id}
              href={`/campus/landmark?id=${l.id}`}
              className="bd-board card"
              style={{ border: on ? '1px solid var(--brand-300)' : undefined }}
            >
              {l.image ? (
                <span className="bd-board-thumb" style={{ backgroundImage: `url(${l.image})` }} aria-hidden="true" />
              ) : (
                <span className="bd-board-icon" aria-hidden="true"><RowIcon width={20} height={20} /></span>
              )}
              <span className="bd-board-main">
                <span className="bd-board-title">{l.name}</span>
                <span className="bd-board-intro">{l.intro || '还没有简介，点进去补一段'}</span>
              </span>
              <span className="bd-board-arrow" aria-hidden="true">›</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
