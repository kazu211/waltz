/**
 * 固定費（毎月くり返す収支）の判定。
 * 日付は yyyy-MM-dd の文字列のまま扱い、タイムゾーンの影響を受ける `new Date(文字列)` は使わない。
 */
import type { CreateRequest, FixedCost, KakeiboRecord, TransactionType } from '../types';
import { daysInMonth, recordsInMonth } from './aggregate';

const pad2 = (n: number) => String(n).padStart(2, '0');

/** その月に固定費を記録する日付（yyyy-MM-dd）。月の日数を超える日は月末にする */
export function fixedCostDate(fixedCost: Pick<FixedCost, 'day'>, year: number, month: number): string {
  const last = daysInMonth(year, month);
  const raw = Math.trunc(Number(fixedCost.day));
  const day = Number.isFinite(raw) ? Math.min(Math.max(raw, 1), last) : 1;
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/** 固定費からその月の明細を作る。amount は今回だけの金額（固定費の金額は変えない） */
export function fixedCostToRecord(fixedCost: FixedCost, year: number, month: number, amount: number): CreateRequest {
  return {
    date: fixedCostDate(fixedCost, year, month),
    type: fixedCost.type,
    parentCategory: fixedCost.parentCategory,
    childCategory: fixedCost.childCategory,
    storeName: fixedCost.storeName,
    persons: [...fixedCost.persons],
    amount,
    memo: fixedCost.memo,
  };
}

export interface FixedCostStatus {
  fixedCost: FixedCost;
  /** 対応付いたその月の明細。あれば入力済み */
  record?: KakeiboRecord;
  /** 未入力のとき、同じカテゴリでどの固定費にも対応付いていない明細（最初の1件） */
  similar?: KakeiboRecord;
}

type CategoryFields = Pick<FixedCost, 'type' | 'parentCategory' | 'childCategory'>;
const categoryKey = (v: CategoryFields) => [v.type, v.parentCategory, v.childCategory ?? ''].join('\u0000');
/** 使用者の顔ぶれ（並び順は無視） */
const personsKey = (persons: string[]) => persons.map(p => p.trim()).sort().join('\u0000');

/** 固定費を毎月の日付順（同じ日は登録順）に並べる */
export function sortFixedCosts(fixedCosts: FixedCost[]): FixedCost[] {
  return fixedCosts
    .map((fixedCost, index) => ({ fixedCost, index }))
    .sort((a, b) => a.fixedCost.day - b.fixedCost.day || a.index - b.index)
    .map(({ fixedCost }) => fixedCost);
}

/** 種別ごとの件数と合計（支出、収入の順）。0件の種別は含めない */
export function totalsByType(items: { type: TransactionType; amount: number }[]) {
  return (['expense', 'income'] as const)
    .map(type => {
      const list = items.filter(item => item.type === type);
      return { type, count: list.length, amount: list.reduce((sum, item) => sum + item.amount, 0) };
    })
    .filter(t => t.count > 0);
}

/**
 * 固定費ごとに、その月に入力済みかどうかを返す（並びは毎月の日付順）。
 * 種別・日付・金額・カテゴリ・使用者がすべて同じ明細があれば入力済み。明細1件は固定費1つだけに対応付ける。
 */
export function fixedCostStatuses(
  fixedCosts: FixedCost[],
  records: KakeiboRecord[],
  year: number,
  month: number,
): FixedCostStatus[] {
  const rest = recordsInMonth(records, year, month); // まだ対応付いていない明細
  const statuses = sortFixedCosts(fixedCosts).map((fixedCost): FixedCostStatus => {
    const date = fixedCostDate(fixedCost, year, month);
    const index = rest.findIndex(r =>
      r.date === date
      && r.amount === fixedCost.amount
      && categoryKey(r) === categoryKey(fixedCost)
      && personsKey(r.persons) === personsKey(fixedCost.persons));
    return index < 0 ? { fixedCost } : { fixedCost, record: rest.splice(index, 1)[0] };
  });
  // 似た明細は、すべての対応付けが終わってから残りの中で探す
  return statuses.map(s =>
    s.record ? s : { ...s, similar: rest.find(r => categoryKey(r) === categoryKey(s.fixedCost)) });
}
