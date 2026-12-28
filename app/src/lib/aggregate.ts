/**
 * 明細の集計。
 * アプリ起動時に取得した全明細から、各画面の集計をブラウザ側で計算する。
 */
import type { KakeiboRecord, TransactionType, CategorySummaryItem, MonthlyTrendItem } from '../types';
import { catKey } from './category';
import { monthOf } from './date';

const monthPrefix = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}-`;

export function recordsInMonth(records: KakeiboRecord[], year: number, month: number): KakeiboRecord[] {
  const prefix = monthPrefix(year, month);
  return records.filter(r => r.date.startsWith(prefix));
}

export function recordsInYear(records: KakeiboRecord[], year: number): KakeiboRecord[] {
  const prefix = `${year}-`;
  return records.filter(r => r.date.startsWith(prefix));
}

/** 使用者で絞り込む（空文字なら全員） */
export function filterByPerson(records: KakeiboRecord[], person: string): KakeiboRecord[] {
  return person ? records.filter(r => r.persons.includes(person)) : records;
}

export function summarize(records: KakeiboRecord[]): { income: number; expense: number; balance: number } {
  let income = 0;
  let expense = 0;
  for (const r of records) {
    if (r.type === 'income') income += r.amount;
    else expense += r.amount;
  }
  return { income, expense, balance: income - expense };
}

/** 親/子カテゴリ別の合計（金額の降順） */
export function summarizeByCategory(records: KakeiboRecord[], type: TransactionType): CategorySummaryItem[] {
  const map: Record<string, CategorySummaryItem> = {};
  for (const r of records) {
    if (r.type !== type) continue;
    const key = catKey(r.parentCategory, r.childCategory);
    if (!map[key]) map[key] = { parentCategory: r.parentCategory, childCategory: r.childCategory, amount: 0 };
    map[key].amount += r.amount;
  }
  return Object.values(map).sort((a, b) => b.amount - a.amount);
}

/** 1年分の明細から12ヶ月の収支推移を作る */
export function monthlyTrend(yearRecords: KakeiboRecord[]): MonthlyTrendItem[] {
  return Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    return { month, ...summarize(yearRecords.filter(r => monthOf(r.date) === month)) };
  });
}

/** その月の日数（うるう年を考慮） */
export function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return leap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** 前月の年と月 */
export function previousMonth(year: number, month: number): { year: number; month: number } {
  return month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
}

/** 子カテゴリ名が空の行の表示名 */
export const NO_CHILD_LABEL = '（子カテゴリなし）';

/** 名前のある子カテゴリが1つでもあるか。false の親（「（子カテゴリなし）」の行だけ）は開閉させない */
export const hasNamedChildren = (names: readonly string[]) => names.some(n => !!n);

export interface CategoryCompareItem {
  /** カテゴリ名（親の行は親カテゴリ、子の行は子カテゴリ） */
  name: string;
  /** 選んだ期間の金額 */
  a: number;
  /** 比べる相手の金額 */
  b: number;
}

/** 親カテゴリの行（a・b は親の合計）と、その子カテゴリの行 */
export interface CategoryCompareGroup extends CategoryCompareItem {
  children: CategoryCompareItem[];
}

/**
 * 2つの期間（月どうし・年どうし）のカテゴリ別合計を突き合わせ、親カテゴリごとにまとめる。
 * 並びは「差の絶対値の大きい順」。親どうし、同じ親の子どうしに同じ規則で効く。
 * 差が同じなら a の金額の大きい順 → b の金額の大きい順 → 名前順。
 */
export function compareCategories(
  categoriesA: CategorySummaryItem[],
  categoriesB: CategorySummaryItem[],
): CategoryCompareGroup[] {
  const groups = new Map<string, CategoryCompareGroup>();
  const add = (categories: CategorySummaryItem[], key: 'a' | 'b') => {
    for (const c of categories) {
      let group = groups.get(c.parentCategory);
      if (!group) {
        group = { name: c.parentCategory, a: 0, b: 0, children: [] };
        groups.set(c.parentCategory, group);
      }
      let child = group.children.find(x => x.name === c.childCategory);
      if (!child) {
        child = { name: c.childCategory, a: 0, b: 0 };
        group.children.push(child);
      }
      group[key] += c.amount;
      child[key] += c.amount;
    }
  };
  add(categoriesA, 'a');
  add(categoriesB, 'b');

  const byAmount = (x: CategoryCompareItem, y: CategoryCompareItem) =>
    (y.a - x.a) || (y.b - x.b) || x.name.localeCompare(y.name, 'ja');
  const diff = (item: CategoryCompareItem) => Math.abs(item.a - item.b);
  const order = (x: CategoryCompareItem, y: CategoryCompareItem) => (diff(y) - diff(x)) || byAmount(x, y);
  const out = [...groups.values()].sort(order);
  for (const g of out) g.children.sort(order);
  return out;
}
