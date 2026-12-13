'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { IconPlus, IconTrash, IconX, IconLock } from './icons';
import { GRADES } from '@/lib/grades';
import { useToast } from './Feedback';

function localInput(d) {
  const pad = (v) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function PollCreateForm() {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mode, setMode] = useState('single');
  const [anonymous, setAnonymous] = useState(false);
  const [grade, setGrade] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [closes, setCloses] = useState(() => localInput(new Date(Date.now() + 86400000)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!title.trim()) { setError('标题必填'); return; }
    if (options.some((o) => !o.trim())) { setError('选项不能留空'); return; }
    setBusy(true);
    try {
      const res = await fetch('/api/polls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          mode,
          options,
          closesAt: new Date(closes).toISOString(),
          anonymous,
          grade,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.postId) { setError(data?.error || '发起失败，请重试'); return; }
      toast('投票已发布');
      router.push(`/t?id=${data.postId}`);
      router.refresh();
    } catch {
      setError('网络有点问题，稍后再试');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" className="bd-new" onClick={() => setOpen(true)}>
        <IconPlus width={17} height={17} /> 发起投票
      </button>
    );
  }

  return (
    <form className="card poll-create" onSubmit={submit}>
      <label className="field">
        <span>标题（必填，最多 20 字）</span>
        <input className="input" value={title} maxLength={20} onChange={(e) => setTitle(e.target.value)} placeholder="例如：周五聚餐去哪" />
      </label>
      <label className="field">
        <span>说明（选填）</span>
        <textarea className="input poll-textarea" value={body} maxLength={2000} onChange={(e) => setBody(e.target.value)} placeholder="写点背景，让大家知道这个投票要决定什么" rows={4} />
      </label>
      <div className="field">
        <span>发布身份</span>
        <button
          type="button"
          className={`composer-tool${anonymous ? ' on' : ''}`}
          onClick={() => setAnonymous((v) => !v)}
          aria-pressed={anonymous}
        >
          <IconLock width={13} height={13} /> {anonymous ? '匿名发起（管理员仍可查）' : '实名发起'}
        </button>
      </div>
      <div className="field">
        <span>适合年级（可选）</span>
        <select
          className={`composer-select${grade ? ' on' : ''}`}
          value={grade}
          onChange={(e) => setGrade(e.target.value)}
          aria-label="适合年级（可选）"
        >
          <option value="">不限年级</option>
          {GRADES.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <span>投票方式</span>
        <div className="poll-mode-switch">
          <button type="button" className={`btn btn-sm${mode === 'single' ? ' btn-primary' : ' btn-ghost'}`} onClick={() => setMode('single')}>单选</button>
          <button type="button" className={`btn btn-sm${mode === 'multiple' ? ' btn-primary' : ' btn-ghost'}`} onClick={() => setMode('multiple')}>多选（最多 3 项）</button>
        </div>
      </div>
      <div className="field">
        <span>选项（2~8 个，每个最多 20 字）</span>
        {options.map((o, i) => (
          <div className="poll-option-input" key={i}>
            <input
              className="input"
              value={o}
              maxLength={20}
              onChange={(e) => setOptions((prev) => prev.map((v, idx) => (idx === i ? e.target.value : v)))}
              placeholder={`选项 ${i + 1}`}
            />
            {options.length > 2 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label={`删除选项 ${i + 1}`}
                onClick={() => setOptions((prev) => prev.filter((_, idx) => idx !== i))}
              >
                <IconTrash width={14} height={14} />
              </button>
            )}
          </div>
        ))}
        {options.length < 8 && (
          <button type="button" className="btn btn-ghost btn-sm poll-add-option" onClick={() => setOptions((p) => [...p, ''])}>
            <IconPlus width={14} height={14} /> 加一个选项
          </button>
        )}
      </div>
      <label className="field">
        <span>截止时间（1 小时后 ~ 30 天内）</span>
        <input className="input" type="datetime-local" value={closes} onChange={(e) => setCloses(e.target.value)} />
      </label>
      <p className="small muted">投票帖会同时出现在帖子区，不能发图片；发出后选项和截止时间都不能改。匿名只对同学隐藏身份，管理员仍可追溯。</p>
      {error && <p className="error-text">{error}</p>}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? '发布中…' : '发布投票'}</button>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>取消</button>
      </div>
    </form>
  );
}
