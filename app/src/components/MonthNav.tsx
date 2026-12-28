import { useMemo } from 'react';
import { useData } from '../contexts/data-context';
import { useSelectedMonth } from '../contexts/selected-month-context';
import { jstDateParts } from '../lib/date';
import { yearOptions } from '../lib/yearOptions';
import { ArrowButton, NavSelect } from './navParts';

/**
 * 表示中の年月を切り替える（前の月 / 年 / 月 / 次の月）。
 * 年月は useSelectedMonth() が持ち、どの画面でも同じ月を指す。
 */
export default function MonthNav() {
  const { year, month, setYearMonth } = useSelectedMonth();
  const { records } = useData();
  const today = jstDateParts();

  const years = useMemo(() => yearOptions(records, today.year, year), [records, today.year, year]);

  const goPrev = () => (month === 1 ? setYearMonth(year - 1, 12) : setYearMonth(year, month - 1));
  const goNext = () => (month === 12 ? setYearMonth(year + 1, 1) : setYearMonth(year, month + 1));

  return (
    <div role="group" aria-label="表示する月" className="flex min-w-0 items-center gap-0.5">
      <ArrowButton direction="left" label="前の月" onClick={goPrev} />
      <NavSelect
        aria-label="年"
        value={year}
        onChange={e => setYearMonth(Number(e.target.value), month)}
      >
        {years.map(y => (
          <option key={y} value={y}>{y}年</option>
        ))}
      </NavSelect>
      <NavSelect
        aria-label="月"
        value={month}
        onChange={e => setYearMonth(year, Number(e.target.value))}
      >
        {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
          <option key={m} value={m}>{m}月</option>
        ))}
      </NavSelect>
      <ArrowButton direction="right" label="次の月" onClick={goNext} />
    </div>
  );
}
