/** 種別（支出・収入）の表示名と文字色 */
import type { TransactionType } from '../types';

export const TYPE_LABEL: Record<TransactionType, string> = {
  expense: '支出',
  income: '収入',
};

export const TYPE_TEXT_CLASS: Record<TransactionType, string> = {
  expense: 'text-red-600',
  income: 'text-green-700',
};

/** シートの手入力などで想定外の種別が入っていたら、支出として扱う（summarize と同じ） */
export const withKnownType = <T extends { type: TransactionType }>(item: T): T =>
  item.type === 'income' || item.type === 'expense' ? item : { ...item, type: 'expense' };
