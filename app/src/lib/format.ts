/**
 * 金額・率・増減の書き方（月次と年次で共通）。
 */

const MINUS = '\u2212';

const num = (n: number) => Math.abs(n).toLocaleString('ja-JP');

/** 1234 → "¥1,234"、-1234 → "−¥1,234" */
export function formatYen(n: number): string {
  return `${n < 0 ? MINUS : ''}¥${num(n)}`;
}

/** 符号つきの金額（+¥1,234 / −¥1,234 / ±¥0） */
export function formatSignedYen(n: number): string {
  if (n === 0) return '±¥0';
  return `${n > 0 ? '+' : MINUS}¥${num(n)}`;
}

/** 万円単位（168万 / 14.0万）。100万未満は小数1桁、1万未満は円のまま */
export function formatMan(n: number): string {
  const abs = Math.abs(n);
  if (abs < 10_000) return formatYen(n);
  const sign = n < 0 ? MINUS : '';
  if (abs < 1_000_000) return `${sign}${(abs / 10_000).toFixed(1)}万`;
  return `${sign}${Math.round(abs / 10_000).toLocaleString('ja-JP')}万`;
}

/** 貯蓄率（%。丸めない）。収入が無ければ null */
export function savingsRate(income: number, expense: number): number | null {
  return income > 0 ? ((income - expense) / income) * 100 : null;
}

/** "83.6%"（小数1桁）。null は "-" */
export function formatRate(rate: number | null): string {
  if (rate === null) return '-';
  const fixed = Math.abs(rate).toFixed(1);
  return `${rate < 0 && Number(fixed) !== 0 ? MINUS : ''}${fixed}%`;
}

/** 構成比 "44.2%"（小数1桁）。total が 0 なら "-" */
export function formatShare(amount: number, total: number): string {
  return total > 0 ? `${((amount / total) * 100).toFixed(1)}%` : '-';
}

/** 増減を符号で書く（+3,370 / −630 / ±0）。¥ は付けない */
export function formatDiff(diff: number): string {
  if (diff === 0) return '±0';
  return `${diff > 0 ? '+' : MINUS}${num(diff)}`;
}

/** 万円単位の増減（+153万 / −1.1万 / ±0）。1万未満は円（+9,500） */
export function formatDiffMan(diff: number): string {
  if (diff === 0) return '±0';
  const abs = Math.abs(diff);
  return `${diff > 0 ? '+' : MINUS}${abs < 10_000 ? num(abs) : formatMan(abs)}`;
}

/**
 * 収支・貯蓄率・月平均など、種別の色を付けない数字の文字色。
 * 値なしは灰色、マイナスは橙、それ以外は黒
 */
export function balanceColorClass(value: number | null): string {
  if (value === null) return 'text-gray-500';
  return value < 0 ? 'text-amber-700' : 'text-gray-900';
}

// 表示の toFixed(1) と同じ丸め方にする（Math.round だと端数でずれる）
const round1 = (n: number) => Math.sign(n) * Number(Math.abs(n).toFixed(1));

/**
 * 貯蓄率の差（pt。小数1桁）。表に出している小数1桁の値どうしの差にする（58.8 − 50.9 = 7.9）。
 * どちらかが値なしなら null
 */
export function rateDiff(a: number | null, b: number | null): number | null {
  if (a === null || b === null) return null;
  const diff = round1(round1(a) - round1(b));
  return diff === 0 ? 0 : diff; // -0 を 0 にする
}

/** 貯蓄率の差の表記（+7.9pt / −1.2pt / ±0pt）。null は "-" */
export function formatRateDiff(diff: number | null): string {
  if (diff === null) return '-';
  if (diff === 0) return '±0pt';
  return `${diff > 0 ? '+' : MINUS}${Math.abs(diff).toFixed(1)}pt`;
}
