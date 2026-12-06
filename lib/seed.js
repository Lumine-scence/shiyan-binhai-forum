import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { hashPassword } from '@/lib/auth';

// 幂等种子：只在首次运行时写入
function seeded() {
  const row = db().prepare("SELECT value FROM settings WHERE key = 'seeded'").get();
  return !!row;
}

// 全新站点：只创建站长自己的管理员账号（#0001），不再灌入任何示例同学、
// 帖子、榜单、投票、公告、活动、地标与私信
export function seed() {
  if (seeded()) return;
  const d = db();
  const now = Date.now();

  const exists = d.prepare('SELECT id FROM users WHERE number = 1').get();
  if (!exists) {
    // 初始密码优先取环境变量；没配置就随机生成，并只在服务端日志里打印一次
    const fromEnv = process.env.FORUM_ADMIN_PASSWORD || '';
    const initial = fromEnv || crypto.randomBytes(9).toString('base64url');
    d.prepare(`INSERT INTO users (number,nickname,password_hash,avatar_seed,role,created_at,last_seen)
      VALUES (?,?,?,?,?,?,?)`).run(
      1, '管理员', hashPassword(initial), 1, 'admin', now, now
    );
    if (!fromEnv) {
      console.log(`[seed] 已创建管理员 #0001，初始密码：${initial}（登录后请立即修改）`);
    }
  }

  d.prepare("INSERT OR REPLACE INTO settings (key,value) VALUES ('seeded', ?)")
    .run(JSON.stringify(Date.now()));
}
