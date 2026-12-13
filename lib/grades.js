// 年级选项：发帖时可选，用来做「同级」筛选
export const GRADES = ['初一', '初二', '初三', '高一', '高二', '高三'];

export function isGrade(v) {
  return GRADES.includes(String(v || ''));
}

export function cleanGrade(v) {
  return isGrade(v) ? String(v) : '';
}

// 班级：下拉用「1班」~「15班」，旧数据里的 6 / 二 / 二班 会自动归一
export const CLASSES = Array.from({ length: 15 }, (_, i) => `${i + 1}班`);

const CN_NUM = {
  一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
  十: 10, 十一: 11, 十二: 12, 十三: 13, 十四: 14, 十五: 15,
};

export function normalizeKlass(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  // 6 / 6班 / (6)班 / 六班 / （六）班
  const m = s.match(/^[（(]?\s*(\d{1,2})\s*[)）]?\s*班?$/);
  if (m) {
    const n = Number(m[1]);
    return n >= 1 && n <= 60 ? `${n}班` : s;
  }
  const c = s.match(/^[（(]?\s*([一二三四五六七八九十]{1,3})\s*[)）]?\s*班?$/);
  if (c && CN_NUM[c[1]]) return `${CN_NUM[c[1]]}班`;
  return s;
}

export function isKlass(v) {
  return CLASSES.includes(String(v || ''));
}
