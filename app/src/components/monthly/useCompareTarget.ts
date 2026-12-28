import { previousMonth } from '../../lib/aggregate';
import type { YearMonth } from '../../lib/monthly';
import { useStickyState } from '../../lib/useStickyState';

export interface CompareTargetState {
  /** 比較先の月 */
  otherYear: number;
  otherMonth: number;
  /** 比較先を選ぶ */
  pickOther: (year: number, month: number) => void;
  /**
   * 今の比較先を選んだものとして固定する（比較元を変える前に、次の比較元を渡して呼ぶ。変えた後も比較先が動かない）。
   * 次の比較元が今の比較先と同じ月なら、2つを入れ替える（比較先 = それまでの比較元）
   */
  keepOther: (nextYear: number, nextMonth: number) => void;
}

/**
 * 月次の比較の「比較先の月」。比較元は表示中の月（year, month）。
 * 選ぶまでは比較元の前月。選んだ月が比較元と重なったときも前月にする。
 * 値は useStickyState で保つので、月次の画面で1か所だけから呼ぶこと。
 */
export function useCompareTarget(year: number, month: number): CompareTargetState {
  const [picked, setPicked] = useStickyState<YearMonth | null>('monthly.compare.other', null);

  const prev = previousMonth(year, month);
  const usePicked = picked !== null && !(picked.year === year && picked.month === month);
  const otherYear = usePicked ? picked.year : prev.year;
  const otherMonth = usePicked ? picked.month : prev.month;

  return {
    otherYear,
    otherMonth,
    pickOther: (y, m) => {
      // 比較元と同じ年月は選べない。年を変えて重なったときは隣の月にずらす
      setPicked(y === year && m === month ? { year: y, month: m === 1 ? 2 : m - 1 } : { year: y, month: m });
    },
    keepOther: (nextYear, nextMonth) => {
      if (nextYear === otherYear && nextMonth === otherMonth) {
        setPicked({ year, month });
      } else {
        setPicked({ year: otherYear, month: otherMonth });
      }
    },
  };
}
