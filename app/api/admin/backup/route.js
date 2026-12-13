import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { currentUser, jsonError, isAdmin, getSetting, setSetting } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function tokenOf(req) {
  const url = new URL(req.url);
  const q = url.searchParams.get('token') || '';
  const h = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  return (q || h || '').trim();
}

function tokenOk(req) {
  const provided = tokenOf(req);
  const saved = getSetting('backup_token', '');
  if (!provided || !saved) return false;

  // 密钥必须由「当前仍在任的管理员」签发，管理员被降级或封号后密钥自动失效
  const ownerId = Number(getSetting('backup_token_owner', 0)) || 0;
  if (!ownerId) return false;
  const owner = db().prepare('SELECT role, deactivated FROM users WHERE id = ?').get(ownerId);
  if (!owner || owner.role !== 'admin' || owner.deactivated) return false;

  const a = Buffer.from(provided);
  const b = Buffer.from(String(saved));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// 管理员导出整库：VACUUM INTO 生成一份已合并 WAL 的完整副本
export async function GET(req) {
  const u = currentUser();
  const bySession = !!u && isAdmin(u);
  if (!bySession && !tokenOk(req)) {
    return jsonError(u ? '需要管理员权限' : '未登录或备份密钥不正确', u ? 403 : 401);
  }

  const tmp = path.join(os.tmpdir(), `sybh-backup-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.db`);
  let buf;
  try {
    db().exec(`VACUUM INTO '${tmp.replace(/'/g, "''")}'`);
    buf = fs.readFileSync(tmp);
  } catch {
    return jsonError('生成快照失败，请稍后重试', 500);
  } finally {
    try { fs.unlinkSync(tmp); } catch {}
  }

  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return new Response(buf, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="sybh-forum-${stamp}.db"`,
      'Content-Length': String(buf.length),
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}

// 生成 / 轮换备份密钥（旧密钥立即失效）
export async function POST() {
  const u = currentUser();
  if (!u) return jsonError('未登录', 401);
  if (!isAdmin(u)) return jsonError('需要管理员权限', 403);
  const token = crypto.randomBytes(24).toString('base64url');
  setSetting('backup_token', token);
  setSetting('backup_token_owner', u.id);
  return Response.json({ ok: true, token });
}
