import { db } from './db.js';
import { publicUser, isAdmin } from './auth.js';

export function postRow(row, viewer) {
  if (!row) return null;
  const d = db();
  const likeCount = d.prepare('SELECT COUNT(*) AS c FROM likes WHERE post_id = ?').get(row.id)?.c || 0;
  const commentCount = d.prepare('SELECT COUNT(*) AS c FROM comments WHERE post_id = ? AND hidden = 0').get(row.id)?.c || 0;
  const liked = viewer ? !!d.prepare('SELECT 1 FROM likes WHERE post_id = ? AND user_id = ?').get(row.id, viewer.id) : false;
  const poll = d.prepare('SELECT * FROM polls WHERE post_id = ?').get(row.id);
  return {
    id: row.id,
    kind: row.kind,
    title: row.title || null,
    body: row.body,
    images: safeJson(row.images, []),
    grade: row.grade || '',
    pinned: !!row.pinned,
    anonymous: !!row.anonymous,
    createdAt: row.created_at,
    editedAt: row.edited_at || 0,
    hidden: !!row.hidden,
    author: {
      id: row.anonymous ? 0 : row.user_id,
      number: row.anonymous ? 0 : row.number,
      nickname: row.anonymous ? '匿名同学' : row.nickname,
      // 匿名帖不暴露真实头像、底色与管理员身份
      avatarSeed: row.anonymous ? 7 : row.avatar_seed,
      avatarPath: row.anonymous ? null : row.avatar_path,
      role: row.anonymous ? 'member' : row.role,
    },
    likeCount,
    commentCount,
    liked,
    poll: poll ? pollPayload(poll.id, viewer) : null,
    canDelete: !!viewer && (viewer.id === row.user_id || isAdmin(viewer)),
    canEdit: !!viewer && (viewer.id === row.user_id || isAdmin(viewer)),
  };
}

/**
 * 点赞的人（最近的在前）。只给详情页用，列表页不查，避免 N+1。
 * 点赞是实名的，匿名帖的正文匿名、点赞记录照常署真实用户。
 */
export function postLikers(postId, limit = 200) {
  return db().prepare(`
    SELECT l.created_at, u.id, u.number, u.nickname, u.avatar_seed, u.avatar_path, u.role
    FROM likes l JOIN users u ON u.id = l.user_id
    WHERE l.post_id = ?
    ORDER BY l.created_at DESC LIMIT ?
  `).all(postId, limit).map((r) => ({
    id: r.id,
    number: r.number,
    nickname: r.nickname,
    avatarSeed: r.avatar_seed,
    avatarPath: r.avatar_path,
    role: r.role,
    likedAt: r.created_at,
  }));
}

export function pollPayload(pollId, viewer) {
  const d = db();
  const poll = d.prepare('SELECT * FROM polls WHERE id = ?').get(pollId);
  if (!poll) return null;
  const opts = d.prepare('SELECT * FROM poll_options WHERE poll_id = ? ORDER BY ord').all(pollId);
  const counts = d.prepare('SELECT option_id, COUNT(*) AS c FROM poll_votes WHERE poll_id = ? GROUP BY option_id').all(pollId);
  const map = new Map(counts.map((r) => [r.option_id, r.c]));
  const total = counts.reduce((s, r) => s + r.c, 0);
  const mine = viewer
    ? d.prepare('SELECT option_id FROM poll_votes WHERE poll_id = ? AND user_id = ?').all(pollId, viewer.id).map((r) => r.option_id)
    : [];
  const closed = poll.closes_at <= Date.now();
  return {
    id: poll.id,
    mode: poll.mode,
    closesAt: poll.closes_at,
    closed,
    totalVotes: total,
    myVotes: mine,
    options: opts.map((o) => ({
      id: o.id,
      label: o.label,
      votes: map.get(o.id) || 0,
      percent: total ? Math.round(((map.get(o.id) || 0) / total) * 100) : 0,
    })),
  };
}

