import { useId, useMemo } from 'react';
import { useData } from '../../contexts/data-context';
import type { KakeiboRecord, TransactionType } from '../../types';
import { NO_CHILD_LABEL, hasNamedChildren } from '../../lib/aggregate';
import { categoryColor } from '../../lib/categoryColor';
import { formatShare, formatYen } from '../../lib/format';
import { breakdownByParent } from '../../lib/monthly';
import type { CollapsedParents } from '../../lib/useCollapsedParents';
import DisclosureMark from '../DisclosureMark';
import TypeToggle from '../TypeToggle';

interface Props {
  /** 表示中の月の明細（使用者で絞り込み済み。月全体） */
  records: KakeiboRecord[];
  type: TransactionType;
  onTypeChange: (type: TransactionType) => void;
  /** 親ごとの子の開閉（比較・年次と共通） */
  collapse: CollapsedParents;
  /** 親の行の金額の側を押したとき（明細の表示に移り、その親カテゴリで絞り込む） */
  onShowRecords: (parent: string) => void;
}

/**
 * 行の列。PC は1行に「名前 / 棒 / 金額 / % / ›」。スマホは1行目「名前・金額・%・›」、2行目に棒。
 * 親の行と子の行で同じ列にして、金額と % の位置をそろえる
 */
const COLS = 'grid grid-cols-[minmax(0,1fr)_auto_3rem_0.75rem] md:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_6.5rem_3rem_0.75rem] gap-x-2 md:gap-x-3';
const ROW = `${COLS} w-full items-center gap-y-1 text-sm`;
const FOCUS = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const AMOUNT = 'col-start-2 row-start-1 md:col-start-3 text-right whitespace-nowrap tabular-nums';
const PCT = 'col-start-3 row-start-1 md:col-start-4 text-right text-xs text-gray-600 whitespace-nowrap tabular-nums';
// スマホは子の行を 40px 字下げする。棒の長さの基準をそろえるため、親の行は右を 40px 空ける。PC は棒の列が全行で同じ幅
const BAR_CELL = 'col-span-full row-start-2 md:col-span-1 md:col-start-2 md:row-start-1 min-w-0 md:px-0';

/**
 * カテゴリ別の内訳。親カテゴリの行（金額の大きい順）と、そのすぐ下に子カテゴリの行。
 * 親の行は、名前の側を押すと子を開閉し、それより右（棒・金額・%・›）を押すと明細へ移る。
 * 名前のある子を持たない親は開閉せず、行全体が明細へ移る。
 * 構成比は親も子も、その種別の合計に対する割合。棒の縮尺は親も子も共通（親の最大額 = 100%）。
 */
export default function CategoryBreakdown({ records, type, onTypeChange, collapse, onShowRecords }: Props) {
  const { categories } = useData();
  const baseId = useId();

  const rows = useMemo(() => breakdownByParent(records, type), [records, type]);
  const total = rows.reduce((s, r) => s + r.amount, 0);
  const max = rows.length > 0 ? rows[0].amount : 0;
  const width = (amount: number) => `${max > 0 ? Math.max((amount / max) * 100, 1) : 0}%`;

  return (
    <div>
      <div className="mb-3">
        <TypeToggle value={type} onChange={onTypeChange} />
      </div>

      <div className="bg-white rounded-lg shadow p-4 min-w-0">
        <h3 className="mb-2 text-base font-bold text-gray-800">カテゴリ別</h3>

        {rows.length === 0 ? (
          <p className="py-4 text-center text-gray-500">データがありません</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {rows.map((row, i) => {
              const color = categoryColor(row.parent, categories);
              const expandable = hasNamedChildren(row.children.map(c => c.child));
              const open = expandable && !collapse.isCollapsed(type, row.parent);
              const childrenId = `${baseId}-${i}`;
              const name = (
                <>
                  <DisclosureMark state={expandable ? (open ? 'open' : 'closed') : 'none'} />
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span aria-hidden="true" className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                    <span className="truncate" title={row.parent}>{row.parent}</span>
                  </span>
                </>
              );
              return (
                <li key={row.parent}>
                  {/* 開閉と明細は兄弟のボタン（入れ子にしない）。開閉は名前の列に重ねる。Tab の順は 開閉 → 明細 */}
                  <div className={`relative ${COLS} text-sm`}>
                    {expandable && (
                      <button
                        type="button"
                        onClick={() => collapse.toggle(type, row.parent)}
                        aria-label={`${row.parent}の子カテゴリ`}
                        aria-expanded={open}
                        aria-controls={open ? childrenId : undefined}
                        className={`relative z-10 col-start-1 row-start-1 flex min-w-0 items-start self-stretch rounded-md md:rounded-r-none pt-2.5 text-left md:bg-white md:hover:bg-gray-50 ${FOCUS}`}
                      >
                        <span className="flex h-5 min-w-0 items-center font-medium text-gray-900">{name}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onShowRecords(row.parent)}
                      aria-label={`${row.parent} ${formatYen(row.amount)} ${formatShare(row.amount, total)} 明細を見る`}
                      className={`col-span-full row-start-1 grid grid-cols-subgrid items-center gap-y-1 rounded-md py-2.5 text-left transition-colors hover:bg-gray-50 ${FOCUS}`}
                    >
                      {!expandable && (
                        <span className="col-start-1 row-start-1 flex min-w-0 items-center font-medium text-gray-900">{name}</span>
                      )}
                      <span className={`${AMOUNT} font-bold text-gray-900`}>{formatYen(row.amount)}</span>
                      <span className={PCT}>{formatShare(row.amount, total)}</span>
                      <span aria-hidden="true" className="col-start-4 row-start-1 md:col-start-5 text-right text-gray-400">›</span>
                      <span aria-hidden="true" className={`${BAR_CELL} pr-10`}>
                        <span className="block h-2.5 rounded-sm" style={{ width: width(row.amount), backgroundColor: color }} />
                      </span>
                    </button>
                  </div>

                  {open && (
                    <ul id={childrenId} className="pb-1.5">
                      {row.children.map(c => {
                        const childName = c.child || NO_CHILD_LABEL;
                        return (
                          <li key={c.child} className={`${ROW} py-1.5`}>
                            <span className="col-start-1 row-start-1 min-w-0 truncate pl-10 text-gray-700" title={childName}>{childName}</span>
                            <span className={`${AMOUNT} text-gray-900`}>{formatYen(c.amount)}</span>
                            <span className={PCT}>{formatShare(c.amount, total)}</span>
                            <span aria-hidden="true" className={`${BAR_CELL} pl-10`}>
                              <span className="block h-1.5 rounded-sm opacity-50" style={{ width: width(c.amount), backgroundColor: color }} />
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
