// 首页信息流：排序与时间范围的公共定义（服务端与客户端共用）

export const SORTS = [
  { key: 'latest', label: '最新' },
  { key: 'hot', label: '最热' },
  { key: 'grade', label: '同级' },
];

export const RANGES = [
  { key: 'all', label: '全部时间' },
  { key: 'today', label: '今天' },
  { key: '3d', label: '近 3 天' },
  { key: '7d', label: '近 7 天' },
  { key: '30d', label: '近 30 天' },
];

export function resolveSort(v) {
  return v === 'hot' || v === 'grade' ? v : 'latest';
}

export function resolveRange(v) {
  return RANGES.some((r) => r.key === v) ? v : 'all';
}

// 时间范围起点：今天按北京时间自然日，其余按滚动天数
export function rangeSince(range) {
  const now = Date.now();
  if (range === 'today') {
    const offset = 8 * 3600e3;
    return Math.floor((now + offset) / 86400e3) * 86400e3 - offset;
  }
  if (range === '3d') return now - 3 * 86400e3;
  if (range === '7d') return now - 7 * 86400e3;
  if (range === '30d') return now - 30 * 86400e3;
  return 0;
}

export function rangeLabel(key) {
  return RANGES.find((r) => r.key === key)?.label || '全部时间';
}