export function safeJson(s, fallback) {
  if (!s) return fallback;
  try {
    return JSON.parse(s);
  } catch {
    return fallback;
  }
}

export function boardDetail(boardId, viewer) {
  const d = db();
  const b = d.prepare(`
    SELECT b.*, u.nickname, u.number, u.avatar_seed, u.avatar_path, u.role
    FROM boards b JOIN users u ON u.id = b.user_id WHERE b.id = ?
  `).get(boardId);
  if (!b) return null;
  const opts = d.prepare(`
    SELECT o.*, COALESCE(u.nickname,'') AS creator_name, COALESCE(u.number,0) AS creator_number
    FROM board_options o LEFT JOIN users u ON u.id = o.created_by
    WHERE o.board_id = ? ORDER BY o.id
  `).all(boardId);
  const counts = d.prepare('SELECT option_id, COUNT(*) AS c FROM board_votes WHERE board_id = ? GROUP BY option_id').all(boardId);
  const map = new Map(counts.map((r) => [r.option_id, r.c]));
  const cCounts = d.prepare(`
    SELECT o.id, COUNT(c.id) AS c
    FROM board_options o
    LEFT JOIN board_option_comments c ON c.option_id = o.id AND c.hidden = 0
    WHERE o.board_id = ?
    GROUP BY o.id
  `).all(boardId);
  const cMap = new Map(cCounts.map((r) => [r.id, r.c]));
  const totalVotes = counts.reduce((s, r) => s + r.c, 0);
  const myVotes = viewer
    ? d.prepare('SELECT option_id FROM board_votes WHERE board_id = ? AND user_id = ?').all(boardId, viewer.id).map((r) => r.option_id)
    : [];
  const options = opts.map((o) => ({
    id: o.id,
    name: o.name,
    intro: o.intro || '',
    imagePath: o.image_path || null,
    creatorName: o.creator_name,
    creatorNumber: o.creator_number,
    creatorId: o.created_by || 0,
    votes: map.get(o.id) || 0,
    percent: totalVotes ? Math.round(((map.get(o.id) || 0) / totalVotes) * 100) : 0,
    commentCount: cMap.get(o.id) || 0,
  }));
  // 票多的在前；同票数时新提名的排在前面，刚加的候选不用翻到底部找
  options.sort((a, b2) => b2.votes - a.votes || b2.id - a.id);
  return {
    id: b.id,
    title: b.title,
    intro: b.intro || '',
    status: b.status,
    createdAt: b.created_at,
    ownerId: b.user_id,
    owner: {
      id: b.user_id,
      nickname: b.nickname,
      number: b.number,
      avatarSeed: b.avatar_seed,
      avatarPath: b.avatar_path,
      role: b.role,
    },
    optionCount: options.length,
    totalVotes,
    myVoteOptionId: myVotes[0] || null,
    myVotes,
    votesLeft: Math.max(0, 5 - myVotes.length),
    options,
    canManage: !!viewer && (viewer.id === b.user_id || isAdmin(viewer)),
  };
}

/**
 * 帖子下的评论（扁平返回，前端按 parentId 分层渲染）。
 * 带被回复人的昵称，方便显示「回复 @某某」。
 */
export function commentRows(postId, viewer) {
  return db().prepare(`
    SELECT c.*, u.nickname, u.number, u.avatar_seed, u.avatar_path, u.role,
           rc.user_id AS reply_user_id, ru.nickname AS reply_nickname, ru.number AS reply_number
    FROM comments c
    JOIN users u ON u.id = c.user_id
    LEFT JOIN comments rc ON rc.id = c.reply_to
    LEFT JOIN users ru ON ru.id = rc.user_id
    WHERE c.post_id = ? AND c.hidden = 0
    ORDER BY c.created_at ASC
  `).all(postId).map((c) => ({
    id: c.id,
    body: c.body,
    images: safeJson(c.images, []),
    parentId: c.parent_id || 0,
    createdAt: c.created_at,
    replyTo: c.reply_to && c.reply_user_id
      ? { id: c.reply_to, nickname: c.reply_nickname, number: c.reply_number }
      : null,
    author: {
      id: c.user_id,
      nickname: c.nickname,
      number: c.number,
      avatarSeed: c.avatar_seed,
      avatarPath: c.avatar_path,
      role: c.role,
    },
    canDelete: !!viewer && (viewer.id === c.user_id || isAdmin(viewer)),
  }));
}

