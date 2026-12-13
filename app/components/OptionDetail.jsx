'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Avatar from './Avatar';
import ImageAttacher from './ImageAttacher';
import { useToast, useConfirm } from './Feedback';
import { relTime } from '@/lib/format';
import { IconTrash, IconSend } from './icons';

export default function OptionDetail({ option: initial }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [opt, setOpt] = useState(initial);
  const [text, setText] = useState('');
  const [pics, setPics] = useState([]);
  const [busy, setBusy] = useState(false);
  const [picKey, setPicKey] = useState(0);

  const closed = opt.board.status !== 'active';

  async function reload() {
    const res = await fetch(`/api/boards/options/${opt.id}`);
    if (res.ok) {
      const d = await res.json();
      if (d.option) setOpt(d.option);
    }
  }

  async function vote() {
    if (closed) return;
    if (opt.voted) {
      toast('这一项你已经投过了，可以点「撤回这票」');
      return;
    }
    if (opt.votesLeft <= 0) {
      toast('5 票已经投完了，先撤回一票再投');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/boards/${opt.board.id}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionId: opt.id }),
      });
      const d = await res.json().catch(() => null);
      if (!res.ok) {
        toast(d?.error || '投票失败');
        return;
      }
      await reload();
      toast('投出一票');
    } finally {
      setBusy(false);
    }
  }

  async function unvote() {
    setBusy(true);
    try {
      const res = await fetch(`/api/boards/${opt.board.id}/unvote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionId: opt.id }),
      });
      const d = await res.json().catch(() => null);
      if (!res.ok) {
        toast(d?.error || '撤回失败');
        return;
      }
      await reload();
      toast('已撤回');
    } finally {
      setBusy(false);
    }
  }

  async function submitComment(e) {
    e.preventDefault();
    if (!text.trim() && pics.length === 0) {
      toast('写两句再发吧');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/boards/options/${opt.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: text.trim(), images: pics }),
      });
      const d = await res.json().catch(() => null);
      if (!res.ok) {
        toast(d?.error || '评论失败');
        return;
      }
      setOpt((o) => ({ ...o, comments: [...o.comments, d.comment] }));
      setText('');
      setPics([]);
      setPicKey((k) => k + 1);
      toast('评论成功');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function removeComment(c) {
    const ok = await confirm({ title: '删除这条评论？', desc: '删掉就没有了。', confirmLabel: '删除', danger: true });
    if (!ok) return;
    const res = await fetch(`/api/boards/options/${opt.id}/comments?commentId=${c.id}`, { method: 'DELETE' });
    if (!res.ok) {
      toast('删除失败');
      return;
    }
    setOpt((o) => ({ ...o, comments: o.comments.filter((x) => x.id !== c.id) }));
    toast('已删除');
  }

  return (
    <div className="shell">
      <div className="page-head lm-detail-head">
        <Link href={`/boards/view?id=${opt.board.id}`} className="lm-back">‹ {opt.board.title}</Link>
      </div>

      <div className="bo-hero">
        {opt.imagePath ? (
          <img className="bo-hero-img" src={opt.imagePath} alt={opt.name} />
        ) : (
          <div className="bo-hero-ph">{(opt.name || '?').slice(0, 1)}</div>
        )}
        <div className="bo-hero-main">
          <h1 className="bo-title">{opt.name}</h1>
          {opt.intro && <p className="bo-intro">{opt.intro}</p>}
          <div className="bo-meta">
            <span><b>{opt.votes}</b> 票 · 占 {opt.percent}%</span>
            <span className="bo-meta-dot" aria-hidden="true">·</span>
            <span>{opt.comments.length} 条评论</span>
          </div>
          <div className="bo-bar" aria-hidden="true">
            <span style={{ width: `${Math.max(opt.percent, opt.votes > 0 ? 3 : 0)}%` }} />
          </div>
          <div className="bo-actions">
            {opt.voted ? (
              <>
                <span className="bo-voted">已投这一项</span>
                <button type="button" className="btn btn-sm btn-ghost" onClick={unvote} disabled={busy}>撤回这票</button>
              </>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={vote} disabled={busy || closed}>
                {closed ? '榜单已下线' : '投它一票'}
              </button>
            )}
            <Link href={`/boards/view?id=${opt.board.id}`} className="btn btn-sm btn-ghost">看全部候选</Link>
          </div>
        </div>
      </div>

      <section className="lm-section">
        <h2 className="lm-section-title">评论 · {opt.comments.length}</h2>

        <form className="bo-comment-form" onSubmit={submitComment}>
          <textarea
            className="textarea"
            rows={3}
            maxLength={500}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="说说你对这个候选的看法…"
          />
          <ImageAttacher key={picKey} max={3} onChange={setPics} disabled={busy} />
          <div className="bo-comment-foot">
            <span className="small muted">{text.length}/500</span>
            <button type="submit" className="btn btn-sm btn-primary" disabled={busy}>
              <IconSend width={14} height={14} /> 发评论
            </button>
          </div>
        </form>

        {opt.comments.length === 0 ? (
          <p className="muted small" style={{ marginTop: 14 }}>还没有评论，来坐第一位。</p>
        ) : (
          <div className="bo-comments">
            {opt.comments.map((c) => (
              <article className="bo-comment" key={c.id}>
                <Avatar
                  name={c.author.nickname}
                  number={c.author.number}
                  seed={c.author.avatarSeed}
                  size={34}
                  admin={c.author.role === 'admin'}
                  src={c.author.avatarPath}
                />
                <div className="bo-comment-main">
                  <div className="bo-comment-head">
                    <Link href={`/u?n=${c.author.number}`} className="bo-comment-name">{c.author.nickname}</Link>
                    <span className="small muted">{relTime(c.createdAt)}</span>
                    {c.canDelete && (
                      <button type="button" className="bo-comment-del" onClick={() => removeComment(c)} aria-label="删除评论">
                        <IconTrash width={13} height={13} />
                      </button>
                    )}
                  </div>
                  {c.body && <p className="bo-comment-body">{c.body}</p>}
                  {c.images?.length > 0 && (
                    <div className="comment-images">
                      {c.images.map((src) => (
                        <a key={src} href={src} target="_blank" rel="noreferrer">
                          <img src={src} alt="" loading="lazy" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <div style={{ height: 16 }} />
    </div>
  );
}
