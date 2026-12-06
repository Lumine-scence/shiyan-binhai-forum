import { db } from '@/lib/db';
import { verifyPassword, createSession, SESSION_COOKIE } from '@/lib/auth';
import { seed } from '@/lib/seed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  seed();
  const d = db();
  let payload;
  try {
    payload = await req.json();
  } catch {
    return Response.json({ error: '请求格式不正确' }, { status: 400 });
  }
  const account = String(payload.account || '').trim();
  const password = String(payload.password || '');
  if (!account || !password) {
    return Response.json({ error: '请输入编号和密码' }, { status: 400 });
  }

  // 支持 "#0006"、"0006"、"昵称#0006"
  const m = account.match(/#?(\d{1,6})\s*$/);
  const number = m ? Number(m[1]) : null;
  let user = null;
  if (number !== null) {
    user = d.prepare('SELECT * FROM users WHERE number = ? AND deactivated = 0').get(number);
  }
  if (!user) {
    const nick = account.replace(/#\d+$/, '').trim();
    if (nick) user = d.prepare('SELECT * FROM users WHERE nickname = ? AND deactivated = 0').get(nick);
  }
  if (!user || !verifyPassword(password, user.password_hash)) {
    return Response.json({ error: '编号或密码不正确' }, { status: 400 });
  }

  const token = createSession(user.id, req.headers.get('user-agent') || '', req.headers.get('x-forwarded-for') || '');
  const res = Response.json({ ok: true, redirect: '/', user: { number: user.number, nickname: user.nickname } });
  res.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`
  );
  return res;
}
