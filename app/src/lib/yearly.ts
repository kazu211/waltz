/**
 * 年次タブの集計と、グラフの縦軸の計算。
 */
import type { KakeiboRecord, TransactionType } from '../types';
import { monthOf } from './date';
import { formatYen } from './format';

/** グラフの縦軸（金額）の目盛り・範囲・幅・文字 */
export interface AmountAxis {
  /** 0 から上端まで */
  ticks: number[];
  /** [0, 上端] */
  domain: [number, number];
  width: 44 | 52;
  tickFormatter: (v: unknown) => string;
}

/** 目盛りの数（0 を除く）の上限 */
const MAX_AXIS_STEPS = 5;

/**
 * きりのよい刻み: ceil(max / 刻み) <= 5 を満たす最小の 1・2・2.5・5 × 10ⁿ。
 * 整数だけで作る（2.5 × 10ⁿ は n >= 1 のときだけ。25 × 10ⁿ⁻¹ として計算する）
 */
function axisStep(max: number): number {
  for (let pow = 1; ; pow *= 10) {
    const candidates = pow >= 10 ? [pow, 2 * pow, 25 * (pow / 10), 5 * pow] : [pow, 2 * pow, 5 * pow];
    for (const step of candidates) {
      if (Math.ceil(max / step) <= MAX_AXIS_STEPS) return step;
    }
  }
}

/**
 * グラフの縦軸（金額）。目盛りは 0 から「きりのよい刻み × n」まで。max は描く値の最大。
 * 単位は軸ごとに1つ: 上端が1万以上なら万（例: 5万、0.25万、1,250万）、1万未満なら円（例: ¥2,000）。0 は「0」。
 * 幅は、目盛りの文字のいちばん長いものが5文字以下なら 44、6文字以上なら 52
 */
export function amountAxis(max: number): AmountAxis {
  const ticks = [0];
  if (Number.isFinite(max) && max > 0) {
    const step = axisStep(max);
    const count = Math.ceil(max / step);
    for (let i = 1; i <= count; i++) ticks.push(step * i);
  }
  const top = ticks[ticks.length - 1];
  const inMan = top >= 10000;
  const tickFormatter = (v: unknown): string => {
    const n = Number(v);
    if (n === 0) return '0';
    return inMan ? `${(n / 10000).toLocaleString('ja-JP', { maximumFractionDigits: 2 })}万` : formatYen(n);
  };
  const longest = Math.max(...ticks.map(t => tickFormatter(t).length));
  return { ticks, domain: [0, top], width: longest <= 5 ? 44 : 52, tickFormatter };
}

/** 1年分の明細のうち、記録のある月（1〜12）の昇順 */
export function recordedMonths(yearRecords: KakeiboRecord[]): number[] {
  const set = new Set<number>();
  for (const r of yearRecords) {
    const m = monthOf(r.date);
    if (m >= 1 && m <= 12) set.add(m);
  }
  return [...set].sort((a, b) => a - b);
}

/** 月平均（記録のある月数で割る）。記録が無ければ null */
export function monthlyAverage(amount: number, recordedMonthCount: number): number | null {
  return recordedMonthCount > 0 ? Math.round(amount / recordedMonthCount) : null;
}

/** 月ごとの合計（i 番目が i+1 月。長さ 12） */
export function monthlyAmounts(yearRecords: KakeiboRecord[], type: TransactionType): number[] {
  const out = new Array<number>(12).fill(0);
  for (const r of yearRecords) {
    if (r.type !== type) continue;
    const m = monthOf(r.date);
    if (m >= 1 && m <= 12) out[m - 1] += r.amount;
  }
  return out;
}

export interface CategoryMonthRow {
  /** 親カテゴリ名（parent を渡したときは子カテゴリ名） */
  name: string;
  /** 月ごとの金額（i 番目が i+1 月。長さ 12） */
  months: number[];
  total: number;
}

/**
 * カテゴリ × 月 の金額（年間の合計の降順。同額は名前順）。
 * parent を渡すと、その親カテゴリの子カテゴリ × 月 にする。
 */
export function categoryMonthMatrix(
  yearRecords: KakeiboRecord[],
  type: TransactionType,
  parent?: string,
): CategoryMonthRow[] {
  const map = new Map<string, CategoryMonthRow>();
  for (const r of yearRecords) {
    if (r.type !== type) continue;
    if (parent !== undefined && r.parentCategory !== parent) continue;
    const m = monthOf(r.date);
    if (m < 1 || m > 12) continue;
    const name = parent !== undefined ? r.childCategory : r.parentCategory;
    let row = map.get(name);
    if (!row) {
      row = { name, months: new Array<number>(12).fill(0), total: 0 };
      map.set(name, row);
    }
    row.months[m - 1] += r.amount;
    row.total += r.amount;
  }
  return [...map.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ja'));
}
