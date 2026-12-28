import { useMemo } from 'react';
import { useData } from '../contexts/data-context';
import { useSelectedMonth } from '../contexts/selected-month-context';
import { jstDateParts } from '../lib/date';
import { yearOptions } from '../lib/yearOptions';
import { ArrowButton, NavSelect } from './navParts';

/**
 * 表示中の年を切り替える（前の年 / 年 / 次の年）。
 * 年は useSelectedMonth() の year。月は変えないので、月次タブへ戻ると同じ月の別の年になる。
 */
export default function YearNav() {
  const { year, month, setYearMonth } = useSelectedMonth();
  const { records } = useData();
  const thisYear = jstDateParts().year;

  const years = useMemo(() => yearOptions(records, thisYear, year), [records, thisYear, year]);

  return (
    <div role="group" aria-label="表示する年" className="flex min-w-0 items-center gap-0.5">
      <ArrowButton direction="left" label="前の年" onClick={() => setYearMonth(year - 1, month)} />
      <NavSelect
        aria-label="年"
        value={year}
        onChange={e => setYearMonth(Number(e.target.value), month)}
      >
        {years.map(y => (
          <option key={y} value={y}>{y}年</option>
        ))}
      </NavSelect>
      <ArrowButton direction="right" label="次の年" onClick={() => setYearMonth(year + 1, month)} />
    </div>
  );
}
