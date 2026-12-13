import { redirect } from 'next/navigation';
import { currentUser, publicUser } from '@/lib/auth';
import { seed } from '@/lib/seed';
import FeedbackClient from '../../components/FeedbackClient';

export const dynamic = 'force-dynamic';
export const metadata = { title: '意见反馈' };

export default async function FeedbackPage() {
  seed();
  const u = currentUser();
  if (!u) redirect('/login?next=%2Ffeedback');
  const me = publicUser(u);

  return (
    <div className="shell">
      <div className="page-head">
        <div className="page-head-row">
          <div className="page-head-main">
            <span className="page-kicker">FEEDBACK</span>
            <h1 className="page-title">意见反馈</h1>
          </div>
        </div>
        <p className="muted small" style={{ margin: '6px 0 0' }}>
          对本站有什么想法、遇到什么问题，都可以写在这里。管理员会逐条看。
        </p>
      </div>

      <FeedbackClient me={me} />
    </div>
  );
}
