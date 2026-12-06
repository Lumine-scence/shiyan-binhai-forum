import { db } from '@/lib/db';
import {
  hashPassword, verifyPassword, createSession, SESSION_COOKIE,
} from '@/lib/auth';
import { seed } from '@/lib/seed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function readCookie(req, name) {
  const raw = req.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

export async function POST(req) {
  seed();
  const d = db();
  let payload;
  try {
    payload = await req.json();
  } catch {
    return Response.json({ error: '请求格式不正确' }, { status: 400 });
  }

  const nickname = String(payload.nickname || '').trim().slice(0, 12);
  const password = String(payload.password || '');
  const captcha = String(payload.captcha || '').trim().toUpperCase();

  const capId = readCookie(req, 'sybh_captcha');
  if (!capId) {
    return Response.json({ error: '请先获取验证码', captcha: 'refresh' }, { status: 400 });
  }
  const row = d.prepare('SELECT code, created_at FROM captchas WHERE id = ?').get(capId);
  if (!row || Date.now() - row.created_at > 600000) {
    return Response.json({ error: '验证码已过期，换一张再试', captcha: 'refresh' }, { status: 400 });
  }
  if (row.code !== captcha) {
    return Response.json({ error: '验证码不正确，换一张再试', captcha: 'refresh' }, { status: 400 });
  }
  d.prepare('DELETE FROM captchas WHERE id = ?').run(capId);

  if (password.length < 8) {
    return Response.json({ error: '密码至少 8 位' }, { status: 400 });
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return Response.json({ error: '密码需要同时包含字母和数字' }, { status: 400 });
  }

  const maxRow = d.prepare('SELECT MAX(number) AS m FROM users').get();
  const number = (maxRow?.m || 0) + 1;
  const now = Date.now();
  const displayNick = nickname || '未命名用户';
  const result = d.prepare(`INSERT INTO users (number,nickname,password_hash,avatar_seed,role,created_at,last_seen)
    VALUES (?,?,?,?,'member',?,?)`).run(number, displayNick, hashPassword(password), number, now, now);
  const userId = Number(result.lastInsertRowid);

  const token = createSession(userId, req.headers.get('user-agent') || '', req.headers.get('x-forwarded-for') || '');
  const res = Response.json({ ok: true, redirect: '/me?welcome=1', number, nickname: displayNick });
  res.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`
  );
  return res;
}
