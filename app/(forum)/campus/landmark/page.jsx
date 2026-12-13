import Link from 'next/link';
import { db } from '@/lib/db';
import { currentUser, getSetting } from '@/lib/auth';
import LandmarkDetail from '../../../components/LandmarkDetail';

export const dynamic = 'force-dynamic';

function parseImages(raw) {
  try {
    const arr = JSON.parse(raw || '[]');
    return Array.isArray(arr) ? arr.filter((s) => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

export async function generateMetadata({ searchParams }) {
  const sp = (await searchParams) || {};
  const id = Number(sp.id || 0);
  if (!id) return { title: '校园地标' };
  const row = db().prepare('SELECT name FROM landmarks WHERE id = ?').get(id);
  return { title: row ? `${row.name} · 校园地图` : '校园地标' };
}

export default async function LandmarkPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const id = Number(sp.id || 0);
  const row = id ? db().prepare('SELECT * FROM landmarks WHERE id = ?').get(id) : null;
  const editable = !!currentUser();

  if (!row) {
    return (
      <div className="shell">
        <div className="page-head lm-detail-head">
          <Link href="/campus" className="lm-back">‹ 校园地图</Link>
        </div>
        <div className="empty" style={{ padding: '36px 16px' }}>
          <img src="/logos/emblem-256.png" alt="" className="empty-seal" />
          <p className="muted">这个地标不在了，可能被同学删掉了。</p>
          <Link href="/campus" className="btn btn-sm btn-primary" style={{ marginTop: 10 }}>回校园地图</Link>
        </div>
      </div>
    );
  }

  const landmark = {
    id: row.id,
    name: row.name,
    intro: row.intro || '',
    icon: row.icon || 'building',
    x: row.x,
    y: row.y,
    ord: row.ord || 0,
    image: row.image || '',
    images: parseImages(row.images),
    updatedAt: row.updated_at || 0,
  };

  return (
    <LandmarkDetail
      landmark={landmark}
      mapImage={getSetting('map_image', '/img/campus-aerial.jpg')}
      editable={editable}
    />
  );
}
