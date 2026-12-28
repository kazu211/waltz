import { useMemo, useState } from 'react';
import { useData } from '../contexts/data-context';
import { usePersonFilter } from '../contexts/person-filter-context';
import { useSelectedMonth } from '../contexts/selected-month-context';
import MonthNav from '../components/MonthNav';
import PersonSelect from '../components/PersonSelect';
import FixedCostBulkModal from '../components/FixedCostBulkModal';
import ViewTabs from '../components/ViewTabs';
import SummaryBar from '../components/monthly/SummaryBar';
import RecordList from '../components/monthly/RecordList';
import CategoryBreakdown from '../components/monthly/CategoryBreakdown';
import MonthCompare from '../components/monthly/MonthCompare';
import MonthComparePicker from '../components/monthly/MonthComparePicker';
import { useCompareTarget } from '../components/monthly/useCompareTarget';
import { filterByPerson, recordsInMonth, summarize } from '../lib/aggregate';
import { catKey } from '../lib/category';
import { jstDateParts } from '../lib/date';
import { fixedCostStatuses, totalsByType } from '../lib/fixedCost';
import { formatYen } from '../lib/format';
import { categoryTreeOf } from '../lib/monthly';
import { TYPE_LABEL } from '../lib/transactionType';
import { useCollapsedParents } from '../lib/useCollapsedParents';
import { useStickyState } from '../lib/useStickyState';
import type { TransactionType } from '../types';

type View = 'list' | 'breakdown' | 'compare';

const VIEW_LABEL = '月次の表示';
const VIEW_ID = 'monthly-view';
const VIEWS: { id: View; label: string }[] = [
  { id: 'list', label: '明細' },
  { id: 'breakdown', label: '内訳' },
  { id: 'compare', label: '比較' },
];

