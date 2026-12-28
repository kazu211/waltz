import type { ReactNode } from 'react';
import {
  balanceColorClass, formatDiff, formatRate, formatRateDiff, formatYen, rateDiff, savingsRate,
} from '../../lib/format';

interface Props {
  income: number;
  expense: number;
  /** 比較先の月（比較の表示のときだけ渡す）。各カードの数字の下に、比較先の数字と差を小さく出す */
  compare?: {
    /** 比較先の月の名前（11月、25年12月） */
    label: string;
    income: number;
    expense: number;
  };
}

/** 収支の帯（収入・支出・収支・貯蓄率） */
export default function SummaryBar({ income, expense, compare }: Props) {
  const balance = income - expense;
  const rate = savingsRate(income, expense);

  const card = 'bg-white rounded-lg shadow px-3 py-3 text-center min-w-0';
  const value = 'text-base sm:text-lg font-bold truncate';

  /**
   * 比較先の数字と差。1024px 以上は1行（横に並べる）、それ未満は2行固定（1行目 比較先、2行目 差）。
   * 差は色を付けず符号で示す（値なしは薄い灰色）
   */
  const sub = (other: string, diff: string, hasDiff = true): ReactNode =>
    compare && (
      <p className="mt-0.5 flex flex-col items-center lg:flex-row lg:justify-center lg:gap-x-2 text-xs whitespace-nowrap">
        <span className="text-gray-600">{compare.label} {other}</span>
        <span className={hasDiff ? 'text-gray-700' : 'text-gray-500'}><span className="sr-only">差 </span>{diff}</span>
      </p>
    );
  const yenSub = (a: number, b: number) => sub(formatYen(b), formatDiff(a - b));

  const otherRate = compare ? savingsRate(compare.income, compare.expense) : null;
  const rateGap = rateDiff(rate, otherRate);

  return (
    <section aria-label="収支" className="mb-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div className={card}>
        <p className="text-xs text-gray-500">収入</p>
        <p className={`${value} text-green-700`}>{formatYen(income)}</p>
        {compare && yenSub(income, compare.income)}
      </div>
      <div className={card}>
        <p className="text-xs text-gray-500">支出</p>
        <p className={`${value} text-red-600`}>{formatYen(expense)}</p>
        {compare && yenSub(expense, compare.expense)}
      </div>
      <div className={card}>
        <p className="text-xs text-gray-500">収支</p>
        <p className={`${value} ${balanceColorClass(balance)}`}>{formatYen(balance)}</p>
        {compare && yenSub(balance, compare.income - compare.expense)}
      </div>
      <div className={card}>
        <p className="text-xs text-gray-500">貯蓄率</p>
        <p className={`${value} ${balanceColorClass(rate)}`}>{formatRate(rate)}</p>
        {sub(formatRate(otherRate), formatRateDiff(rateGap), rateGap !== null)}
      </div>
    </section>
  );
}
