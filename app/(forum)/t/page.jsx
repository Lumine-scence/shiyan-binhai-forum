import Link from 'next/link';
import { notFound } from 'next/navigation';
import { currentUser, isAdmin, publicUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { postRow, postLikers, commentRows } from '@/lib/data';
import { SITE } from '@/lib/site';
import ThreadClient from '../../components/ThreadClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }) {
  const sp = (await searchParams) || {};
  const row = db().prepare('SELECT title, body FROM posts WHERE id = ?').get(Number(sp.id));
  return {
    title: row?.title || (row?.body ? row.body.slice(0, 20) : '帖子'),
    description: row?.body?.slice(0, 80) || SITE.description,
  };
}

export default async function ThreadPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const id = Number(sp.id);
  if (!id) notFound();

  const u = currentUser();
  const d = db();
  // 管理员可以查看被隐藏的帖子，方便复核与恢复
  const row = d.prepare(`
    SELECT p.*, u.nickname, u.number, u.avatar_seed, u.avatar_path, u.role
    FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?${isAdmin(u) ? '' : ' AND p.hidden = 0'}
  `).get(id);
  if (!row) notFound();
  const post = postRow(row, u);
  const likers = postLikers(id);

  const comments = commentRows(id, u);

  return (
    <div className="shell">
      <div className="page-head">
        <div className="page-head-row">
          <div className="page-head-main">
            <Link href="/" className="bd-back" style={{ marginBottom: 6, display: 'inline-block' }}>‹ 返回广场</Link>
            <h1 className="page-title">{post.title || '帖子'}</h1>
          </div>
        </div>
      </div>

      <ThreadClient
        post={post}
        comments={comments}
        likers={likers}
        me={publicUser(u)}
        autoEdit={sp.edit === '1'}
      />
    </div>
  );
}
