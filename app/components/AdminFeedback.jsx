'use client';

import { useEffect, useState } from 'react';
import { useToast, useConfirm } from './Feedback';
import { relTime, formatDateTime, padNumber } from '@/lib/format';
import { IconChat, IconCheck, IconTrash } from './icons';

export default function AdminFeedback() {
  const toast = useToast();
  const confirm = useConfirm();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(0);
  const [replyFor, setReplyFor] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [filter, setFilter] = useState('open');

  async function load() {
    const res = await fetch('/api/feedback');
    if (res.ok) {
      const d = await res.json();
      setList(d.feedback || []);
      setOpen(d.open || 0);
    }
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function patch(item, payload, okText) {
    const res = await fetch('/api/feedback', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, ...payload }),
    });
    const d = await res.json().catch(() => null);
    if (!res.ok) { toast(d?.error || '操作失败'); return; }
    toast(okText);
    setReplyFor(null);
    setReplyText('');
    await load();
  }

  async function remove(item) {
    const ok = await confirm({ title: '删除这条反馈？', desc: '删除后不可恢复。', confirmLabel: '删除', danger: true });
    if (!ok) return;
    const res = await fetch(`/api/feedback?id=${item.id}`, { method: 'DELETE' });
    if (!res.ok) { toast('删除失败'); return; }
    setList((l) => l.filter((x) => x.id !== item.id));
    toast('已删除');
  }

  const shown = list.filter((f) => (filter === 'open' ? f.status !== 'done' : filter === 'done' ? f.status === 'done' : true));

  return (
    <section>
      <div className="admin-toolbar">
        <div className="fb-cats">
          {[
            ['open', `待处理 ${open}`],
            ['done', '已处理'],
            ['all', `全部 ${list.length}`],
          ].map(([key, label]) => (
            <button
              type="button"
              key={key}
              className={`fb-cat${filter === key ? ' on' : ''}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading && <p className="muted small">加载中…</p>}
      {!loading && shown.length === 0 && (
        <div className="empty" style={{ padding: '32px 16px' }}>
          <p className="muted">{filter === 'open' ? '没有待处理的反馈' : '这里还没有内容'}</p>
        </div>
      )}

      {shown.map((f) => (
        <article className={`card pad fb-item admin-fb-item${f.status === 'done' ? ' is-done' : ''}`} key={f.id}>
          <div className="fb-item-head">
            <span className={`tag${f.status === 'done' ? '' : ' tag-brand'}`}>{f.status === 'done' ? '已处理' : '待处理'}</span>
            <span className="tag">{f.category}</span>
            {f.author && (
              <span className="small muted">
                {f.author.nickname} {padNumber(f.author.number)}
              </span>
            )}
            <span className="small muted fb-time" title={formatDateTime(f.createdAt)}>{relTime(f.createdAt)}</span>
          </div>
          <p className="fb-body">{f.body}</p>
          {f.contact && <p className="small muted" style={{ margin: 0 }}>联系方式：{f.contact}</p>}
          {f.reply && (
            <div className="fb-reply">
              <b><IconChat width={13} height={13} /> 已回复</b>
              <p>{f.reply}</p>
            </div>
          )}

          {replyFor === f.id ? (
            <div className="fb-actions">
              <textarea
                className="input fb-textarea"
                rows={3}
                value={replyText}
                maxLength={500}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="回复内容（会以通知形式告诉对方，可留空只标记已处理）"
                autoFocus
              />
              <div className="fb-actions-row">
                <button type="button" className="btn btn-sm btn-primary" onClick={() => patch(f, { status: 'done', reply: replyText }, '已处理')}>
                  <IconCheck width={13} height={13} /> 标记已处理
                </button>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setReplyFor(null); setReplyText(''); }}>取消</button>
              </div>
            </div>
          ) : (
            <div className="fb-actions-row">
              <button type="button" className="btn btn-sm" onClick={() => { setReplyFor(f.id); setReplyText(f.reply || ''); }}>
                <IconChat width={13} height={13} /> {f.status === 'done' ? '改回复' : '处理'}
              </button>
              {f.status === 'done' && (
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => patch(f, { status: 'open' }, '已退回待处理')}>
                  退回待处理
                </button>
              )}
              <button type="button" className="btn btn-sm btn-ghost fb-del" onClick={() => remove(f)}>
                <IconTrash width={13} height={13} /> 删除
              </button>
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
