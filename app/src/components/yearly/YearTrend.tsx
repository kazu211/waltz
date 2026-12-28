import type { CollapsedParents } from '../../lib/useCollapsedParents';
import type { KakeiboRecord, MonthlyTrendItem } from '../../types';
import YearBalance from './YearBalance';
import YearCategory from './YearCategory';

interface Props {
  year: number;
  /** 12か月の収支 */
  months: MonthlyTrendItem[];
  /** 表示中の年の明細（使用者で絞り込み済み） */
  yearRecords: KakeiboRecord[];
  /** 記録のある月 */
  recordedMonths: number[];
  /** 親ごとの子の開閉 */
  collapse: CollapsedParents;
}

/** 推移: 収支（グラフと月別の表）と、カテゴリ別（グラフと金額の表）を縦に並べる */
export default function YearTrend({ year, months, yearRecords, recordedMonths, collapse }: Props) {
  return (
    <div className="space-y-4">
      <YearBalance year={year} months={months} recordedMonths={recordedMonths} />
      <YearCategory
        yearRecords={yearRecords}
        recordedMonthCount={recordedMonths.length}
        collapse={collapse}
      />
    </div>
  );
}
