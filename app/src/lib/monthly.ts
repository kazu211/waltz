/**
 * 月次タブの集計（純粋な関数だけ）。
 * 明細は「その月の分」に絞ってから渡す（recordsInMonth）。使用者の絞り込みも呼ぶ側で済ませる。
 */
import type { KakeiboRecord, TransactionType } from '../types';
import { catKey, type CategoryTree } from './category';

/** 検索用に、大文字小文字と全角半角の違いをならす */
export const normalize = (text: string) => text.normalize('NFKC').toLowerCase();

/** 明細に出てくる親子カテゴリのツリー（名前順） */
export function categoryTreeOf(records: KakeiboRecord[]): CategoryTree {
  const map = new Map<string, Set<string>>();
  for (const r of records) {
    if (!r.parentCategory) continue;
    if (!map.has(r.parentCategory)) map.set(r.parentCategory, new Set());
    map.get(r.parentCategory)!.add(r.childCategory ?? '');
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'ja'))
    .map(([parent, children]) => ({
      parent,
      children: [...children].sort((a, b) => a.localeCompare(b, 'ja')),
    }));
}

/** カテゴリ（選択キーの配列。空=すべて）と検索語（normalize 済み。空=絞り込まない）で明細を絞る */
export function filterRecords(records: KakeiboRecord[], catFilter: string[], keyword: string): KakeiboRecord[] {
  const set = catFilter.length > 0 ? new Set(catFilter) : null;
  return records.filter(r => {
    if (set && !set.has(catKey(r.parentCategory, r.childCategory ?? ''))) return false;
    if (keyword) {
      const fields = [r.storeName, r.memo, r.parentCategory, r.childCategory];
      if (!fields.some(v => normalize(v ?? '').includes(keyword))) return false;
    }
    return true;
  });
}

export interface ParentBreakdown {
  parent: string;
  amount: number;
  /** 子カテゴリ別（金額の大きい順） */
  children: { child: string; amount: number }[];
}

/** 親カテゴリ別の合計と、その中の子カテゴリ別の合計（どちらも金額の大きい順） */
export function breakdownByParent(records: KakeiboRecord[], type: TransactionType): ParentBreakdown[] {
  const map = new Map<string, { amount: number; children: Map<string, number> }>();
  for (const r of records) {
    if (r.type !== type) continue;
    let entry = map.get(r.parentCategory);
    if (!entry) {
      entry = { amount: 0, children: new Map() };
      map.set(r.parentCategory, entry);
    }
    entry.amount += r.amount;
    const child = r.childCategory ?? '';
    entry.children.set(child, (entry.children.get(child) ?? 0) + r.amount);
  }
  return [...map.entries()]
    .map(([parent, { amount, children }]) => ({
      parent,
      amount,
      children: [...children.entries()]
        .map(([child, a]) => ({ child, amount: a }))
        .sort((a, b) => b.amount - a.amount || a.child.localeCompare(b.child, 'ja')),
    }))
    .sort((a, b) => b.amount - a.amount || a.parent.localeCompare(b.parent, 'ja'));
}

export interface YearMonth { year: number; month: number }
