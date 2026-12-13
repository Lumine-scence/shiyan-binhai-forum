'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast, useConfirm } from './Feedback';
import { relTime, formatDateTime, padNumber } from '@/lib/format';
import { IconChat, IconCheck, IconTrash, IconShield } from './icons';

const CATEGORIES = ['功能建议', '问题反馈', '内容举报', '其他'];
const MAX = 1000;

export default function FeedbackClient({ me }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const isAdmin = me?.role === 'admin';

  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [body, setBody] = useState('');
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [replyFor, setReplyFor] = useState(null);
  const [replyText, setReplyText] = useState('');

  async function load() {
    const res = await fetch('/api/feedback');
    if (res.ok) {
      const d = await res.json();
      setList(d.feedback || []);
    }
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function submit(e) {
    e.preventDefault();
    const text = body.trim();
    if (text.length < 5) { toast('至少写 5 个字'); return; }
    setBusy(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, body: text, contact: contact.trim() }),
      });
      const d = await res.json().catch(() => null);
      if (!res.ok) { toast(d?.error || '提交失败'); return; }
      setBody('');
      setContact('');
      setCategory(CATEGORIES[0]);
      toast('收到了，谢谢你');
      await load();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function markDone(item, reply) {
    const res = await fetch('/api/feedback', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, status: 'done', reply }),
    });
    const d = await res.json().catch(() => null);
    if (!res.ok) { toast(d?.error || '操作失败'); return; }
    setReplyFor(null);
    setReplyText('');
    toast('已标记处理');
    await load();
  }

  async function reopen(item) {
    const res = await fetch('/api/feedback', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, status: 'open' }),
    });
    if (!res.ok) { toast('操作失败'); return; }
    toast('已退回待处理');
    await load();
  }

  async function remove(item) {
    const ok = await confirm({
      title: isAdmin ? '删除这条反馈？' : '撤回这条反馈？',
      desc: '删除后不可恢复。',
      confirmLabel: '删除',
      danger: true,
    });
    if (!ok) return;
    const res = await fetch(`/api/feedback?id=${item.id}`, { method: 'DELETE' });
    const d = await res.json().catch(() => null);
    if (!res.ok) { toast(d?.error || '删除失败'); return; }
    setList((l) => l.filter((x) => x.id !== item.id));
    toast('已删除');
  }

  const openCount = list.filter((x) => x.status !== 'done').length;

  return (
    <>
      <form className="card pad fb-form" onSubmit={submit}>
        <div className="fb-cats">
          {CATEGORIES.map((c) => (
            <button
              type="button"
              key={c}
              className={`fb-cat${category === c ? ' on' : ''}`}
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
            >
              {c}
            </button>
          ))}
        </div>
        <label className="field">
          <span>想说的内容</span>
          <textarea
            className="input fb-textarea"
            value={body}
            maxLength={MAX}
            rows={5}
            onChange={(e) => setBody(e.target.value)}
            placeholder="哪里不好用、希望加什么功能、发现了什么问题，写清楚一点我们才好改。"
          />
        </label>
        <div className="fb-foot">
          <input
            className="input fb-contact"
            value={contact}
            maxLength={40}
            onChange={(e) => setContact(e.target.value)}
            placeholder="联系方式（选填，方便回访）"
            aria-label="联系方式（选填）"
          />
          <span className={`fb-count${body.length > MAX - 60 ? ' is-near' : ''}`}>{body.length}/{MAX}</span>
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy || body.trim().length < 5}>
            {busy ? '提交中…' : '提交'}
          </button>
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          提交时会带上你的昵称和编号，方便我们回访；有问题会直接在下面回复你。
        </p>
      </form>

      <div className="section-head">
        <h2 className="section-title">{isAdmin ? '全部反馈' : '我提过的'}</h2>
        {isAdmin && <span className="small muted">{openCount} 条待处理 / 共 {list.length} 条</span>}
      </div>

      {loading && <p className="muted small">加载中…</p>}

      {!loading && list.length === 0 && (
        <div className="empty" style={{ padding: '36px 16px' }}>
          <p className="muted">{isAdmin ? '还没有人提交反馈' : '还没有提过反馈，想到什么随时来说'}</p>
        </div>
      )}

      <div className="fb-list">
        {list.map((f) => (
          <article className={`card pad fb-item${f.status === 'done' ? ' is-done' : ''}`} key={f.id}>
            <div className="fb-item-head">
              <span className={`tag${f.status === 'done' ? '' : ' tag-brand'}`}>{f.status === 'done' ? '已处理' : '待处理'}</span>
              <span className="tag">{f.category}</span>
              {isAdmin && f.author && (
                <span className="small muted">来自 {f.author.nickname} {padNumber(f.author.number)}</span>
              )}
              <span className="small muted fb-time" title={formatDateTime(f.createdAt)}>{relTime(f.createdAt)}</span>
            </div>
            <p className="fb-body">{f.body}</p>
            {f.contact && <p className="small muted" style={{ margin: 0 }}>联系方式：{f.contact}</p>}
            {f.reply && (
              <div className="fb-reply">
                <b><IconShield width={13} height={13} /> 管理员回复</b>
                <p>{f.reply}</p>
              </div>
            )}

            {isAdmin && (
              <div className="fb-actions">
                {replyFor === f.id ? (
                  <>
                    <textarea
                      className="input fb-textarea"
                      rows={3}
                      value={replyText}
                      maxLength={500}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="回复内容（会以通知形式告诉对方）"
                      autoFocus
                    />
                    <div className="fb-actions-row">
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => markDone(f, replyText)}>
                        <IconCheck width={13} height={13} /> 标记已处理并回复
                      </button>
                      <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setReplyFor(null); setReplyText(''); }}>取消</button>
                    </div>
                  </>
                ) : (
                  <div className="fb-actions-row">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => { setReplyFor(f.id); setReplyText(f.reply || ''); }}
                    >
                      <IconChat width={13} height={13} /> {f.status === 'done' ? '改回复' : '处理并回复'}
                    </button>
                    {f.status === 'done' && (
                      <button type="button" className="btn btn-sm btn-ghost" onClick={() => reopen(f)}>退回待处理</button>
                    )}
                    <button type="button" className="btn btn-sm btn-ghost fb-del" onClick={() => remove(f)}>
                      <IconTrash width={13} height={13} /> 删除
                    </button>
                  </div>
                )}
              </div>
            )}

            {!isAdmin && f.status !== 'done' && (
              <div className="fb-actions-row">
                <button type="button" className="btn btn-sm btn-ghost fb-del" onClick={() => remove(f)}>撤回</button>
              </div>
            )}
            {!isAdmin && f.status === 'done' && f.handledAt > 0 && (
              <p className="small muted" style={{ margin: 0 }}>处理于 {formatDateTime(f.handledAt)}</p>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
