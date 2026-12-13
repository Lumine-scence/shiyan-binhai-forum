import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { maybeDailySnapshot } from '@/lib/backup';

// 幂等种子：只在首次运行时写入
function seeded() {
  const row = db().prepare("SELECT value FROM settings WHERE key = 'seeded'").get();
  return !!row;
}

// 首页轮播与校园实景的默认内容（表为空时才写，之后由管理员在后台维护）
const DEFAULT_BANNERS = [
  {
    tag: '校园名片',
    title: '欣荣道 80 号\n红砖与蓝天的正午',
    desc: '——门牌石前，毕业照的固定机位',
    cta_label: '看看校园',
    cta_href: '/campus',
    image: '/img/campus-gate.jpg',
    gradient: null,
  },
  {
    tag: '校园榜单',
    title: '年度最佳教师\n等你来投票',
    desc: '——为最想再上一节课的老师投一票',
    cta_label: '去投票',
    cta_href: '/boards',
    image: null,
    gradient: 'linear-gradient(120deg, #04331a 0%, #00602c 45%, #00843d 100%)',
  },
];

const DEFAULT_PHOTOS = [
  ['/img/campus-gate.jpg', '校门与门牌石'],
  ['/img/campus-district.jpg', '校门全景'],
  ['/img/campus-north-gate.jpg', '航拍校园'],
  ['/img/campus-lake.jpg', '校园水景'],
  ['/img/campus-motto.jpg', '中庭主题雕塑'],
  ['/img/campus-hall.jpg', '报告厅'],
  ['/img/campus-sports.jpg', '田径运动场'],
  ['/img/campus-life.jpg', '学生活动'],
  ['/img/campus-courts.jpg', '室外球场'],
  ['/img/campus-overview.jpg', '小剧场'],
  ['/img/campus-uniform.jpg', '校服'],
  ['/img/tianjin-shiyan.jpg', '天津市实验中学本部'],
];

function ensureDefaults(d, now) {
  const bannerCount = d.prepare('SELECT COUNT(*) AS c FROM banners').get()?.c || 0;
  if (bannerCount === 0) {
    const ins = d.prepare(`INSERT INTO banners (tag,title,desc,cta_label,cta_href,image,gradient,ord,created_at)
      VALUES (?,?,?,?,?,?,?,?,?)`);
    DEFAULT_BANNERS.forEach((b, i) => {
      ins.run(b.tag, b.title, b.desc, b.cta_label, b.cta_href, b.image, b.gradient, i, now);
    });
  }

  const photoCount = d.prepare('SELECT COUNT(*) AS c FROM campus_photos').get()?.c || 0;
  if (photoCount === 0) {
    const uid = d.prepare('SELECT id FROM users WHERE number = 1').get()?.id || null;
    const ins = d.prepare('INSERT INTO campus_photos (user_id,image_path,caption,created_at) VALUES (?,?,?,?)');
    DEFAULT_PHOTOS.forEach(([src, cap], i) => {
      ins.run(uid, src, cap, now - (DEFAULT_PHOTOS.length - i) * 60000);
    });
  }
}

// 全新站点：只创建站长自己的管理员账号（#0001），不再灌入任何示例同学、
// 帖子、榜单、投票、公告、活动、地标与私信
export function seed() {
  const d = db();
  const now = Date.now();
  ensureDefaults(d, now);
  maybeDailySnapshot();

  if (seeded()) return;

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
