import { useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { compareCategories, summarizeByCategory } from '../../lib/aggregate';
import { formatYen } from '../../lib/format';
import { TYPE_LABEL } from '../../lib/transactionType';
import type { CollapsedParents } from '../../lib/useCollapsedParents';
import { useStickyState } from '../../lib/useStickyState';
import { amountAxis, monthlyAmounts, recordedMonths } from '../../lib/yearly';
import type { KakeiboRecord, TransactionType } from '../../types';
import CategoryCompareList from '../CategoryCompareList';
import TypeToggle from '../TypeToggle';
import { useMonthTicks } from './useMonthTicks';

// 折れ線の色。比較元 = 青、比較先 = 灰色
const COLOR_A = '#2563eb';
const COLOR_B = '#9ca3af';

/** 折れ線の凡例の印。線と同じ見た目（選んだ年 = 実線、比べる相手 = 破線。点の丸は破線にしない） */
function LineMark({ color, dashed = false }: { color: string; dashed?: boolean }) {
  return (
    <svg aria-hidden="true" width="28" height="10" viewBox="0 0 28 10" className="shrink-0">
      <line x1="0" y1="5" x2="28" y2="5" stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '5 3' : undefined} />
      <circle cx="14" cy="5" r="3" fill="#fff" stroke={color} strokeWidth="2" />
    </svg>
  );
}

interface Props {
  /** 比較元の年（表示中の年） */
  year: number;
  /** 比較先の年 */
  otherYear: number;
  /** 比較元の年の明細（使用者で絞り込み済み） */
  records: KakeiboRecord[];
  /** 比較先の年の明細（使用者で絞り込み済み） */
  otherRecords: KakeiboRecord[];
  /** 親ごとの子の開閉 */
  collapse: CollapsedParents;
}

/** 比較: 2つの年を比べる（年は画面の1行目の YearComparePicker で選ぶ。収支の比較は年間の帯に出る） */
export default function YearCompare({ year, otherYear, records, otherRecords, collapse }: Props) {
  // 支出/収入は、月次タブへ行って戻っても保つ
  const [type, setType] = useStickyState<TransactionType>('yearly.compare.type', 'expense');
  const { monthTicks, onResize } = useMonthTicks();

  const labelA = `${year}年`;
  const labelB = `${otherYear}年`;
  const typeLabel = TYPE_LABEL[type];

  // 月ごとの金額（収入/支出の切り替えに連動）。
  // 記録の無い月（種別を問わず明細が1件も無い月。推移の表が「-」にする月と同じ判定）は null にして、点も線も描かない
  const monthlyCompare = useMemo(() => {
    const a = monthlyAmounts(records, type);
    const b = monthlyAmounts(otherRecords, type);
    const hasA = recordedMonths(records);
    const hasB = recordedMonths(otherRecords);
    return a.map((amount, i) => ({
      name: `${i + 1}月`,
      a: hasA.includes(i + 1) ? amount : null,
      b: hasB.includes(i + 1) ? b[i] : null,
    }));
  }, [records, otherRecords, type]);
  // グラフの縦軸: 2つの年のいちばん大きい月に合わせる（記録の無い月は 0 として数える）
  const axis = useMemo(
    () => amountAxis(Math.max(0, ...monthlyCompare.flatMap(m => [m.a ?? 0, m.b ?? 0]))),
    [monthlyCompare],
  );

  // 記録の無い年（記録のある月が 0。推移の表が「-」にする判定と同じ）は、一覧のその年の列と差を「-」にする
  const hasA = useMemo(() => recordedMonths(records).length > 0, [records]);
  const hasB = useMemo(() => recordedMonths(otherRecords).length > 0, [otherRecords]);

  // カテゴリ別（差の絶対値の大きい順。親どうし、同じ親の子どうし）
  const groups = useMemo(
    () => compareCategories(summarizeByCategory(records, type), summarizeByCategory(otherRecords, type)),
    [records, otherRecords, type],
  );

  return (
    <div className="space-y-4">
      <TypeToggle value={type} onChange={setType} />

      {groups.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-5">
          <p className="text-center text-gray-500 py-4">どちらの年にも{typeLabel}の記録がありません</p>
        </div>
      ) : (
        <>
          {/* 月ごとの推移（2年を重ねる） */}
          <div className="bg-white rounded-lg shadow p-3 sm:p-5">
            <h3 className="text-base font-bold text-gray-800 mb-3">月ごとの{typeLabel}</h3>
            <ResponsiveContainer width="100%" height={300} onResize={onResize} className="overflow-hidden">
              <LineChart data={monthlyCompare} margin={{ top: 5, left: 0, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} ticks={monthTicks} interval={0} />
                <YAxis width={axis.width} ticks={axis.ticks} domain={axis.domain} interval={0} tickFormatter={axis.tickFormatter} tick={{ fontSize: 11 }} />
                {/* 記録の無い月の年は、ツールチップに出さない */}
                <Tooltip
                  content={({ active, label }) => {
                    const at = active ? monthlyCompare.find(m => m.name === label) : undefined;
                    if (!at) return null;
                    return (
                      <div className="rounded border border-gray-200 bg-white px-3 py-2 text-xs shadow">
                        <p className="mb-1 font-bold text-gray-800">{at.name}</p>
                        {at.a !== null && (
                          <p className="flex items-center justify-between gap-4 text-gray-900">
                            <span className="inline-flex items-center gap-1.5"><LineMark color={COLOR_A} />{labelA}</span>
                            <span>{formatYen(at.a)}</span>
                          </p>
                        )}
                        {at.b !== null && (
                          <p className="flex items-center justify-between gap-4 text-gray-600">
                            <span className="inline-flex items-center gap-1.5"><LineMark color={COLOR_B} dashed />{labelB}</span>
                            <span>{formatYen(at.b)}</span>
                          </p>
                        )}
                      </div>
                    );
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: 12 }}
                  content={() => (
                    <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-gray-600">
                      <li className="inline-flex items-center gap-1.5"><LineMark color={COLOR_A} />{labelA}</li>
                      <li className="inline-flex items-center gap-1.5"><LineMark color={COLOR_B} dashed />{labelB}</li>
                    </ul>
                  )}
                />
                <Line type="monotone" dataKey="a" stroke={COLOR_A} strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="b" stroke={COLOR_B} strokeWidth={2.5} dot={{ r: 3, strokeDasharray: '' }} strokeDasharray="5 3" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-lg shadow p-3 sm:p-5">
            <h3 className="mb-2 text-base font-bold text-gray-800">カテゴリ別</h3>
            <CategoryCompareList
              groups={groups}
              labelA={labelA}
              labelB={labelB}
              type={type}
              collapse={collapse}
              hasA={hasA}
              hasB={hasB}
            />
          </div>
        </>
      )}
    </div>
  );
}
