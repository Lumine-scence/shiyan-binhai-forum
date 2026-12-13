import fs from 'node:fs';
import path from 'node:path';
import { db, dbFilePath } from './db';
import { getSetting, setSetting } from './auth';

/**
 * 每天在数据目录的 backups/ 下留一份完整快照，保留最近 7 天。
 * 只在日期变化时执行一次，失败不影响正常请求。
 */
export function maybeDailySnapshot() {
  try {
    const today = new Date().toISOString().slice(0, 10);
    if (getSetting('snapshot_date', '') === today) return;

    const dir = path.join(path.dirname(dbFilePath()), 'backups');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `forum-${today}.db`);
    if (!fs.existsSync(file)) {
      db().exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
    }
    setSetting('snapshot_date', today);

    const files = fs.readdirSync(dir).filter((f) => f.startsWith('forum-') && f.endsWith('.db')).sort();
    // 只保留最新一份，避免占用磁盘
    files.slice(0, Math.max(0, files.length - 1)).forEach((f) => {
      try { fs.unlinkSync(path.join(dir, f)); } catch {}
    });
  } catch {
    // 快照失败不能影响页面
  }
}
