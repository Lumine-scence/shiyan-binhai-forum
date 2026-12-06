'use client';

import { useState } from 'react';
import Avatar from './Avatar';
import PostCard from './PostCard';
import ImageAttacher from './ImageAttacher';
import { useToast, useConfirm } from './Feedback';
import { IconSend, IconEdit, IconTrash, IconChat } from './icons';
import { relTime } from '@/lib/format';

/**
 * 帖子详情：正文卡片 + 评论列表 + 评论框 + 编辑面板。
 * 评论与编辑都在客户端即时更新，不再整页刷新。
 */
export default function ThreadClient({ post: initialPost, comments: initialComments, me, autoEdit = false }) {
  const toast = useToast();
  const confirmDialog = useConfirm();

  const [post, setPost] = useState(initialPost);
  const [comments, setComments] = useState(initialComments || []);

  const [editing, setEditing] = useState(!!autoEdit && !!initialPost.canEdit);
  const [title, setTitle] = useState(initialPost.title || '');
  const [body, setBody] = useState(initialPost.body || '');
  const [images, setImages] = useState(initialPost.images || []);
  const [pinned, setPinned] = useState(!!initialPost.pinned);
  const [hidden, setHidden] = useState(!!initialPost.hidden);
  const [imgKey, setImgKey] = useState(0);
  const [saving, setSaving] = useState(false);

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const admin = me?.role === 'admin';
  const muted = !!(me?.mutedUntil && me.mutedUntil > Date.now());
  const canEdit = !!post.canEdit;

  function startEdit() {
    setTitle(post.title || '');
    setBody(post.body || '');
    setImages(post.images || []);
    setPinned(!!post.pinned);
    setHidden(!!post.hidden);
    setImgKey((k) => k + 1);
    setEditing(true);
  }

  async function save(e) {
    e.preventDefault();
    if (saving) return;
    if (!body.trim() && images.length === 0) {
      toast('内容和图片不能同时为空');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/posts/${post.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, body, images, ...(admin ? { pinned, hidden } : {}) }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || '保存失败');
        return;
      }
      setPost(data.post);
      setEditing(false);
      toast('已保存修改');
    } finally {
      setSaving(false);
    }
  }

  async function sendComment(e) {
    e?.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    if (muted) {
      toast('你已被禁言，暂时不能评论');
      return;
    }
    setSending(true);
    try {
      const res = await fetch(`/api/posts/${post.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: value }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || '评论失败');
        return;
      }
      if (data.comment) {
        setComments((list) => [...list, data.comment]);
      }
      setText('');
      setPost((p) => ({ ...p, commentCount: (p.commentCount || 0) + 1 }));
      toast('已发布评论');
    } finally {
      setSending(false);
    }
  }

  async function removeComment(c) {
    const ok = await confirmDialog({ title: '删除这条评论？', desc: '删除后不可恢复。', confirmLabel: '删除', danger: true });
    if (!ok) return;
    const res = await fetch(`/api/comments/${c.id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      toast(data?.error || '删除失败');
      return;
    }
    setComments((list) => list.filter((x) => x.id !== c.id));
    setPost((p) => ({ ...p, commentCount: Math.max(0, (p.commentCount || 1) - 1) }));
    toast('评论已删除');
  }

  return (
    <>
      {canEdit && !editing && (
        <div className="thread-tools">
          <button type="button" className="btn btn-sm" onClick={startEdit}>
            <IconEdit width={14} height={14} /> 编辑这条帖子
          </button>
          {admin && <span className="small muted">管理员可修改任意帖子的内容、配图、置顶与隐藏</span>}
        </div>
      )}

      {editing && (
        <form className="post-editor card" onSubmit={save}>
          <div className="admin-form-head">
            <IconEdit width={15} height={15} />
            编辑帖子
          </div>

          <div className="field">
            <label className="label">标题（可选）</label>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="给帖子一个标题"
              maxLength={80}
            />
          </div>

          <div className="field">
            <label className="label">正文</label>
            <textarea
              className="textarea"
              rows={6}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={2000}
              placeholder="写点什么…"
            />
            <div className="small muted" style={{ marginTop: 4 }}>{body.length}/2000</div>
          </div>

          <div className="field">
            <label className="label">配图（最多 4 张，自动压缩到 1MB 以下）</label>
            <ImageAttacher key={imgKey} max={4} initial={images} onChange={setImages} />
          </div>

          {admin && (
            <div className="post-editor-flags">
              <label className="admin-check">
                <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
                置顶
              </label>
              <label className="admin-check">
                <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
                隐藏（仅管理员可见）
              </label>
            </div>
          )}

          <div className="post-editor-actions">
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? '保存中…' : '保存修改'}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setEditing(false)} disabled={saving}>
              取消
            </button>
          </div>
        </form>
      )}

      <PostCard post={post} expanded />

      <section className="section-head">
        <h2 className="section-title">
          <IconChat width={16} height={16} /> 评论 · {comments.length}
        </h2>
      </section>

      {comments.length === 0 ? (
        <div className="empty" style={{ padding: '26px 16px' }}>
          <p className="muted">还没有评论，说点什么吧</p>
        </div>
      ) : (
        <div className="comment-list">
          {comments.map((c) => (
            <div className={`comment${c.author.role === 'admin' ? ' comment-admin' : ''}`} key={c.id}>
              <Avatar
                name={c.author.nickname}
                number={c.author.number}
                seed={c.author.avatarSeed}
                size={32}
                admin={c.author.role === 'admin'}
                src={c.author.avatarPath}
              />
              <div className="comment-main">
                <div className="comment-head">
                  <b>{c.author.nickname}</b>
                  {c.author.number > 0 && (
                    <span className="author-num">#{String(c.author.number).padStart(4, '0')}</span>
                  )}
                  <span className="muted small">{relTime(c.createdAt)}</span>
                  {c.canDelete && (
                    <button type="button" className="comment-del" onClick={() => removeComment(c)} aria-label="删除评论">
                      <IconTrash width={13} height={13} />
                    </button>
                  )}
                </div>
                <p className="comment-body">{c.body}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {!me ? (
        <div className="notice" style={{ marginTop: 16 }}>
          登录后就可以参与评论了。
        </div>
      ) : (
        <form className="comment-compose" onSubmit={sendComment}>
          <textarea
            className="textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={muted ? '你已被禁言，暂时不能评论' : '写下你的评论…'}
            maxLength={500}
            rows={3}
            disabled={muted}
          />
          <div className="comment-compose-foot">
            <span className="small muted">{text.length}/500</span>
            <button
              type="submit"
              className="btn btn-sm btn-primary"
              disabled={sending || muted || !text.trim()}
            >
              <IconSend width={14} height={14} /> {sending ? '发送中…' : '发表评论'}
            </button>
          </div>
        </form>
      )}

      <div style={{ height: 16 }} />
    </>
  );
}
