'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { useToast, useConfirm } from './Feedback';
import { IconPlus, IconTrash, IconEdit, IconCheck, IconX } from './icons';
import { avatarColor } from '@/lib/format';
import { compressImage, uploadImage } from '@/lib/image-client';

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

function OptAvatar({ name, id, image, size = 52 }) {
  if (image) {
    return (
      <img
        className="bd-ava"
        src={image}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size, borderRadius: '50%' }}
        aria-hidden="true"
      />
    );
  }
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

/**
 * 候选图片：上传后立即保存到候选上。
 * 权限由接口把关——只有添加这个候选的人和管理员能改。
 */
function OptImageRow({ option, boardId, size = 44, onChanged }) {
  const toast = useToast();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [path, setPath] = useState(option.imagePath || '');

  async function save(next) {
    const res = await fetch(`/api/boards/${boardId}/options/${option.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: next || null }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) { toast(data?.error || '保存失败'); return false; }
    setPath(next || '');
    toast(next ? '图片已更新' : '图片已移除');
    onChanged?.();
    return true;
  }

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const { blob } = await compressImage(file, { square: true, maxDim: 720 });
      const up = await uploadImage(blob);
      await save(up.url);
    } catch (err) {
      toast(err?.message || '上传失败，请重试');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bd-img-row">
      <OptAvatar name={option.name} id={option.id} image={path} size={size} />
      <div className="bd-img-actions">
        <button type="button" className="btn btn-sm" onClick={() => inputRef.current?.click()} disabled={busy}>
          {busy ? '上传中…' : path ? '换图片' : '加图片'}
        </button>
        {path && (
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => save('')} disabled={busy}>
            移除
          </button>
        )}
      </div>
      <span className="small muted">方形图片最好看</span>
      <input ref={inputRef} type="file" accept="image/*" className="sr-file" onChange={pick} />
    </div>
  );
}

export default function BoardVotePanel({ board, loggedIn, meId = 0, isAdminMe = false }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [detail, setDetail] = useState(board);
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [intro, setIntro] = useState('');
  const [newImage, setNewImage] = useState('');
  const addPicRef = useRef(null);
  const [editing, setEditing] = useState(null);
  const [editName, setEditName] = useState('');
  const [manageOpen, setManageOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editIntro, setEditIntro] = useState('');

  const top3 = useMemo(() => detail.options.slice(0, 3), [detail.options]);
  const quota = 5;
  const mineList = detail.myVotes || (detail.myVoteOptionId ? [detail.myVoteOptionId] : []);
  const mineSet = useMemo(() => new Set(mineList), [mineList]);
  const votesLeft = Math.max(0, quota - mineList.length);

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
      toast(data.already ? '这一项你已经投过了' : '已投给这一项');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function unvote(optionId) {
    const one = detail.options.find((o) => o.id === optionId);
    const ok = await confirm({
      title: one ? `撤回投给「${one.name}」的票？` : '撤回这个榜单的所有票？',
      desc: one ? '撤回后这一票会返还，可以再投给别的候选。' : '撤回后 5 票全部返还。',
      confirmLabel: '撤回',
    });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/boards/${detail.id}/unvote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(optionId ? { optionId } : {}),
      });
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
        body: JSON.stringify({ name: name.trim(), intro: intro.trim(), image: newImage || '' }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { toast(data?.error || '添加失败'); return; }
      setName(''); setIntro(''); setNewImage(''); setShowAdd(false);
      toast('已加入候选');
      await refreshDetail();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function pickNewImage(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const { blob } = await compressImage(file, { square: true, maxDim: 720 });
      const up = await uploadImage(blob);
      setNewImage(up.url);
    } catch (err) {
      toast(err?.message || '上传失败，请重试');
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

  function openManage() {
    setEditTitle(detail.title);
    setEditIntro(detail.intro || '');
    setManageOpen(true);
  }

  async function saveBoard() {
    const title = editTitle.trim();
    if (title.length < 2 || title.length > 20) { toast('榜单名称需要 2~20 个字'); return; }
    const res = await fetch(`/api/boards/${detail.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, intro: editIntro.trim() }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) { toast(data?.error || '保存失败'); return; }
    if (data.board) setDetail(data.board);
    setManageOpen(false);
    toast('榜单已更新');
    router.refresh();
  }

  async function toggleStatus() {
    const next = detail.status === 'active' ? 'disabled' : 'active';
    const ok = await confirm({
      title: next === 'disabled' ? '把这个榜单下线？' : '重新上线这个榜单？',
      desc: next === 'disabled' ? '下线后榜单不再出现在列表里，你随时可以重新上线。' : '上线后会重新出现在榜单列表。',
      confirmLabel: next === 'disabled' ? '下线' : '上线',
      danger: next === 'disabled',
    });
    if (!ok) return;
    const res = next === 'disabled'
      ? await fetch(`/api/boards/${detail.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'disabled' }),
        })
      : await fetch(`/api/boards/${detail.id}`, { method: 'POST' });
    const data = await res.json().catch(() => null);
    if (!res.ok) { toast(data?.error || '操作失败'); return; }
    toast(next === 'disabled' ? '已下线' : '已重新上线');
    router.push('/boards');
    router.refresh();
  }

  async function removeBoard() {
    const ok = await confirm({
      title: `删除榜单「${detail.title}」？`,
      desc: '候选和所有投票记录会一起删除，不可恢复。',
      confirmLabel: '删除',
      danger: true,
    });
    if (!ok) return;
    const res = await fetch(`/api/boards/${detail.id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => null);
    if (!res.ok) { toast(data?.error || '删除失败'); return; }
    toast('榜单已删除');
    router.push('/boards');
    router.refresh();
  }

  return (
    <>
      {detail.canManage && (
        <div className="bd-manage">
          <span className="small muted">你可以管理这个榜单</span>
          <div className="bd-manage-actions">
            <button type="button" className="btn btn-sm" onClick={openManage}>编辑名称与简介</button>
            <button type="button" className="btn btn-sm" onClick={toggleStatus}>
              {detail.status === 'active' ? '下线' : '重新上线'}
            </button>
            <button type="button" className="btn btn-sm btn-danger" onClick={removeBoard}>删除榜单</button>
          </div>
        </div>
      )}

      {manageOpen && (
        <form className="card pad bd-manage-form" onSubmit={(e) => { e.preventDefault(); saveBoard(); }}>
          <label className="field">
            <span>榜单名称（2~20 字）</span>
            <input className="input" value={editTitle} maxLength={20} onChange={(e) => setEditTitle(e.target.value)} />
          </label>
          <label className="field">
            <span>一句话简介（选填）</span>
            <textarea className="input poll-textarea" value={editIntro} maxLength={120} rows={3} onChange={(e) => setEditIntro(e.target.value)} />
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary btn-sm">保存</button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setManageOpen(false)}>取消</button>
          </div>
        </form>
      )}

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
                  <OptAvatar name={o.name} id={o.id} image={o.imagePath} size={rank === 1 ? 56 : 46} />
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
                ? '每人 5 票，可以分别投给不同的候选；点候选就是投它，想取消要点这一项右边的撤回。'
                : '登录后投票会计入你的账号；游客投票按浏览器记录去重。'}
            </p>
          </div>
          <div className="bd-quota" aria-live="polite">
            <span className="bd-quota-num">{votesLeft}</span>
            <span className="bd-quota-label">还能投</span>
          </div>
        </div>

        {mineList.length > 1 && (
          <button type="button" className="btn btn-sm bd-opt-undo" onClick={() => unvote()} disabled={busy}>
            撤回全部 {mineList.length} 票
          </button>
        )}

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
            <div className="bd-field">
              <span>候选图片（可选）</span>
              <div className="bd-img-row">
                <OptAvatar name={name || '?'} id={0} image={newImage} size={44} />
                <div className="bd-img-actions">
                  <button type="button" className="btn btn-sm" onClick={() => addPicRef.current?.click()} disabled={busy}>
                    {newImage ? '换一张' : '选图片'}
                  </button>
                  {newImage && (
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => setNewImage('')} disabled={busy}>
                      移除
                    </button>
                  )}
                </div>
                <input ref={addPicRef} type="file" accept="image/*" className="sr-file" onChange={pickNewImage} />
              </div>
            </div>
            <label className="bd-field">
              <span>一句话说明（可选）</span>
              <input value={intro} onChange={(e) => setIntro(e.target.value)} maxLength={80} placeholder="为什么值得上榜" autoComplete="off" />
            </label>
            <div className="bd-add-foot">
              <span className="small muted">提名不设上限，同名的不能重复添加。</span>
              <button type="submit" className="btn btn-sm btn-primary" disabled={busy}>加入候选</button>
            </div>
          </form>
        ) : (
          <button type="button" className="bd-add-trigger" onClick={() => setShowAdd(true)}>
            <IconPlus width={15} height={15} /> 我也来提名一个
          </button>
        )}

        {detail.options.length === 0 && (
          <div className="empty" style={{ padding: '36px 16px' }}>
            <p className="muted">还没有候选，来加第一个吧</p>
          </div>
        )}

        <div className="bd-options">
          {detail.options.map((o) => {
            const isMine = mineSet.has(o.id);
            const pct = Math.max(o.percent, o.votes > 0 ? 2 : 0);
            const tick = () => {
              if (busy) return;
              if (isMine) { toast('这一项你已经投过了，点右边的撤回可以取消'); return; }
              if (votesLeft <= 0) { toast('5 票已经投完了，先撤回一票再投'); return; }
              vote(o.id);
            };
            if (editing === o.id) {
              return (
                <div className="bd-opt-wrap" key={o.id}>
                  <div className="bd-opt" style={{ padding: 12 }}>
                    {(o.creatorId === meId || isAdminMe) && (
                      <OptImageRow option={o} boardId={detail.id} onChanged={refreshDetail} />
                    )}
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
                <div className={`bd-opt${isMine ? ' bd-opt-voted' : ''}${detail.canManage || o.creatorId === meId ? ' has-tools' : ''}`}>
                  <div
                    className="bd-opt-vote"
                    role="button"
                    tabIndex={0}
                    aria-pressed={isMine}
                    aria-disabled={busy}
                    aria-label={`${o.name}，${o.votes} 票`}
                    onClick={tick}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        tick();
                      }
                    }}
                  >
                    <OptAvatar name={o.name} id={o.id} image={o.imagePath} />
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
                        <span className="bd-opt-foot-row">
                          <span>
                            {isMine ? '· 你投了这一项' : votesLeft > 0 ? '· 点一下投给它' : '· 票已用完'}
                            {` · ${o.percent}%`}
                          </span>
                          <Link
                            href={`/boards/option?id=${o.id}`}
                            className="bd-opt-detail"
                            onClick={(e) => e.stopPropagation()}
                          >
                            查看详情 ›
                          </Link>
                        </span>
                      </span>
                    </span>
                  </div>
                  {isMine && (
                    <div className="bd-opt-tools bd-opt-mine-tools">
                      <button
                        type="button"
                        className="bd-opt-tool bd-opt-undo-btn"
                        onClick={() => unvote(o.id)}
                        aria-label={`撤回投给${o.name}的票`}
                        title="撤回这一票"
                      >
                        撤回
                      </button>
                    </div>
                  )}
                  {(detail.canManage || o.creatorId === meId) && (
                    <div className="bd-opt-tools bd-opt-tools-admin">
                      <button type="button" className="bd-opt-tool" title="编辑名称与图片" onClick={() => { setEditing(o.id); setEditName(o.name); }} aria-label="编辑名称与图片">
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

      </section>
    </>
  );
}
