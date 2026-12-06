'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { IconSend } from './icons';
import { useToast } from './Feedback';

export default function CommentBox({ postId, loggedIn }) {
  const router = useRouter();
  const toast = useToast();
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);

  if (!loggedIn) {
    return (
      <div className="notice" style={{ marginTop: 16 }}>
        登录后就可以参与评论了。
      </div>
    );
  }

  async function submit(e) {
    e.preventDefault();
    const text = body.trim();
    if (!text || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: text }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { toast(data?.error || '评论失败'); return; }
      setBody('');
      toast('已发布评论');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="comment-compose" onSubmit={submit}>
      <textarea
        className="textarea"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="写下你的评论…"
        maxLength={500}
        rows={3}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
        <span className="small muted">{body.length}/500</span>
        <button type="submit" className="btn btn-sm btn-primary" style={{ marginLeft: 'auto' }} disabled={busy || !body.trim()}>
          <IconSend width={14} height={14} /> {busy ? '发送中…' : '发表评论'}
        </button>
      </div>
    </form>
  );
}
