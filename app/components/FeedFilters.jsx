'use client';

import { useRouter } from 'next/navigation';
import { SORTS, RANGES } from '@/lib/feed';
import { useToast } from './Feedback';

/**
 * 广场筛选：左边排序（最新 / 最热 / 同级），右边时间范围。
 * 状态全部放在地址栏，刷新和分享都能保持。
 */
export default function FeedFilters({ sort = 'latest', range = 'all', q = '', hasGrade = false }) {
  const router = useRouter();
  const toast = useToast();

  function go(nextSort, nextRange) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (nextSort && nextSort !== 'latest') params.set('sort', nextSort);
    if (nextRange && nextRange !== 'all') params.set('range', nextRange);
    const qs = params.toString();
    router.push(qs ? `/?${qs}` : '/');
  }

  function pickSort(key) {
    if (key === 'grade' && !hasGrade) {
      toast('先在个人中心填写年级，才能只看同级的帖子');
    }
    go(key, range);
  }

  return (
    <div className="feed-filters">
      <div className="feed-sorts" role="group" aria-label="排序方式">
        {SORTS.map((s) => (
          <button
            key={s.key}
            type="button"
            className={`feed-sort${sort === s.key ? ' on' : ''}`}
            aria-pressed={sort === s.key}
            onClick={() => pickSort(s.key)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <label className="feed-range">
        <span className="sr-only">查看时间范围</span>
        <select
          value={range}
          onChange={(e) => go(sort, e.target.value)}
          aria-label="查看时间范围"
        >
          {RANGES.map((r) => (
            <option key={r.key} value={r.key}>{r.label}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
