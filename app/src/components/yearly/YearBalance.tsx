import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { useSelectedMonth } from '../../contexts/selected-month-context';
import { balanceColorClass, formatMan, formatRate, formatYen, savingsRate } from '../../lib/format';
import { amountAxis } from '../../lib/yearly';
import type { MonthlyTrendItem } from '../../types';
import { useMonthTicks } from './useMonthTicks';

interface Props {
  year: number;
  /** 12か月の収支 */
  months: MonthlyTrendItem[];
  /** 記録のある月 */
  recordedMonths: number[];
}

/** 金額のセル。スマホ幅は万円表記、それより広い幅は円 */
function Amount({ value }: { value: number }) {
  return (
    <>
      <span className="sm:hidden">{formatMan(value)}</span>
      <span className="hidden sm:inline">{formatYen(value)}</span>
    </>
  );
}

const INCOME_COLOR = '#10b981';
const EXPENSE_COLOR = '#ef4444';
const RATE_COLOR = '#374151';

/** 棒のツールチップ: その月の収入・支出・収支・貯蓄率 */
function TrendTooltip({ item }: { item: MonthlyTrendItem }) {
  const rate = savingsRate(item.income, item.expense);
  const row = 'flex justify-between gap-4';
  return (
    <div className="rounded border border-gray-200 bg-white px-3 py-2 text-xs shadow">
      <p className="mb-1 font-bold text-gray-800">{item.month}月</p>
      <p className={row}><span className="text-gray-600">収入</span><span className="text-green-700">{formatYen(item.income)}</span></p>
      <p className={row}><span className="text-gray-600">支出</span><span className="text-red-600">{formatYen(item.expense)}</span></p>
      <p className={row}><span className="text-gray-600">収支</span><span className={`font-medium ${balanceColorClass(item.balance)}`}>{formatYen(item.balance)}</span></p>
      <p className={row}><span className="text-gray-600">貯蓄率</span><span className={balanceColorClass(rate)}>{formatRate(rate)}</span></p>
    </div>
  );
}

