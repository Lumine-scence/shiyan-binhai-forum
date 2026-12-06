'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { IconPlus, IconX, IconSearch } from './icons';
import { relTime } from '@/lib/format';
import { useToast } from './Feedback';

export function BoardCreateForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [intro, setIntro] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (title.trim().length < 2) { setError('榜单名称至少 2 个字'); return; }
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/boards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, intro }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.id) { setError(data?.error || '创建失败，请重试'); return; }
      router.push(`/boards/view?id=${data.id}`);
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
        <IconPlus width={17} height={17} /> 新建榜单
      </button>
    );
  }

  return (
    <form className="card bd-new-form" onSubmit={submit}>
      <div className="bd-add-head">
        <span className="section-title">新建榜单</span>
        <button type="button" className="bd-add-close" onClick={() => setOpen(false)} aria-label="收起">
          <IconX width={15} height={15} />
        </button>
      </div>
      <label className="bd-field">
        <span>榜单名称</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={20} placeholder="比如：最受欢迎的老师" autoComplete="off" />
      </label>
      <label className="bd-field">
        <span>一句话介绍（可选）</span>
        <input value={intro} onChange={(e) => setIntro(e.target.value)} maxLength={120} placeholder="说说为什么开这个榜，大家怎么投" autoComplete="off" />
      </label>
      {error && <p className="error-text">{error}</p>}
      <div className="bd-add-foot">
        <span className="small muted">建好后可以自己加候选，也可以让参与的人加。</span>
        <button type="submit" className="btn btn-sm btn-primary" disabled={busy}>
          {busy ? '创建中…' : '创建并进入'}
        </button>
      </div>
    </form>
  );
}

export function BoardSearch({ initial = '' }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  return (
    <form
      className="searchbar"
      style={{ margin: '14px 0' }}
      onSubmit={(e) => {
        e.preventDefault();
        router.push(q.trim() ? `/boards?q=${encodeURIComponent(q.trim())}` : '/boards');
      }}
    >
      <IconSearch />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索榜单…" aria-label="搜索榜单" />
    </form>
  );
}
