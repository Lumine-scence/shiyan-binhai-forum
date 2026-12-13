'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Avatar from './Avatar';
import ImageAttacher from './ImageAttacher';
import { useToast } from './Feedback';
import { IconLock } from './icons';
import { GRADES } from '@/lib/grades';

export default function ComposeClient({ me, muted = false }) {
  const router = useRouter();
  const toast = useToast();
  const [body, setBody] = useState('');
  const [title, setTitle] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [grade, setGrade] = useState(GRADES.includes(me?.grade) ? me.grade : '');
  const [images, setImages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [pickerKey, setPickerKey] = useState(0);

  const ready = (body.trim() || images.length > 0) && !busy && !muted;

  async function submit(e) {
    e.preventDefault();
    const text = body.trim();
    if ((!text && images.length === 0) || busy || muted) return;
    setBusy(true);
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: text, images, title, anonymous, grade }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { toast(data?.error || '发布失败'); return; }
      toast(anonymous ? '已匿名发布' : '已发布');
      router.push(`/t?id=${data.id}`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shell">
      <div className="page-head">
        <div className="page-head-row">
          <div className="page-head-main">
            <span className="page-kicker">COMPOSE</span>
            <h1 className="page-title">发新帖</h1>
          </div>
        </div>
      </div>

      <form className="composer" onSubmit={submit} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
        <div style={{ display: 'flex', gap: 12 }}>
          {anonymous ? (
            <Avatar name="匿名同学" number={0} seed={7} size={40} />
          ) : (
            <Avatar name={me.nickname} number={me.number} seed={me.avatarSeed} size={40} admin={me.role === 'admin'} src={me.avatarPath} />
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="标题（可选，最多 80 字）"
              maxLength={80}
              style={{ marginBottom: 8 }}
            />
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={anonymous ? '匿名说点什么，别人不会知道是你。' : '今天校园里发生了什么？'}
              maxLength={2000}
              rows={8}
              autoFocus
            />
          </div>
        </div>

        <div className="composer-media">
          <ImageAttacher key={pickerKey} onChange={setImages} disabled={busy || muted} max={4} />
        </div>

        <div className="composer-foot">
          <div className="composer-tools">
            <select
              className={`composer-select${grade ? ' on' : ''}`}
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              aria-label="年级（可选）"
              title="年级（可选）"
            >
              <option value="">不限年级</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            <button
              type="button"
              className={`composer-tool${anonymous ? ' on' : ''}`}
              onClick={() => setAnonymous((v) => !v)}
              aria-pressed={anonymous}
            >
              <IconLock width={13} height={13} /> {anonymous ? '匿名发布' : '实名发布'}
            </button>
          </div>
          <span className="composer-hint">
            {body.length}/2000{images.length > 0 ? ` · ${images.length} 张图` : ''}
          </span>
          <button type="submit" className="btn btn-primary" disabled={!ready}>
            {muted ? '已被禁言' : busy ? '发布中…' : anonymous ? '匿名发布' : '发布'}
          </button>
        </div>
      </form>
      <div style={{ height: 16 }} />
    </div>
  );
}
