import { createContext, useContext } from 'react';

export interface SelectedMonthContextType {
  year: number;
  /** 1〜12 */
  month: number;
  setYearMonth: (year: number, month: number) => void;
}

export const SelectedMonthContext = createContext<SelectedMonthContextType | null>(null);

/** 表示中の年月。画面を移っても保たれる */
export function useSelectedMonth(): SelectedMonthContextType {
  const ctx = useContext(SelectedMonthContext);
  if (!ctx) throw new Error('useSelectedMonth must be used within SelectedMonthProvider');
  return ctx;
}
