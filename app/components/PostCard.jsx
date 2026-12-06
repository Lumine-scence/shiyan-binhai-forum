'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Avatar from './Avatar';
import { IconHeart, IconChat, IconPoll, IconEdit } from './icons';
import { relTime, countdown } from '@/lib/format';
import { useToast } from './Feedback';

function PollBox({ poll, onVote, busy }) {
  const closed = poll.closed;
  const mine = poll.myVotes || [];
  const [picked, setPicked] = useState(mine);
  const multiple = poll.mode === 'multiple';

  return (
    <div className={`poll-box${closed ? ' poll-locked' : ''}`}>
      <div className="poll-vote-head">
        <IconPoll width={16} height={16} />
        <span>{multiple ? '多选（最多 3 项）' : '单选'}</span>
        <span className="muted">·</span>
        <span className="muted">{closed ? '已截止' : countdown(poll.closesAt)}</span>
        <span className="muted">·</span>
        <span className="muted">{poll.totalVotes} 票</span>
      </div>
      <div className="poll-options">
        {poll.options.map((o) => {
          const selected = picked.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              className={`poll-option${selected ? ' on' : ''}`}
              disabled={closed || busy}
              onClick={() => {
                if (closed) return;
                if (multiple) {
                  setPicked((p) => {
                    if (p.includes(o.id)) return p.filter((x) => x !== o.id);
                    if (p.length >= 3) return p;
                    return [...p, o.id];
                  });
                } else {
                  setPicked([o.id]);
                  onVote([o.id]);
                }
              }}
            >
              <span className="poll-option-mark" aria-hidden="true">{selected ? '✓' : ''}</span>
              <span className="poll-option-label">{o.label}</span>
              <span className="poll-result-label">{o.votes} 票 · {o.percent}%</span>
              <span className="poll-bar" aria-hidden="true"><i style={{ width: `${o.percent}%` }} /></span>
            </button>
          );
        })}
      </div>
      {multiple && !closed && (
        <button
          type="button"
          className="btn btn-primary btn-sm poll-submit"
          disabled={busy || picked.length === 0}
          onClick={() => onVote(picked)}
        >
          {mine.length ? '更新我的选择' : '提交投票'}
        </button>
      )}
      {closed && <p className="poll-done">投票已截止，结果如上。</p>}
    </div>
  );
}

export default function PostCard({ post, onChanged, expanded = false }) {
  const [liked, setLiked] = useState(post.liked);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [poll, setPoll] = useState(post.poll);
  const [voting, setVoting] = useState(false);
  const [open, setOpen] = useState(expanded);
  const toast = useToast();
  const router = useRouter();

  // 整卡可点进详情；点到内部按钮、链接、图片、投票时照旧走各自逻辑
  function openThread(e) {
    if (expanded) return;
    if (e.target.closest('a, button, input, textarea, select, form, label')) return;
    router.push(`/t?id=${post.id}`);
  }

  async function toggleLike() {
    const res = await fetch(`/api/posts/${post.id}/like`, { method: 'POST' });
    const data = await res.json().catch(() => null);
    if (!res.ok) { toast(data?.error || '操作失败'); return; }
    setLiked(data.liked);
    setLikeCount(data.likeCount);
  }

  async function vote(optionIds) {
    if (!poll) return;
    setVoting(true);
    try {
      const res = await fetch(`/api/polls/${poll.id}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionIds }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { toast(data?.error || '投票失败'); return; }
      setPoll(data.poll);
      toast('已记录你的选择');
    } finally {
      setVoting(false);
    }
  }

  const long = post.body.length > 220;

  return (
    <article
      className={`post card${post.pinned ? ' post-pinned' : ''}${post.author.role === 'admin' ? ' post-admin' : ''}${expanded ? '' : ' post-clickable'}`}
      onClick={openThread}
    >
      <div className="post-head">
        {post.author.number > 0 ? (
          <Link href={`/u?n=${post.author.number}`} aria-label={post.author.nickname}>
            <Avatar name={post.author.nickname} number={post.author.number} seed={post.author.avatarSeed} size={38} admin={post.author.role === 'admin'} src={post.author.avatarPath} />
          </Link>
        ) : (
          <Avatar name={post.author.nickname} number={0} seed={post.author.avatarSeed} size={38} />
        )}
        <div className="post-author">
          {post.author.number > 0 ? (
            <Link href={`/u?n=${post.author.number}`} className="author-name">
              <b>{post.author.nickname}</b>
              <span className="author-num">#{String(post.author.number).padStart(4, '0')}</span>
            </Link>
          ) : (
            <span className="author-name">
              <b>{post.author.nickname}</b>
            </span>
          )}
          <span className="post-time">
            {post.pinned && <span className="tag tag-brand">置顶</span>}
            {post.kind === 'poll' && <span className="tag tag-brand">投票</span>}
            {post.anonymous && <span className="tag tag-anon">匿名</span>}
            {post.hidden && <span className="tag tag-danger">已隐藏</span>}
            {relTime(post.createdAt)}
            {post.editedAt > 0 && <span className="post-edited">已编辑</span>}
          </span>
        </div>
      </div>

      {post.title && (
        expanded
          ? <h3 className="post-title">{post.title}</h3>
          : <Link className="post-title post-title-link" href={`/t?id=${post.id}`}>{post.title}</Link>
      )}
      {post.body && (
        <p className={`post-body${!open && long ? ' clamp' : ''}`}>{post.body}</p>
      )}
      {!open && long && (
        <Link className="read-more" href={`/t?id=${post.id}`}>查看全文 ›</Link>
      )}

      {post.images?.length > 0 && (
        <div className={`post-images n-${Math.min(post.images.length, 4)}`}>
          {post.images.map((src, i) => (
            <a key={src} href={src} target="_blank" rel="noreferrer" className="post-image-link">
              <img src={src} alt={`配图 ${i + 1}`} loading="lazy" decoding="async" />
            </a>
          ))}
        </div>
      )}

      {poll && <PollBox poll={poll} onVote={vote} busy={voting} />}

      <div className="post-foot">
        <button type="button" className={`act${liked ? ' on' : ''}`} onClick={toggleLike} aria-pressed={liked}>
          <IconHeart width={16} height={16} />
          {likeCount || '赞'}
        </button>
        <Link className="act" href={`/t?id=${post.id}`}>
          <IconChat width={16} height={16} />
          {post.commentCount || '评论'}
        </Link>
        {!expanded && (
          <Link className="act" href={`/t?id=${post.id}`}>查看详情</Link>
        )}
        {post.canEdit && !expanded && (
          <Link className="act" href={`/t?id=${post.id}&edit=1`}>
            <IconEdit width={15} height={15} />
            编辑
          </Link>
        )}
      </div>
    </article>
  );
}

