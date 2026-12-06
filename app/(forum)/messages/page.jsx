import { Suspense } from 'react';
import { currentUser, publicUser } from '@/lib/auth';
import MessagesClient from '../../components/MessagesClient';

export const dynamic = 'force-dynamic';
export const metadata = { title: '私信' };

export default async function MessagesPage() {
  const u = currentUser();
  const me = publicUser(u);
  return (
    <Suspense fallback={<div className="shell"><p className="muted small" style={{ padding: 24 }}>加载中…</p></div>}>
      <MessagesClient me={me} />
    </Suspense>
  );
}
