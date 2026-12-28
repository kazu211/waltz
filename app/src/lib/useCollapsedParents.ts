import { useMemo } from 'react';
import type { TransactionType } from '../types';
import { useStickyState } from './useStickyState';

/** 親カテゴリごとの子の開閉。閉じた親だけを覚える（初期は全部開いている） */
export interface CollapsedParents {
  /** その親が閉じているか */
  isCollapsed(type: TransactionType, parent: string): boolean;
  /** その親の開閉を切り替える */
  toggle(type: TransactionType, parent: string): void;
}

const EMPTY: readonly string[] = [];

/** 支出と収入の同名の親を分けるため、種別と親の名前をつないだものを覚える */
const keyOf = (type: TransactionType, parent: string) => `${type}\u0000${parent}`;

/**
 * 閉じた親カテゴリの組。月次・年次の4つの一覧で共通。
 * タブ（月次・年次・設定）を移っても残り、ページを読み込み直すと全部開く（useStickyState）。
 * ページ（MonthlyPage / YearlyPage）で1回だけ呼び、子の部品には props で渡す
 * （同じ key を同時に2か所で使うと、片方の変更がもう片方に伝わらない）。
 */
export function useCollapsedParents(): CollapsedParents {
  const [collapsed, setCollapsed] = useStickyState<readonly string[]>('category.collapsed', EMPTY);
  return useMemo(() => ({
    isCollapsed: (type, parent) => collapsed.includes(keyOf(type, parent)),
    toggle: (type, parent) => {
      const key = keyOf(type, parent);
      setCollapsed(collapsed.includes(key) ? collapsed.filter(k => k !== key) : [...collapsed, key]);
    },
  }), [collapsed, setCollapsed]);
}
