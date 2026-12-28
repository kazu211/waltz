import { useMemo } from 'react';
import { useData } from '../contexts/data-context';
import { usePersonFilter } from '../contexts/person-filter-context';
import { useSelectedMonth } from '../contexts/selected-month-context';
import PersonSelect from '../components/PersonSelect';
import ViewTabs from '../components/ViewTabs';
import YearNav from '../components/YearNav';
import YearSummaryBar from '../components/yearly/YearSummaryBar';
import YearTrend from '../components/yearly/YearTrend';
import YearCompare from '../components/yearly/YearCompare';
import YearComparePicker from '../components/yearly/YearComparePicker';
import { useCompareYear } from '../components/yearly/useCompareYear';
import { recordsInYear, filterByPerson, monthlyTrend, summarize } from '../lib/aggregate';
import { useCollapsedParents } from '../lib/useCollapsedParents';
import { useStickyState } from '../lib/useStickyState';
import { recordedMonths } from '../lib/yearly';

type ViewId = 'trend' | 'compare';
const VIEWS: { id: ViewId; label: string }[] = [
  { id: 'trend', label: '推移' },
  { id: 'compare', label: '比較' },
];
const TABS_LABEL = '年次の表示';
const TABS_ID = 'yearly-view';

/** 年次タブ。年間の帯の下に「推移 / 比較」のどちらかを表示する */
export default function YearlyPage() {
  const { year } = useSelectedMonth();
  const { person } = usePersonFilter();
  const { records: allRecords, initialLoading: loading } = useData();
  // 選んだ表示は、月次タブへ行って戻っても保つ
  const [view, setView] = useStickyState<ViewId>('yearly.view', 'trend');
  const compare = useCompareYear(year);
  // 内訳・比較・年次で共通
  const collapse = useCollapsedParents();

  // 集計は保持している明細からブラウザ側で計算する（使用者の絞り込みも同じ経路）
  const yearRecords = useMemo(
    () => filterByPerson(recordsInYear(allRecords, year), person),
    [allRecords, year, person],
  );
  const months = useMemo(() => monthlyTrend(yearRecords), [yearRecords]);
  const recorded = useMemo(() => recordedMonths(yearRecords), [yearRecords]);
  const summary = useMemo(() => summarize(yearRecords), [yearRecords]);

  // 比較先の年（帯の比較先の数字と、比較の表示で使う）
  const otherRecords = useMemo(
    () => filterByPerson(recordsInYear(allRecords, compare.otherYear), person),
    [allRecords, compare.otherYear, person],
  );
  const otherSummary = useMemo(() => summarize(otherRecords), [otherRecords]);
  const otherRecordedCount = useMemo(() => recordedMonths(otherRecords).length, [otherRecords]);

  return (
    <div>
      {/* スマホは2行に固定（月次タブと同じ） */}
      <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center">
          {view === 'compare' ? <YearComparePicker {...compare} /> : <YearNav />}
        </div>
        <div className="flex items-center gap-2 md:flex-1">
          <PersonSelect />
          <ViewTabs
            tabs={VIEWS}
            value={view}
            onChange={setView}
            ariaLabel={TABS_LABEL}
            idBase={TABS_ID}
            className="flex-1 md:ml-auto md:flex-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">読み込み中...</div>
      ) : (
        <div className="space-y-4">
          <YearSummaryBar
            income={summary.income}
            expense={summary.expense}
            recordedMonthCount={recorded.length}
            compare={view === 'compare' ? {
              label: `${compare.otherYear}年`,
              income: otherSummary.income,
              expense: otherSummary.expense,
              recordedMonthCount: otherRecordedCount,
            } : undefined}
          />

          <div role="tabpanel" id={`${TABS_ID}-panel`} aria-labelledby={`${TABS_ID}-tab-${view}`}>
            {view === 'compare' ? (
              <YearCompare
                year={year}
                otherYear={compare.otherYear}
                records={yearRecords}
                otherRecords={otherRecords}
                collapse={collapse}
              />
            ) : yearRecords.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-5">
                <p className="text-center text-gray-500 py-8">
                  {year}年{person && `（${person}）`}の記録はありません
                </p>
              </div>
            ) : (
              <YearTrend
                year={year}
                months={months}
                yearRecords={yearRecords}
                recordedMonths={recorded}
                collapse={collapse}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
