import { currentUser, publicUser } from '@/lib/auth';
import ComposeClient from '../../components/ComposeClient';
import { formatDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: '发新帖' };

export default async function ComposePage() {
  const u = currentUser();
  const me = publicUser(u);
  const muted = me.mutedUntil > Date.now();
  return (
    <>
      {muted && (
        <div className="shell" style={{ paddingBottom: 0 }}>
          <div className="notice notice-warn" style={{ marginTop: 14 }}>
            你已被{me.mutedUntil >= 4102444800000 ? '永久禁言' : <>禁言至 <b>{formatDateTime(me.mutedUntil)}</b></>}，暂时不能发帖。
          </div>
        </div>
      )}
      <ComposeClient me={me} muted={muted} />
    </>
  );
}
