/**
 * 親カテゴリの色。
 * カテゴリのマスター（useData() の categories）の並びで色を固定し、同じ親カテゴリはどの画面でも同じ色にする。
 */
import type { CategoryRecord } from '../types';

/**
 * カテゴリの色の並び（12色。月次の内訳・比較、年次のグラフで共通）。足りなければ先頭から繰り返す。
 * 収入の緑・支出の赤・操作の青とかぶる色は入れない。印（●・棒・■）だけに使い、文字には使わない
 */
const CATEGORY_COLORS = [
  '#8b5cf6', '#f59e0b', '#06b6d4', '#ec4899', '#84cc16', '#a16207',
  '#d946ef', '#f97316', '#14b8a6', '#0ea5e9', '#6366f1', '#a855f7',
];

/** マスターに無い親カテゴリの色（gray-400） */
const UNKNOWN_CATEGORY_COLOR = '#9ca3af';

// マスターの配列ごとに 親カテゴリ → 色 を覚えておく（配列が入れ替わったら作り直す）
const cache = new WeakMap<readonly CategoryRecord[], Map<string, string>>();

function colorMap(categories: readonly CategoryRecord[]): Map<string, string> {
  const cached = cache.get(categories);
  if (cached) return cached;
  const map = new Map<string, string>();
  // 色の順番は種別（支出・収入）ごとに数える。1つのグラフに出るのは片方の種別なので、色がかぶりにくい
  const counts: Record<string, number> = {};
  for (const c of categories) {
    if (map.has(c.parentCategory)) continue;
    const n = counts[c.type] ?? 0;
    counts[c.type] = n + 1;
    map.set(c.parentCategory, CATEGORY_COLORS[n % CATEGORY_COLORS.length]);
  }
  cache.set(categories, map);
  return map;
}

/**
 * 親カテゴリの色を返す。マスターに無い名前は灰色。
 * 支出と収入に同じ名前の親カテゴリがあるときは、マスターで先に出たほうの色になる。
 */
export function categoryColor(parentCategory: string, categories: readonly CategoryRecord[]): string {
  return colorMap(categories).get(parentCategory) ?? UNKNOWN_CATEGORY_COLOR;
}
