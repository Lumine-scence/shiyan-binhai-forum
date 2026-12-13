'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import LandmarkEditor from './LandmarkEditor';
import { ICON_MAP } from './icons';

export default function LandmarkDetail({ landmark, mapImage, editable }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(landmark);
  const Icon = ICON_MAP[data.icon] || ICON_MAP.building;
  const updated = data.updatedAt ? new Date(data.updatedAt).toLocaleString('zh-CN') : '';

  return (
    <div className="shell">
      <div className="page-head lm-detail-head">
        <Link href="/campus" className="lm-back">‹ 校园地图</Link>
      </div>

      {data.image ? (
        <div className="lm-cover">
          <img src={data.image} alt={data.name} />
        </div>
      ) : (
        <div className="lm-cover is-empty">
          <Icon width={44} height={44} />
          <span>还没有封面图，点下面的编辑补一张</span>
        </div>
      )}

      <div className="lm-head">
        <span className="cmap-detail-icon"><Icon width={22} height={22} /></span>
        <div>
          <h1 className="lm-title">{data.name}</h1>
          <p className="small muted" style={{ margin: '2px 0 0' }}>
            校园地图 · 第 {data.x}% / {data.y}% 处{updated ? ` · 最后修改 ${updated}` : ''}
          </p>
        </div>
      </div>

      {editable && (
        <div className="lm-actions">
          <button type="button" className="btn btn-sm btn-primary" onClick={() => setOpen(true)}>编辑这个地标</button>
          <Link href="/campus" className="btn btn-sm btn-ghost">回地图</Link>
        </div>
      )}

      <section className="lm-section">
        <h2 className="lm-section-title">简介</h2>
        {data.intro ? (
          <p className="lm-intro">{data.intro}</p>
        ) : (
          <p className="muted small">还没有人写简介。{editable ? '你可以补一段，帮后来的同学认路。' : '登录后可以补充。'}</p>
        )}
      </section>

      {data.images?.length > 0 && (
        <section className="lm-section">
          <h2 className="lm-section-title">图片 · {data.images.length} 张</h2>
          <div className="lm-gallery">
            {data.images.map((src) => (
              <a key={src} href={src} target="_blank" rel="noreferrer" className="lm-gallery-item">
                <img src={src} alt="" loading="lazy" />
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="lm-section">
        <h2 className="lm-section-title">在地图上的位置</h2>
        <Link href="/campus" className="lm-mini-map" aria-label="回到校园地图">
          <img src={mapImage} alt="校园地图" />
          <span className="lm-mini-dot" style={{ left: `${data.x}%`, top: `${data.y}%` }} />
        </Link>
      </section>

      <div style={{ height: 16 }} />

      <LandmarkEditor
        open={open}
        landmark={data}
        onClose={() => setOpen(false)}
        onSaved={(l) => {
          if (l) setData(l);
          setOpen(false);
          router.refresh();
        }}
        onDeleted={() => {
          setOpen(false);
          router.push('/campus');
        }}
      />
    </div>
  );
}
