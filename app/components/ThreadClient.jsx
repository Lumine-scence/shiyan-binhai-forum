'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Avatar from './Avatar';
import PostCard from './PostCard';
import ImageAttacher from './ImageAttacher';
import { useToast, useConfirm } from './Feedback';
import { IconSend, IconEdit, IconTrash, IconChat, IconHeart } from './icons';
import { relTime } from '@/lib/format';
import { GRADES } from '@/lib/grades';

/**
 * 帖子详情：正文卡片 + 评论列表 + 评论框 + 编辑面板。
 * 评论与编辑都在客户端即时更新，不再整页刷新。
 */
export default function ThreadClient({ post: initialPost, comments: initialComments, likers: initialLikers = [], me, autoEdit = false }) {
  const router = useRouter();
  const toast = useToast();
  const confirmDialog = useConfirm();

  const [post, setPost] = useState(initialPost);
  const [comments, setComments] = useState(initialComments || []);
  const [likers, setLikers] = useState(initialLikers || []);

  const [editing, setEditing] = useState(!!autoEdit && !!initialPost.canEdit);
  const [title, setTitle] = useState(initialPost.title || '');
  const [body, setBody] = useState(initialPost.body || '');
  const [images, setImages] = useState(initialPost.images || []);
  const [pinned, setPinned] = useState(!!initialPost.pinned);
  const [hidden, setHidden] = useState(!!initialPost.hidden);
  const [grade, setGrade] = useState(initialPost.grade || '');
  const [imgKey, setImgKey] = useState(0);
  const [saving, setSaving] = useState(false);

  const [text, setText] = useState('');
  const [cImages, setCImages] = useState([]);
  const [pickerKey, setPickerKey] = useState(0);
  const [replyToId, setReplyToId] = useState(0);
  const [sending, setSending] = useState(false);

  const roots = comments.filter((c) => !c.parentId);
  const childrenOf = (id) => comments.filter((c) => c.parentId === id);

  const admin = me?.role === 'admin';
  const muted = !!(me?.mutedUntil && me.mutedUntil > Date.now());
  const canEdit = !!post.canEdit;

  function startEdit() {
    setTitle(post.title || '');
    setBody(post.body || '');
    setImages(post.images || []);
    setPinned(!!post.pinned);
    setHidden(!!post.hidden);
    setGrade(post.grade || '');
    setImgKey((k) => k + 1);
    setEditing(true);
  }

  async function removePost() {
    const ok = await confirmDialog({
      title: post.kind === 'poll' ? '删除这个投票？' : '删除这条帖子？',
      desc: post.kind === 'poll' ? '选项和已投的票会一起删除，不可恢复。' : '评论与点赞会一起删除，不可恢复。',
      confirmLabel: '删除',
      danger: true,
    });
    if (!ok) return;
    const res = await fetch(`/api/posts/${post.id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => null);
    if (!res.ok) { toast(data?.error || '删除失败'); return; }
    toast('已删除');
    router.push(post.kind === 'poll' ? '/polls' : '/');
    router.refresh();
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
        body: JSON.stringify({ title, body, images, grade, ...(admin ? { pinned, hidden } : {}) }),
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

  async function sendComment(e, target = null) {
    e?.preventDefault();
    const value = text.trim();
    if ((!value && cImages.length === 0) || sending) return;
    if (muted) {
      toast('你已被禁言，暂时不能评论');
      return;
    }
    setSending(true);
    try {
      const res = await fetch(`/api/posts/${post.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          body: value,
          images: cImages,
          replyTo: target?.id || 0,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || '评论失败');
        return;
      }
      if (data.comment) {
        const c = data.comment;
        if (target) {
          c.replyTo = { id: target.id, nickname: target.author.nickname, number: target.author.number };
        }
        setComments((list) => [...list, c]);
      }
      setText('');
      setCImages([]);
      setPickerKey((k) => k + 1);
      setReplyToId(0);
      setPost((p) => ({ ...p, commentCount: (p.commentCount || 0) + 1 }));
      toast(target ? '已回复' : '已发布评论');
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
    const kids = comments.filter((x) => x.parentId === c.id).length;
    setComments((list) => list.filter((x) => x.id !== c.id && x.parentId !== c.id));
    setPost((p) => ({ ...p, commentCount: Math.max(0, (p.commentCount || 1) - 1 - kids) }));
    toast('评论已删除');
  }

  function renderComment(c, isReply = false) {
    const kids = isReply ? [] : childrenOf(c.id);
    const open = replyToId === c.id;
    return (
      <div
        className={`comment${c.author.role === 'admin' ? ' comment-admin' : ''}${isReply ? ' comment-sub' : ''}`}
        key={c.id}
        id={`c-${c.id}`}
      >
        <Avatar
          name={c.author.nickname}
          number={c.author.number}
          seed={c.author.avatarSeed}
          size={isReply ? 26 : 32}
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
          <p className="comment-body">
            {c.replyTo?.nickname && <span className="comment-at">@{c.replyTo.nickname} </span>}
            {c.body}
          </p>

          {c.images?.length > 0 && (
            <div className={`comment-images n-${Math.min(c.images.length, 3)}`}>
              {c.images.map((src, i) => (
                <a key={src} href={src} target="_blank" rel="noreferrer">
                  <img src={src} alt={`评论配图 ${i + 1}`} loading="lazy" decoding="async" />
                </a>
              ))}
            </div>
          )}

          <div className="comment-actions">
            {me && (
              <button
                type="button"
                className={`comment-act${open ? ' on' : ''}`}
                onClick={() => {
                  setReplyToId(open ? 0 : c.id);
                  setText('');
                  setCImages([]);
                  setPickerKey((k) => k + 1);
                }}
              >
                {open ? '取消回复' : '回复'}
              </button>
            )}
          </div>

          {open && (
            <form className="comment-reply-form" onSubmit={(e) => sendComment(e, c)}>
              <textarea
                className="textarea"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={`回复 ${c.author.nickname}…`}
                maxLength={500}
                rows={2}
                disabled={muted}
                autoFocus
              />
              <div className="comment-compose-media">
                <ImageAttacher
                  key={`reply-${c.id}-${pickerKey}`}
                  max={3}
                  onChange={setCImages}
                  disabled={sending}
                />
              </div>
              <div className="comment-compose-foot">
                <span className="small muted">{text.length}/500</span>
                <button type="button" className="btn btn-sm" onClick={() => setReplyToId(0)}>取消</button>
                <button
                  type="submit"
                  className="btn btn-sm btn-primary"
                  disabled={sending || muted || (!text.trim() && cImages.length === 0)}
                >
                  <IconSend width={14} height={14} /> {sending ? '发送中…' : '回复'}
                </button>
              </div>
            </form>
          )}

          {kids.length > 0 && (
            <div className="comment-kids">
              {kids.map((k) => renderComment(k, true))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {canEdit && !editing && (
        <div className="thread-tools">
          <button type="button" className="btn btn-sm" onClick={startEdit}>
            <IconEdit width={14} height={14} /> 编辑{post.kind === 'poll' ? '这个投票' : '这条帖子'}
          </button>
          <button type="button" className="btn btn-sm btn-danger" onClick={removePost}>
            <IconTrash width={14} height={14} /> 删除
          </button>
          {admin && <span className="small muted">管理员可修改任意帖子，也能删除任意帖子</span>}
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
            <label className="label">年级（可选）</label>
            <select
              className={`composer-select${grade ? ' on' : ''}`}
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              aria-label="年级（可选）"
            >
              <option value="">不限年级</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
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

      <PostCard
        post={post}
        expanded
        onChanged={(d) => {
          if (Array.isArray(d?.likers)) setLikers(d.likers);
          if (typeof d?.likeCount === 'number') setPost((p) => ({ ...p, likeCount: d.likeCount, liked: d.liked }));
        }}
      />

      {likers.length > 0 && (
        <section className="likers card" aria-label={`点赞的人，共 ${likers.length} 位`}>
          <div className="likers-head">
            <IconHeart width={14} height={14} />
            <span>{likers.length} 人点赞</span>
          </div>
          <div className="likers-row">
            {likers.map((p) => (
              <Link
                key={p.id}
                href={`/u?n=${p.number}`}
                className="liker"
                title={`${p.nickname} #${String(p.number).padStart(4, '0')}`}
              >
                <Avatar
                  name={p.nickname}
                  number={p.number}
                  seed={p.avatarSeed}
                  size={30}
                  admin={p.role === 'admin'}
                  src={p.avatarPath}
                />
                <span className="liker-name">{p.nickname}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section-head">
        <h2 className="section-title">
          <IconChat width={16} height={16} /> 评论 · {comments.length}
        </h2>
        {roots.length > 0 && comments.length > roots.length && (
          <span className="small muted">含 {comments.length - roots.length} 条回复</span>
        )}
      </section>

      {comments.length === 0 ? (
        <div className="empty" style={{ padding: '26px 16px' }}>
          <p className="muted">还没有评论，说点什么吧</p>
        </div>
      ) : (
        <div className="comment-list">
          {roots.map((c) => renderComment(c))}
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
          <div className="comment-compose-media">
            <ImageAttacher
              key={`main-${pickerKey}`}
              max={3}
              onChange={setCImages}
              disabled={sending}
            />
          </div>
          <div className="comment-compose-foot">
            <span className="small muted">
              {text.length}/500{cImages.length > 0 ? ` · ${cImages.length} 张图` : ''}
            </span>
            <button
              type="submit"
              className="btn btn-sm btn-primary"
              disabled={sending || muted || (!text.trim() && cImages.length === 0)}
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
