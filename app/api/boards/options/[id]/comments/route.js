import { db } from '@/lib/db';
import { currentUser, jsonError, isAdmin } from '@/lib/auth';
import { notify } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const IMAGE_RE = /^\/(api\/images\/[A-Za-z0-9_-]{4,40}|img\/[\w./-]{1,80})$/;
const MAX_IMAGES = 3;

export async function POST(req, ctx) {
  const u = currentUser();
  if (!u) return jsonError('登录后才能评论', 401);
  if (u.muted_until && u.muted_until > Date.now()) return jsonError('你已被禁言，暂时不能评论', 403);

  const { id } = await ctx.params;
  const optionId = Number(id);
  const d = db();
  const opt = d.prepare('SELECT * FROM board_options WHERE id = ?').get(optionId);
  if (!opt) return jsonError('候选不存在', 404);

  const body = await req.json().catch(() => ({}));
  const text = String(body.body || '').trim().slice(0, 500);
  const images = (Array.isArray(body.images) ? body.images : [])
    .filter((s) => typeof s === 'string' && IMAGE_RE.test(s))
    .slice(0, MAX_IMAGES);
  if (!text && images.length === 0) return jsonError('说点什么吧');

  const now = Date.now();
  const r = d.prepare('INSERT INTO board_option_comments (option_id,user_id,body,images,created_at) VALUES (?,?,?,?,?)')
    .run(optionId, u.id, text, JSON.stringify(images), now);

  // 通知提名这个候选的人（自己评论自己不提醒）
  if (opt.created_by && opt.created_by !== u.id) {
    notify(opt.created_by, 'comment', `${u.nickname} 评论了你提名的「${opt.name}」`, `/boards/option?id=${optionId}`);
  }

  return Response.json({
    ok: true,
    comment: {
      id: Number(r.lastInsertRowid),
      body: text,
      images,
      createdAt: now,
      author: {
        id: u.id,
        nickname: u.nickname,
        number: u.number,
        avatarSeed: u.avatar_seed,
        avatarPath: u.avatar_path,
        role: u.role,
      },
      canDelete: true,
    },
  });
}

export async function DELETE(req, ctx) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);

  const url = new URL(req.url);
  const body = await req.json().catch(() => ({}));
  const commentId = Number(body.commentId || url.searchParams.get('commentId'));
  if (!commentId) return jsonError('缺少评论 id');

  const d = db();
  const row = d.prepare('SELECT * FROM board_option_comments WHERE id = ?').get(commentId);
  if (!row) return jsonError('评论不存在', 404);
  if (row.user_id !== u.id && !isAdmin(u)) return jsonError('只能删自己的评论', 403);

  d.prepare('DELETE FROM board_option_comments WHERE id = ?').run(commentId);
  return Response.json({ ok: true });
}
