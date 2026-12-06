import { db } from './db.js';

export function now() {
  return Date.now();
}

export function boardWithStats(boardId) {
  const d = db();
  const b = d.prepare(`
    SELECT b.*, u.nickname, u.number, u.avatar_seed, u.avatar_path, u.role
    FROM boards b JOIN users u ON u.id = b.user_id
    WHERE b.id = ?
  `).get(boardId);
  if (!b) return null;
  const stats = d.prepare(`
    SELECT COUNT(*) AS options,
           (SELECT COUNT(*) FROM board_votes v WHERE v.board_id = ?) AS votes
    FROM board_options WHERE board_id = ?
  `).get(boardId, boardId);
  return { ...b, optionCount: stats?.options || 0, voteCount: stats?.votes || 0 };
}
