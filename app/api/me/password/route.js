import { db } from '@/lib/db';
import { currentUser, jsonError, hashPassword, verifyPassword, SESSION_COOKIE } from '@/lib/auth';
import { cookies } from 'next/headers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  const body = await req.json().catch(() => ({}));
  const oldPwd = String(body.oldPassword || '');
  const newPwd = String(body.newPassword || '');
  if (!verifyPassword(oldPwd, u.password_hash)) return jsonError('原密码不正确');
  if (newPwd.length < 8) return jsonError('新密码至少 8 位');
  if (!/[a-zA-Z]/.test(newPwd) || !/[0-9]/.test(newPwd)) return jsonError('新密码需要同时包含字母和数字');

  const d = db();
  d.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPwd), u.id);
  // 改密后让其它设备上的登录态失效，只保留当前这一台
  const current = cookies().get(SESSION_COOKIE)?.value || '';
  d.prepare('DELETE FROM sessions WHERE user_id = ? AND token <> ?').run(u.id, current);

  return Response.json({ ok: true });
}
