'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * 进入「动态」页即把未读通知标记为已读，并刷新一次顶栏角标。
 * 本次渲染仍会显示未读小圆点，刷新后消失。
 */
export default function MarkNotificationsRead({ hasUnread }) {
  const router = useRouter();
  useEffect(() => {
    if (!hasUnread) return;
    let alive = true;
    fetch('/api/notifications', { method: 'POST' })
      .then((r) => { if (r.ok && alive) router.refresh(); })
      .catch(() => {});
    return () => { alive = false; };
  }, [hasUnread, router]);
  return null;
}
