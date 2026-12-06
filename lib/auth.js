import { db } from './db.js';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'sybh_session';
export const SHARECODE_COOKIE = 'sybh_share';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  try {
    const [salt, hash] = String(stored).split(':');
    if (!salt || !hash) return false;
    const calc = crypto.scryptSync(password, salt, 64);
    const prev = Buffer.from(hash, 'hex');
    if (prev.length !== calc.length) return false;
    return crypto.timingSafeEqual(calc, prev);
  } catch {
    return false;
  }
}

export function newToken() {
  return crypto.randomBytes(32).toString('base64url');
}

export function createSession(userId, ua = '', ip = '') {
  const d = db();
  const token = newToken();
  const now = Date.now();
  d.prepare('INSERT INTO sessions (token,user_id,created_at,last_seen,ua,ip) VALUES (?,?,?,?,?,?)')
    .run(token, userId, now, now, String(ua).slice(0, 200), String(ip).slice(0, 60));
  return token;
}

export function destroySession(token) {
  if (!token) return;
  db().prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function userFromToken(token) {
  if (!token) return null;
  const d = db();
  const row = d.prepare(`
    SELECT u.*, s.token AS session_token
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND u.deactivated = 0
  `).get(token);
  if (!row) return null;
  d.prepare('UPDATE sessions SET last_seen = ? WHERE token = ?').run(Date.now(), token);
  return row;
}

export function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    number: row.number,
    nickname: row.nickname,
    role: row.role,
    avatarSeed: row.avatar_seed,
    avatarPath: row.avatar_path || null,
    bio: row.bio || '',
    grade: row.grade || '',
    klass: row.klass || '',
    mutedUntil: row.muted_until || 0,
    createdAt: row.created_at,
  };
}

export function currentUser() {
  const jar = cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  return userFromToken(token);
}

export function requireUser() {
  const u = currentUser();
  if (!u) {
    const err = new Error('未登录');
    err.status = 401;
    throw err;
  }
  return u;
}

export function isAdmin(user) {
  return !!user && user.role === 'admin';
}

export function jsonError(message, status = 400) {
  return Response.json({ error: message }, { status });
}

export function nextNumber() {
  const d = db();
  const row = d.prepare('SELECT MAX(number) AS m FROM users').get();
  return (row?.m || 0) + 1;
}

export function getSetting(key, fallback = null) {
  const row = db().prepare('SELECT value FROM settings WHERE key = ?').get(key);
  if (!row) return fallback;
  try { return JSON.parse(row.value); } catch { return row.value; }
}

export function setSetting(key, value) {
  db().prepare('INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, JSON.stringify(value));
}
