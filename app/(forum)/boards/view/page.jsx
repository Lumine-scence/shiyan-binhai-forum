import Link from 'next/link';
import { notFound } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { boardDetail } from '@/lib/data';
import { SITE } from '@/lib/site';
import { relTime } from '@/lib/format';
import Avatar from '../../../components/Avatar';
import BoardVotePanel from '../../../components/BoardVotePanel';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }) {
  const sp = (await searchParams) || {};
  const detail = boardDetail(Number(sp.id), null);
  return {
    title: detail ? `${detail.title} · 榜单` : '榜单',
    description: detail?.intro || SITE.description,
  };
}

export default async function BoardPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const id = Number(sp.id);
  if (!id) notFound();

  const u = currentUser();
  const detail = boardDetail(id, u);
  if (!detail) notFound();

  return (
    <div className="shell">
      <div className="page-head">
        <div className="page-head-row">
          <div className="page-head-main">
            <span className="page-kicker">RANKING</span>
            <h1 className="page-title">{detail.title}</h1>
          </div>
          <div className="page-head-side">
            <span className="btn btn-sm" aria-hidden="true">分享榜单</span>
          </div>
        </div>
      </div>

      <div className="bd-meta">
        <span className="avatar avatar-img" style={{ width: 24, height: 24, borderRadius: '50%' }} role="img" aria-label={detail.owner.nickname}>
          <Avatar name={detail.owner.nickname} number={detail.owner.number} seed={detail.owner.avatarSeed} size={24} admin={detail.owner.role === 'admin'} src={detail.owner.avatarPath} />
        </span>
        <span className="bd-meta-name">{detail.owner.nickname}</span>
        <span className="author-num">#{String(detail.owner.number).padStart(4, '0')}</span>
        <span className="bd-meta-dot">·</span>
        <span>{relTime(detail.createdAt)}发起</span>
        <span className="bd-meta-dot">·</span>
        <span>{detail.optionCount} 个候选 · {detail.totalVotes} 票</span>
        <Link href="/boards" className="bd-back">全部榜单 ›</Link>
      </div>

      {detail.intro && (
        <p className="muted small" style={{ margin: '10px 2px 0', lineHeight: 1.7 }}>{detail.intro}</p>
      )}

      {detail.status !== 'active' && (
        <div className="notice" style={{ marginTop: 14 }}>
          这个榜单已被下线，只有管理员可以恢复。
        </div>
      )}

      <BoardVotePanel board={detail} loggedIn={!!u} meId={u?.id || 0} isAdminMe={u?.role === 'admin'} />
      <div style={{ height: 16 }} />
    </div>
  );
}
