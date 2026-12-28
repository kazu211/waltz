import { useData } from '../../contexts/data-context';
import { useSelectedMonth } from '../../contexts/selected-month-context';
import { jstDateParts } from '../../lib/date';
import { yearOptions } from '../../lib/yearOptions';
import { NavSelect } from '../navParts';
import type { CompareYearState } from './useCompareYear';

/**
 * 比べる2つの年を選ぶ（「比較」のとき、YearNav の代わりに同じ位置に出す）。
 * 比較元は表示中の年（useSelectedMonth() の year）、比較先は任意の年。
 */
export default function YearComparePicker({ otherYear, pickOther }: CompareYearState) {
  const { year, month, setYearMonth } = useSelectedMonth();
  const { records } = useData();
  const thisYear = jstDateParts().year;
  const yearsA = yearOptions(records, thisYear, year);
  const yearsB = yearOptions(records, thisYear, otherYear);

  const changeBase = (next: number) => {
    // 比較元を変えても、比較先はいま出ている年のままにする。
    // 比較元を今の比較先と同じ年にしたら、2つを入れ替える（比較先 = それまでの比較元）
    pickOther(next === otherYear ? year : otherYear);
    setYearMonth(next, month);
  };

  return (
    <div role="group" aria-label="比べる年" className="flex min-w-0 items-center gap-1.5">
      <NavSelect aria-label="比較元の年" value={year} onChange={e => changeBase(Number(e.target.value))}>
        {yearsA.map(y => <option key={y} value={y}>{y}年</option>)}
      </NavSelect>
      <span className="text-xs text-gray-500">vs</span>
      <NavSelect aria-label="比較先の年" value={otherYear} onChange={e => pickOther(Number(e.target.value))}>
        {yearsB.map(y => <option key={y} value={y} disabled={y === year}>{y}年</option>)}
      </NavSelect>
    </div>
  );
}
