// 客户端/服务端通用：纯函数，不依赖任何 Node 内置模块
export function relTime(ts, nowTs = Date.now()) {
  const diff = Math.max(0, nowTs - ts);
  const m = Math.floor(diff / 60000);
  if (m < 1) return '刚刚';
  if (m < 60) return `${m} 分钟前`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} 小时前`;
  const d = Math.floor(h / 24);
  if (d === 1) return '昨天';
  if (d < 30) return `${d} 天前`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo} 个月前`;
  return `${Math.floor(mo / 12)} 年前`;
}

export function avatarColor(seed, number) {
  const palette = [
    'linear-gradient(140deg,#007436,#04331a)',
    'linear-gradient(140deg,#0ea5e9,#0369a1)',
    'linear-gradient(140deg,#14b8a6,#0f766e)',
    'linear-gradient(140deg,#f59e0b,#b45309)',
    'linear-gradient(140deg,#ec4899,#9d174d)',
    'linear-gradient(140deg,#8b5cf6,#5b21b6)',
    'linear-gradient(140deg,#22c55e,#15803d)',
    'linear-gradient(140deg,#ef4444,#991b1b)',
  ];
  const idx = Math.abs((seed || number || 1)) % palette.length;
  return palette[idx];
}

export function padNumber(n) {
  return `#${String(n).padStart(4, '0')}`;
}

export function formatDateTime(ts) {
  const d = new Date(ts);
  const pad = (v) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function countdown(ts, nowTs = Date.now()) {
  const diff = ts - nowTs;
  if (diff <= 0) return '已截止';
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (d > 0) return `${d} 天 ${h} 小时后截止`;
  if (h > 0) return `${h} 小时 ${m} 分后截止`;
  return `${m} 分钟后截止`;
}

// 兼容历史数据里存下的旧地址（动态段改成查询参数之前写入的通知）
export function normalizeHref(href) {
  const h = String(href || '');
  let m = h.match(/^\/t\/(\d+)(\?.*)?$/);
  if (m) return `/t?id=${m[1]}${m[2] || ''}`;
  m = h.match(/^\/u\/(\d+)(\?.*)?$/);
  if (m) return `/u?n=${m[1]}${m[2] || ''}`;
  m = h.match(/^\/boards\/(\d+)(\?.*)?$/);
  if (m) return `/boards/view?id=${m[1]}${m[2] || ''}`;
  return h || '/';
}