/**
 * 榜单候选详情：候选本身 + 票数 + 所属榜单 + 评论。
 * 候选人谁都能看，评论要登录才能发。
 */
export function optionDetail(optionId, viewer) {
  const d = db();
  const o = d.prepare(`
    SELECT o.*, b.title AS board_title, b.status AS board_status,
           COALESCE(u.nickname,'') AS creator_name, COALESCE(u.number,0) AS creator_number
    FROM board_options o
    JOIN boards b ON b.id = o.board_id
    LEFT JOIN users u ON u.id = o.created_by
    WHERE o.id = ?
  `).get(optionId);
  if (!o) return null;

  const votes = d.prepare('SELECT COUNT(*) AS c FROM board_votes WHERE option_id = ?').get(optionId)?.c || 0;
  const totalVotes = d.prepare('SELECT COUNT(*) AS c FROM board_votes WHERE board_id = ?').get(o.board_id)?.c || 0;
  const myVotes = viewer
    ? d.prepare('SELECT option_id FROM board_votes WHERE board_id = ? AND user_id = ?').all(o.board_id, viewer.id).map((r) => r.option_id)
    : [];

  return {
    id: o.id,
    name: o.name,
    intro: o.intro || '',
    imagePath: o.image_path || null,
    createdAt: o.created_at,
    board: { id: o.board_id, title: o.board_title, status: o.board_status },
    creator: { id: o.created_by || 0, nickname: o.creator_name, number: o.creator_number },
    votes,
    totalVotes,
    percent: totalVotes ? Math.round((votes / totalVotes) * 100) : 0,
    voted: myVotes.includes(o.id),
    votesLeft: Math.max(0, 5 - myVotes.length),
    comments: optionCommentRows(optionId, viewer),
    canManage: !!viewer && (viewer.id === o.created_by || isAdmin(viewer)),
  };
}

export function optionCommentRows(optionId, viewer) {
  return db().prepare(`
    SELECT c.*, u.nickname, u.number, u.avatar_seed, u.avatar_path, u.role
    FROM board_option_comments c JOIN users u ON u.id = c.user_id
    WHERE c.option_id = ? AND c.hidden = 0
    ORDER BY c.created_at ASC, c.id ASC
  `).all(optionId).map((c) => ({
    id: c.id,
    body: c.body,
    images: safeJson(c.images, []),
    createdAt: c.created_at,
    author: {
      id: c.user_id,
      nickname: c.nickname,
      number: c.number,
      avatarSeed: c.avatar_seed,
      avatarPath: c.avatar_path,
      role: c.role,
    },
    canDelete: !!viewer && (viewer.id === c.user_id || isAdmin(viewer)),
  }));
}

export function notify(userId, kind, body, href = '') {
  db().prepare('INSERT INTO notifications (user_id,kind,body,href,created_at) VALUES (?,?,?,?,?)')
    .run(userId, kind, body, href, Date.now());
}

export function unreadCounts(user) {
  if (!user) return {};
  const d = db();
  const msgs = d.prepare('SELECT COUNT(*) AS c FROM messages WHERE to_id = ? AND read_at = 0').get(user.id)?.c || 0;
  const notif = d.prepare('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND read_at = 0').get(user.id)?.c || 0;
  const reqs = d.prepare("SELECT COUNT(*) AS c FROM friend_requests WHERE to_id = ? AND status = 'pending'").get(user.id)?.c || 0;
  return { '/messages': { count: msgs }, '/announcements': { count: notif }, friendRequests: reqs };
}
