import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { optionDetail } from '@/lib/data';
import OptionDetail from '../../../components/OptionDetail';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }) {
  const sp = (await searchParams) || {};
  const id = Number(sp.id || 0);
  if (!id) return { title: '榜单候选' };
  const o = optionDetail(id, null);
  return { title: o ? `${o.name} · ${o.board.title}` : '榜单候选' };
}

export default async function BoardOptionPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const id = Number(sp.id || 0);
  const opt = id ? optionDetail(id, currentUser()) : null;

  if (!opt) {
    return (
      <div className="shell">
        <div className="page-head lm-detail-head">
          <Link href="/boards" className="lm-back">‹ 榜单</Link>
        </div>
        <div className="empty" style={{ padding: '36px 16px' }}>
          <img src="/logos/emblem-256.png" alt="" className="empty-seal" />
          <p className="muted">这个候选不在了，可能被删掉了。</p>
          <Link href="/boards" className="btn btn-sm btn-primary" style={{ marginTop: 10 }}>去榜单看看</Link>
        </div>
      </div>
    );
  }

  return <OptionDetail option={opt} />;
}
