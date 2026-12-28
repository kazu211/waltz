import { useData } from '../../contexts/data-context';
import { useSelectedMonth } from '../../contexts/selected-month-context';
import { jstDateParts } from '../../lib/date';
import { yearOptions } from '../../lib/yearOptions';
import { NavSelect } from '../navParts';
import type { CompareTargetState } from './useCompareTarget';

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

/**
 * 比べる2つの月を選ぶ（比較のとき、MonthNav の代わりに同じ位置へ出す）。
 * 左（比較元）は表示中の月（useSelectedMonth。MonthNav と同じ）、右（比較先）は任意の月。
 */
export default function MonthComparePicker({ target }: { target: CompareTargetState }) {
  const { year, month, setYearMonth } = useSelectedMonth();
  const { records } = useData();
  const today = jstDateParts();
  const { otherYear, otherMonth } = target;

  const yearsA = yearOptions(records, today.year, year);
  const yearsB = yearOptions(records, today.year, otherYear);

  // 比較元を変えても比較先は動かさない（比較先と同じ月にしたときだけ、2つを入れ替える）
  const pickSource = (y: number, m: number) => {
    target.keepOther(y, m);
    setYearMonth(y, m);
  };

  return (
    <div role="group" aria-label="比べる月" className="flex items-center gap-1.5">
      <span role="group" aria-label="比較元の月" className="flex items-center gap-0.5">
        <NavSelect aria-label="比較元の年" value={year} onChange={e => pickSource(Number(e.target.value), month)}>
          {yearsA.map(y => <option key={y} value={y}>{y}年</option>)}
        </NavSelect>
        <NavSelect aria-label="比較元の月" value={month} onChange={e => pickSource(year, Number(e.target.value))}>
          {MONTHS.map(m => <option key={m} value={m}>{m}月</option>)}
        </NavSelect>
      </span>
      <span className="text-xs text-gray-500">vs</span>
      <span role="group" aria-label="比較先の月" className="flex items-center gap-0.5">
        <NavSelect aria-label="比較先の年" value={otherYear} onChange={e => target.pickOther(Number(e.target.value), otherMonth)}>
          {yearsB.map(y => <option key={y} value={y}>{y}年</option>)}
        </NavSelect>
        <NavSelect aria-label="比較先の月" value={otherMonth} onChange={e => target.pickOther(otherYear, Number(e.target.value))}>
          {MONTHS.map(m => (
            <option key={m} value={m} disabled={otherYear === year && m === month}>{m}月</option>
          ))}
        </NavSelect>
      </span>
    </div>
  );
}
