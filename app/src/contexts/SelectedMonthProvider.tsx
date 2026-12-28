import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { jstDateParts } from '../lib/date';
import { SelectedMonthContext, type SelectedMonthContextType } from './selected-month-context';

/**
 * 表示中の年月をアプリ全体で1つだけ持つ。
 * 初期値は今日（JST）の年月。再読み込みすると今月に戻る。
 */
export default function SelectedMonthProvider({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState(() => {
    const { year, month } = jstDateParts();
    return { year, month };
  });

  const setYearMonth = useCallback((year: number, month: number) => {
    if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return;
    setSelected(prev => (prev.year === year && prev.month === month ? prev : { year, month }));
  }, []);

  const value = useMemo<SelectedMonthContextType>(
    () => ({ year: selected.year, month: selected.month, setYearMonth }),
    [selected, setYearMonth],
  );

  return <SelectedMonthContext.Provider value={value}>{children}</SelectedMonthContext.Provider>;
}
