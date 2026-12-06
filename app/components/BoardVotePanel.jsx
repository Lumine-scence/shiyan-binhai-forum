'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useToast, useConfirm } from './Feedback';
import { IconPlus, IconTrash, IconEdit, IconCheck, IconX } from './icons';
import { avatarColor } from '@/lib/format';

function getClientToken() {
  if (typeof window === 'undefined') return '';
  let t = '';
  try { t = localStorage.getItem('sybh-vote-token') || ''; } catch {}
  if (!t) {
    t = (crypto.randomUUID?.() || `t-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    try { localStorage.setItem('sybh-vote-token', t); } catch {}
  }
  return t;
}

function OptAvatar({ name, id, size = 52 }) {
  return (
    <span
      className="bd-ava bd-ava-letter"
      style={{
        width: size, height: size, borderRadius: '50%',
        fontSize: Math.round(size * 0.4),
        background: avatarColor(id * 7, id),
      }}
      aria-hidden="true"
    >
      {(name || '?').trim().slice(0, 1)}
    </span>
  );
}

export default function BoardVotePanel({ board, loggedIn }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [detail, setDetail] = useState(board);
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [intro, setIntro] = useState('');
  const [editing, setEditing] = useState(null);
  const [editName, setEditName] = useState('');

  const top3 = useMemo(() => detail.options.slice(0, 3), [detail.options]);
  const mine = detail.myVoteOptionId;
  const quota = 5;

  async function refreshDetail() {
    const fresh = await fetch(`/api/boards/${detail.id}`).then((r) => r.json()).catch(() => null);
    if (fresh?.id) setDetail(fresh);
  }

  async function vote(optionId) {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/boards/${detail.id}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionId, clientToken: getClientToken() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { toast(data?.error || '投票失败'); return; }
      if (data.detail) setDetail(data.detail);
      toast(data.already ? '你已经投过这一项了' : data.switched ? '已改投这一项' : '投票成功');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function unvote() {
    const ok = await confirm({ title: '撤回这一票？', desc: '撤回后可以重新投给别的候选。', confirmLabel: '撤回' });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/boards/${detail.id}/unvote`, { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (!res.ok) { toast(data?.error || '撤回失败'); return; }
      if (data.detail) setDetail(data.detail);
      toast('已撤回');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function addOption(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/boards/${detail.id}/options`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), intro: intro.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { toast(data?.error || '添加失败'); return; }
      setName(''); setIntro(''); setShowAdd(false);
      toast('已加入候选');
      await refreshDetail();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function removeOption(opt) {
    const ok = await confirm({
      title: `删除候选「${opt.name}」？`,
      desc: '该候选的票数会一并清除。',
      confirmLabel: '删除',
      danger: true,
    });
    if (!ok) return;
    const res = await fetch(`/api/boards/${detail.id}/options/${opt.id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => null);
    if (!res.ok) { toast(data?.error || '删除失败'); return; }
    toast('已删除');
    await refreshDetail();
    router.refresh();
  }

  async function saveEdit(opt) {
    const res = await fetch(`/api/boards/${detail.id}/options/${opt.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: editName.trim() }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) { toast(data?.error || '保存失败'); return; }
    setEditing(null);
    toast('已保存');
    await refreshDetail();
    router.refresh();
  }

  return (
    <>
      <section className="bd-podium" aria-label="当前前三名">
        <div className="bd-podium-head">
          <span className="page-kicker">PODIUM</span>
          <span className="bd-podium-note">按票数实时排名，前三名上台</span>
        </div>
        <div className="bd-stage">
          {[1, 0, 2].map((slot) => {
            const o = top3[slot];
            const rank = slot + 1;
            if (!o) return <div className="bd-seat bd-seat-ghost" key={`ghost-${rank}`} />;
            return (
              <div className={`bd-seat bd-seat-${rank}`} key={o.id}>
                <div className="bd-seat-person">
                  <OptAvatar name={o.name} id={o.id} size={rank === 1 ? 56 : 46} />
                  <span className="bd-seat-name">{o.name}</span>
                </div>
                <div className="bd-seat-block">
                  <span className="bd-seat-rank">{rank}</span>
                  <span className="bd-seat-votes">{o.votes} 票</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card bd-vote">
        <div className="bd-vote-head">
          <div>
            <div className="section-title">候选与票数</div>
            <p className="bd-vote-hint">
              {loggedIn
                ? '每人每天 5 票，可以投给不同的候选，也可以改投。'
                : '登录后投票会计入你的账号；游客投票按浏览器记录去重。'}
            </p>
          </div>
          <div className="bd-quota" aria-live="polite">
            <span className="bd-quota-num">{mine ? quota - 1 : quota}</span>
            <span className="bd-quota-label">还能投</span>
          </div>
        </div>

        {mine && (
          <button type="button" className="btn btn-sm bd-opt-undo" onClick={unvote} disabled={busy}>
            撤回我的票
          </button>
        )}

        {detail.options.length === 0 && (
          <div className="empty" style={{ padding: '36px 16px' }}>
            <p className="muted">还没有候选，来加第一个吧</p>
          </div>
        )}

        <div className="bd-options">
          {detail.options.map((o) => {
            const isMine = mine === o.id;
            const pct = Math.max(o.percent, o.votes > 0 ? 2 : 0);
            if (editing === o.id) {
              return (
                <div className="bd-opt-wrap" key={o.id}>
                  <div className="bd-opt" style={{ padding: 12 }}>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input
                        className="input"
                        style={{ height: 32, padding: '4px 9px', fontSize: 13 }}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        maxLength={20}
                        autoFocus
                      />
                      <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => saveEdit(o)} aria-label="保存">
                        <IconCheck width={14} height={14} />
                      </button>
                      <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setEditing(null)} aria-label="取消">
                        <IconX width={14} height={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            }
            return (
              <div className="bd-opt-wrap" key={o.id}>
                <div className={`bd-opt${isMine ? ' bd-opt-voted' : ''}${detail.canManage ? ' has-tools' : ''}`}>
                  <button
                    type="button"
                    className="bd-opt-vote"
                    aria-pressed={isMine}
                    aria-label={`${o.name}，${o.votes} 票`}
                    onClick={() => !isMine && vote(o.id)}
                    disabled={busy}
                  >
                    <OptAvatar name={o.name} id={o.id} />
                    <span className="bd-opt-main">
                      <span className="bd-opt-top">
                        <span className="bd-opt-name">{o.name}</span>
                        <span className="bd-opt-count">{o.votes} 票</span>
                      </span>
                      <span className="bd-opt-bar" aria-hidden="true">
                        <i style={{ width: `${pct}%` }} />
                      </span>
                      <span className="bd-opt-foot">
                        {o.intro ? <b className="bd-opt-intro">{o.intro}</b> : null}
                        <span>
                          {isMine ? '· 你投了这一项' : '· 点一下投给它'}
                          {` · ${o.percent}%`}
                        </span>
                      </span>
                    </span>
                  </button>
                  {detail.canManage && (
                    <div className="bd-opt-tools">
                      <button type="button" className="bd-opt-tool" onClick={() => { setEditing(o.id); setEditName(o.name); }} aria-label="改名">
                        <IconEdit width={13} height={13} />
                      </button>
                      <button type="button" className="bd-opt-tool bd-danger" onClick={() => removeOption(o)} aria-label="删除">
                        <IconTrash width={13} height={13} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {showAdd ? (
          <form className="bd-add-form" onSubmit={addOption}>
            <div className="bd-add-head">
              <span className="section-title">加一个候选</span>
              <button type="button" className="bd-add-close" onClick={() => setShowAdd(false)} aria-label="收起">
                <IconX width={15} height={15} />
              </button>
            </div>
            <label className="bd-field">
              <span>候选名称</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="人名、菜品、社团都可以" autoComplete="off" required />
            </label>
            <label className="bd-field">
              <span>一句话说明（可选）</span>
              <input value={intro} onChange={(e) => setIntro(e.target.value)} maxLength={80} placeholder="为什么值得上榜" autoComplete="off" />
            </label>
            <div className="bd-add-foot">
              <span className="small muted">候选最多 60 个，同名的不能重复添加。</span>
              <button type="submit" className="btn btn-sm btn-primary" disabled={busy}>加入候选</button>
            </div>
          </form>
        ) : (
          <button type="button" className="bd-add-trigger" onClick={() => setShowAdd(true)}>
            <IconPlus width={15} height={15} /> 我也来提名一个
          </button>
        )}
      </section>
    </>
  );
}
