'use client';

import { useState } from 'react';
import { ICON_MAP } from './icons';

export default function CampusMap({ landmarks }) {
  const [active, setActive] = useState(landmarks[0]?.id ?? null);
  const current = landmarks.find((l) => l.id === active) || landmarks[0];
  const Icon = ICON_MAP[current?.icon] || ICON_MAP.building;

  return (
    <>
      <div className="cmap">
        <img className="cmap-photo" src="/img/campus-aerial.jpg" alt="校园航拍" />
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
              onClick={() => setActive(l.id)}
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
            <div>
              <h3 className="cmap-detail-name">{current.name}</h3>
              <span className="small muted">{landmarks.findIndex((l) => l.id === current.id) + 1} / {landmarks.length}</span>
            </div>
          </div>
          <p className="cmap-detail-intro">{current.intro}</p>
        </div>
      )}

      <div className="bd-list" style={{ marginTop: 14 }}>
        {landmarks.map((l) => {
          const RowIcon = ICON_MAP[l.icon] || ICON_MAP.building;
          const on = l.id === current?.id;
          return (
            <button
              key={l.id}
              type="button"
              className="bd-board card"
              style={{ textAlign: 'left', cursor: 'pointer', width: '100%', border: on ? '1px solid var(--brand-300)' : undefined }}
              onClick={() => setActive(l.id)}
            >
              <span className="bd-board-icon" aria-hidden="true"><RowIcon width={20} height={20} /></span>
              <span className="bd-board-main">
                <span className="bd-board-title">{l.name}</span>
                <span className="bd-board-intro">{l.intro}</span>
              </span>
              <span className="bd-board-arrow" aria-hidden="true">{on ? '·' : '›'}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
