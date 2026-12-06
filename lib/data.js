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
  const totalVotes = counts.reduce((s, r) => s + r.c, 0);
  const myVote = viewer
    ? d.prepare('SELECT option_id FROM board_votes WHERE board_id = ? AND user_id = ?').get(boardId, viewer.id)
    : null;
  const options = opts.map((o) => ({
    id: o.id,
    name: o.name,
    intro: o.intro || '',
    imagePath: o.image_path || null,
    creatorName: o.creator_name,
    creatorNumber: o.creator_number,
    votes: map.get(o.id) || 0,
    percent: totalVotes ? Math.round(((map.get(o.id) || 0) / totalVotes) * 100) : 0,
  }));
  options.sort((a, b2) => b2.votes - a.votes || a.id - b2.id);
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
    myVoteOptionId: myVote?.option_id || null,
    options,
    canManage: !!viewer && (viewer.id === b.user_id || isAdmin(viewer)),
  };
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
