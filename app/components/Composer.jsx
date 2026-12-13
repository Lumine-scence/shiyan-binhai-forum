'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Avatar from './Avatar';
import ImageAttacher from './ImageAttacher';
import { useToast } from './Feedback';
import { IconLock, IconPlus, IconX } from './icons';
import { GRADES } from '@/lib/grades';

/**
 * 首页发帖框：可选标题，可切匿名。
 */
export default function Composer({ me }) {
  const router = useRouter();
  const toast = useToast();
  const [body, setBody] = useState('');
  const [title, setTitle] = useState('');
  const [titleOpen, setTitleOpen] = useState(false);
  const [anonymous, setAnonymous] = useState(false);
  const [grade, setGrade] = useState(GRADES.includes(me?.grade) ? me.grade : '');
  const [images, setImages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [pickerKey, setPickerKey] = useState(0);

  const ready = (body.trim() || images.length > 0) && !busy;

  async function submit() {
    const text = body.trim();
    if ((!text && images.length === 0) || busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          body: text,
          images,
          title: titleOpen ? title : '',
          anonymous,
          grade,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { toast(data?.error || '发布失败'); return; }
      setBody('');
      setTitle('');
      setTitleOpen(false);
      setImages([]);
      setPickerKey((k) => k + 1);
      toast(anonymous ? '已匿名发布' : '已发布');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const placeholder = anonymous
    ? '匿名说点什么，别人不会知道是你。'
    : `今天校园里发生了什么，${me.nickname}？`;

  return (
    <div className="composer">
      {anonymous ? (
        <Avatar name="匿名同学" number={0} seed={7} size={40} />
      ) : (
        <Avatar name={me.nickname} number={me.number} seed={me.avatarSeed} size={40} admin={me.role === 'admin'} src={me.avatarPath} />
      )}
      <div className="composer-main">
        {titleOpen && (
          <div className="composer-title-row">
            <input
              className="input composer-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="标题（可选，最多 80 字）"
              maxLength={80}
            />
            <button
              type="button"
              className="icon-btn"
              aria-label="去掉标题"
              onClick={() => { setTitle(''); setTitleOpen(false); }}
            >
              <IconX width={14} height={14} />
            </button>
          </div>
        )}

        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={placeholder}
          maxLength={2000}
          rows={3}
        />

        <div className="composer-media">
          <ImageAttacher key={pickerKey} onChange={setImages} disabled={busy} max={4} />
        </div>

        <div className="composer-foot">
          <div className="composer-tools">
            {!titleOpen && (
              <button type="button" className="composer-tool" onClick={() => setTitleOpen(true)}>
                <IconPlus width={13} height={13} /> 标题
              </button>
            )}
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
              <IconLock width={13} height={13} /> {anonymous ? '匿名' : '实名'}
            </button>
          </div>
          <span className="composer-hint">
            {body.length}/2000
            {images.length > 0 ? ` · ${images.length} 张图` : ''}
          </span>
          <button type="button" className="btn btn-sm btn-primary" onClick={submit} disabled={!ready}>
            {busy ? '发布中…' : anonymous ? '匿名发布' : '发布'}
          </button>
        </div>
      </div>
    </div>
  );
}