/** 月次タブ: 収支の帯 + 明細 / 内訳 / 比較 のうち選んだ1つ */
export default function MonthlyPage() {
  const today = jstDateParts();
  const { year, month } = useSelectedMonth();
  const { person } = usePersonFilter();
  const { records: allRecords, fixedCosts, initialLoading: loading } = useData();

  const [view, setView] = useStickyState<View>('monthly.view', 'list');
  const [type, setType] = useStickyState<TransactionType>('monthly.type', 'expense'); // 内訳と比較で共通
  const collapse = useCollapsedParents(); // 内訳・比較・年次で共通
  const [catFilter, setCatFilter] = useState<string[]>([]); // 空=すべて
  const [query, setQuery] = useState('');
  const [bulkOpen, setBulkOpen] = useState(false);
  const compareTarget = useCompareTarget(year, month);

  // 月を切り替えたら検索とカテゴリの絞り込みを解除する（使用者は保つ）
  const ym = `${year}-${month}`;
  const [shownYm, setShownYm] = useState(ym);
  if (shownYm !== ym) {
    setShownYm(ym);
    setCatFilter([]);
    setQuery('');
  }

  // 表示中の月が今月以降か
  const isCurrentOrLater = year * 12 + month >= today.year * 12 + today.month;

  // その月の全明細（固定費の入力状況はこれで判定）と、使用者で絞り込んだ明細
  const monthRecords = useMemo(() => recordsInMonth(allRecords, year, month), [allRecords, year, month]);
  const records = useMemo(() => filterByPerson(monthRecords, person), [monthRecords, person]);
  const summary = summarize(records);

  // 比較先の月の明細と集計（月全体どうし）。帯とカテゴリ別の比較で使う
  const { otherYear, otherMonth } = compareTarget;
  const otherRecords = useMemo(
    () => filterByPerson(recordsInMonth(allRecords, otherYear, otherMonth), person),
    [allRecords, otherYear, otherMonth, person],
  );
  const otherSummary = summarize(otherRecords);
  // 月の名前: 2つの月の年が違うときだけ年（下2桁）を付ける
  const nameOf = (y: number, m: number) => (year !== otherYear ? `${String(y).slice(2)}年${m}月` : `${m}月`);
  const labelA = nameOf(year, month);
  const labelB = nameOf(otherYear, otherMonth);

  // 固定費の入力状況
  const fixedStatuses = useMemo(
    () => fixedCostStatuses(fixedCosts, monthRecords, year, month),
    [fixedCosts, monthRecords, year, month],
  );
  const pendingFixed = fixedStatuses.filter(s => !s.record);
  const pendingTotals = totalsByType(pendingFixed.map(s => s.fixedCost));
  // 未入力の合計。支出だけなら金額だけ、収入があれば種別の名前を付ける
  // 狭い画面では区切りごとに折り返す（1つの金額の途中では折り返さない）
  const pendingAmounts = pendingTotals.length === 1 && pendingTotals[0].type === 'expense'
    ? [formatYen(pendingTotals[0].amount)]
    : pendingTotals.map((t, i) =>
      `${TYPE_LABEL[t.type]} ${formatYen(t.amount)}${i < pendingTotals.length - 1 ? '・' : ''}`);

  // 内訳の親の行を押したとき: 明細の表示に切り替え、その親カテゴリで絞る
  const showRecordsOf = (parent: string) => {
    const node = categoryTreeOf(records).find(t => t.parent === parent);
    if (!node) return;
    setCatFilter(node.children.map(c => catKey(parent, c)));
    setQuery('');
    setView('list');
    // 絞り込んだ明細を先頭から見せ、フォーカスも選んだ表示のタブへ移す（描き直しの後に行う）
    setTimeout(() => {
      document.getElementById(`${VIEW_ID}-tab-list`)?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }, 0);
  };

  return (
    <div>
      {/* 期間・使用者・表示の切り替え。スマホは2行に固定（年次タブと同じ） */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between mb-4">
        <div className="flex min-w-0 items-center">
          {view === 'compare' ? <MonthComparePicker target={compareTarget} /> : <MonthNav />}
        </div>
        <div className="flex items-center gap-2 md:flex-1">
          <PersonSelect />
          <ViewTabs
            tabs={VIEWS}
            value={view}
            onChange={setView}
            ariaLabel={VIEW_LABEL}
            idBase={VIEW_ID}
            className="flex-1 md:flex-none md:ml-auto"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">読み込み中...</div>
      ) : (
        <>
          <SummaryBar
            income={summary.income}
            expense={summary.expense}
            compare={view === 'compare'
              ? { label: labelB, income: otherSummary.income, expense: otherSummary.expense }
              : undefined}
          />

          {/* 今月以降の固定費に未入力があるときの案内（入力なので明細のときだけ） */}
          {view === 'list' && isCurrentOrLater && pendingFixed.length > 0 && (
            <div className="flex items-center justify-between gap-3 bg-white border border-gray-200 rounded-lg px-4 py-2 mb-4">
              <p className="min-w-0 text-sm font-medium text-gray-800">
                固定費 {pendingFixed.length}件 未入力{' '}
                {pendingAmounts.map((amount, i) => (
                  <span key={i} className="whitespace-nowrap">{amount}</span>
                ))}
              </p>
              <button
                type="button"
                onClick={() => setBulkOpen(true)}
                className="shrink-0 px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                まとめて入力
              </button>
            </div>
          )}

          <div role="tabpanel" id={`${VIEW_ID}-panel`} aria-labelledby={`${VIEW_ID}-tab-${view}`}>
            {view === 'list' ? (
              <RecordList
                records={records}
                month={month}
                catFilter={catFilter}
                onCatFilterChange={setCatFilter}
                query={query}
                onQueryChange={setQuery}
              />
            ) : view === 'breakdown' ? (
              <CategoryBreakdown
                records={records}
                type={type}
                onTypeChange={setType}
                collapse={collapse}
                onShowRecords={showRecordsOf}
              />
            ) : (
              <MonthCompare
                records={records}
                otherRecords={otherRecords}
                labelA={labelA}
                labelB={labelB}
                type={type}
                onTypeChange={setType}
                collapse={collapse}
              />
            )}
          </div>
        </>
      )}

      {/* 固定費のまとめて入力 */}
      {bulkOpen && (
        <FixedCostBulkModal
          year={year}
          month={month}
          onClose={() => setBulkOpen(false)}
        />
      )}
    </div>
  );
}