/** 推移の収支: 「収支の推移」（月ごとの収入・支出の棒 + 貯蓄率の線）と「月別の収支」（表） */
export default function YearBalance({ year, months, recordedMonths }: Props) {
  const navigate = useNavigate();
  const { setYearMonth } = useSelectedMonth();
  const { monthTicks, onResize } = useMonthTicks();

  const chartData = months.map(m => ({
    name: `${m.month}月`,
    収入: m.income,
    支出: m.expense,
    // 収入が無い月は貯蓄率を出せないので null にして、点も線も描かない
    貯蓄率: savingsRate(m.income, m.expense),
  }));

  // 左の軸（金額）: 収入と支出のいちばん大きい月に合わせる
  const amountMax = Math.max(0, ...months.flatMap(m => [m.income, m.expense]));
  const axis = useMemo(() => amountAxis(amountMax), [amountMax]);

  const income = months.reduce((s, m) => s + m.income, 0);
  const expense = months.reduce((s, m) => s + m.expense, 0);
  const balance = income - expense;
  const totalRate = savingsRate(income, expense);

  const openMonth = (month: number) => {
    setYearMonth(year, month);
    navigate('/');
  };

  const th = 'px-2 sm:px-4 py-2.5 sm:py-3 font-medium text-gray-500';
  const td = 'px-2 sm:px-4 py-2.5 sm:py-3 text-right';

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg shadow p-3 sm:p-5">
        <h3 className="mb-3 text-base font-bold text-gray-800">収支の推移</h3>
        {/* overflow-hidden: 隠れているツールチップが前の位置に残っても、ページの幅を広げない */}
        <ResponsiveContainer width="100%" height={320} onResize={onResize} className="overflow-hidden">
          <ComposedChart data={chartData} margin={{ top: 5, left: 0, right: 0 }}>
            {/* 横線は左の軸（金額）の目盛りに合わせる。軸が2つあるので、どちらに合わせるかの指定が要る */}
            <CartesianGrid yAxisId="amount" strokeDasharray="3 3" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} ticks={monthTicks} interval={0} />
            <YAxis yAxisId="amount" width={axis.width} ticks={axis.ticks} domain={axis.domain} interval={0} tickFormatter={axis.tickFormatter} tick={{ fontSize: 11 }} />
            <YAxis yAxisId="rate" orientation="right" width={40} interval={0} tickFormatter={v => `${v}%`} tick={{ fontSize: 11 }} domain={[-20, 100]} />
            <Tooltip
              content={({ active, label }) => {
                const m = active ? months.find(x => `${x.month}月` === label) : undefined;
                return m ? <TrendTooltip item={m} /> : null;
              }}
            />
            <Bar yAxisId="amount" dataKey="収入" fill={INCOME_COLOR} radius={[4, 4, 0, 0]} maxBarSize={20} />
            <Bar yAxisId="amount" dataKey="支出" fill={EXPENSE_COLOR} radius={[4, 4, 0, 0]} maxBarSize={20} />
            <Line yAxisId="rate" type="monotone" dataKey="貯蓄率" stroke={RATE_COLOR} strokeWidth={2.5} dot={{ r: 4, fill: RATE_COLOR }} />
          </ComposedChart>
        </ResponsiveContainer>
        <ul aria-label="凡例" className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-gray-600">
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-3 w-3 rounded-sm" style={{ backgroundColor: INCOME_COLOR }} />収入
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-3 w-3 rounded-sm" style={{ backgroundColor: EXPENSE_COLOR }} />支出
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="relative h-0.5 w-4" style={{ backgroundColor: RATE_COLOR }}>
              <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ backgroundColor: RATE_COLOR }} />
            </span>
            貯蓄率
          </li>
        </ul>
      </div>

      <div className="bg-white rounded-lg shadow">
        <h3 className="px-3 sm:px-5 pt-3 sm:pt-4 pb-2 text-base font-bold text-gray-800">月別の収支</h3>
        <div className="overflow-x-auto rounded-b-lg">
        <table className="w-full text-xs sm:text-sm whitespace-nowrap">
          <caption className="sr-only">{year}年の月別の収支</caption>
          <thead className="bg-gray-50 border-y">
            <tr>
              <th scope="col" className={`${th} text-left`}>月</th>
              <th scope="col" className={`${th} text-right`}>収入</th>
              <th scope="col" className={`${th} text-right`}>支出</th>
              <th scope="col" className={`${th} text-right`}>収支</th>
              <th scope="col" className={`${th} text-right`}>貯蓄率</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {months.map(m => {
              const recorded = recordedMonths.includes(m.month);
              const rate = savingsRate(m.income, m.expense);
              return (
                <tr key={m.month} className="hover:bg-gray-50">
                  <th scope="row" className="px-1 sm:px-3 py-1 text-left font-normal">
                    <button
                      type="button"
                      onClick={() => openMonth(m.month)}
                      aria-label={`${year}年${m.month}月の月次を開く`}
                      className="rounded px-1 py-1.5 font-medium text-blue-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      {m.month}月
                    </button>
                  </th>
                  {recorded ? (
                    <>
                      <td className={`${td} text-green-700`}><Amount value={m.income} /></td>
                      <td className={`${td} text-red-600`}><Amount value={m.expense} /></td>
                      <td className={`${td} font-medium ${balanceColorClass(m.balance)}`}><Amount value={m.balance} /></td>
                      <td className={`${td} ${balanceColorClass(rate)}`}>{formatRate(rate)}</td>
                    </>
                  ) : (
                    <>
                      {/* 記録の無い月は値なし */}
                      <td className={`${td} text-gray-500`}>-</td>
                      <td className={`${td} text-gray-500`}>-</td>
                      <td className={`${td} text-gray-500`}>-</td>
                      <td className={`${td} text-gray-500`}>-</td>
                    </>
                  )}
                </tr>
              );
            })}
            <tr className="bg-gray-50 border-t-2 border-gray-200 font-bold">
              <th scope="row" className="px-2 sm:px-4 py-2.5 sm:py-3 text-left">合計</th>
              <td className={`${td} text-green-700`}><Amount value={income} /></td>
              <td className={`${td} text-red-600`}><Amount value={expense} /></td>
              <td className={`${td} ${balanceColorClass(balance)}`}><Amount value={balance} /></td>
              <td className={`${td} ${balanceColorClass(totalRate)}`}>{formatRate(totalRate)}</td>
            </tr>
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
