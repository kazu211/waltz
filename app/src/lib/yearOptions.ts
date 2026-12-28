import type { KakeiboRecord } from '../types';

/**
 * 年のプルダウンの選択肢（昇順）。
 * 明細にある最も古い年 〜 今年の翌年。表示中の年は範囲の外でも必ず含める。
 */
export function yearOptions(records: KakeiboRecord[], thisYear: number, selectedYear: number): number[] {
  let first = Math.min(thisYear, selectedYear);
  for (const r of records) {
    const y = Number(r.date.slice(0, 4));
    if (Number.isInteger(y) && y > 0 && y < first) first = y;
  }
  const last = Math.max(thisYear + 1, selectedYear);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}
