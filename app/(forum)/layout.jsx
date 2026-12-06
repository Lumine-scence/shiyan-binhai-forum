import { redirect } from 'next/navigation';
import Link from 'next/link';
import { currentUser, publicUser } from '@/lib/auth';
import { unreadCounts } from '@/lib/data';
import { seed } from '@/lib/seed';
import { FeedbackProvider } from '../components/Feedback';
import { TopBar, BottomNav, FloatingComposeFab, TopProgressBar } from '../components/Chrome';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default function ForumLayout({ children }) {
  seed();
  const u = currentUser();
  if (!u) redirect('/login?next=%2F');
  const user = publicUser(u);
  const badges = unreadCounts(u);

  return (
    <FeedbackProvider>
      <div className="app">
        <TopProgressBar />
        <TopBar user={user} badges={badges} />
        <main className="page">{children}</main>
        <FloatingComposeFab />
        <BottomNav badges={badges} />
      </div>
    </FeedbackProvider>
  );
}
