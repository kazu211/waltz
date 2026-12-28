import InfoTip from '../InfoTip';
import {
  balanceColorClass, formatDiffMan, formatMan, formatRate, formatRateDiff, formatSignedYen, formatYen,
  rateDiff, savingsRate,
} from '../../lib/format';
import { monthlyAverage } from '../../lib/yearly';

interface Props {
  income: number;
  expense: number;
  /** 記録のある月の数（月平均の割る数） */
  recordedMonthCount: number;
  /** 比較先の年（比較の表示のときだけ渡す）。各セルの下に、比較先の数字と差を小さく出す */
  compare?: {
    /** 比較先の名前（2025年） */
    label: string;
    income: number;
    expense: number;
    recordedMonthCount: number;
  };
}

// 比較先と差。1024px 以上は1行（間 8px）、それより狭い幅は2行に固定（どのセルも同じ行数）
const SUB = 'flex flex-col lg:flex-row lg:justify-center lg:gap-2 text-xs whitespace-nowrap';

/** 比較先の金額と差（万円表記。正確な円は title）。どちらかが値なし（記録の無い年）なら差は「-」 */
function CompareAmount({ label, a, b }: { label: string; a: number | null; b: number | null }) {
  const diff = a !== null && b !== null ? a - b : null;
  return (
    <dd className={SUB}>
      <span className="text-gray-600" title={b === null ? undefined : formatYen(b)}>
        {label} {b === null ? '-' : formatMan(b)}
      </span>
      {diff === null ? (
        <span className="text-gray-500">-</span>
      ) : (
        <span className="text-gray-700" title={formatSignedYen(diff)}>{formatDiffMan(diff)}</span>
      )}
    </dd>
  );
}

/** 年間の帯（収入・支出・収支・貯蓄率・月平均の支出）。金額は万円表記 */
export default function YearSummaryBar({ income, expense, recordedMonthCount, compare }: Props) {
  const balance = income - expense;
  const rate = savingsRate(income, expense);
  const average = monthlyAverage(expense, recordedMonthCount);

  // 記録の無い年の側は値なし（比較先の金額も差も「-」になる）
  const has = recordedMonthCount > 0;
  const compareHas = compare !== undefined && compare.recordedMonthCount > 0;
  const orNull = (on: boolean, n: number) => (on ? n : null);
  const compareRate = compare && compareHas ? savingsRate(compare.income, compare.expense) : null;
  const compareRateDiff = has ? rateDiff(rate, compareRate) : null;

  const cell = 'min-w-0 px-2 py-2 text-center';
  // 「ⓘ」のある見出しと高さをそろえる
  const label = 'flex h-6 items-center justify-center text-xs text-gray-500';
  const value = 'text-base sm:text-lg font-bold whitespace-nowrap';
  // 大きい数字（収入・支出・収支）。選んだ年に記録が無ければ「-」（灰色、title なし）
  const amount = (n: number, color: string) => (
    <dd className={`${value} ${has ? color : 'text-gray-500'}`} title={has ? formatYen(n) : undefined}>
      {has ? formatMan(n) : '-'}
    </dd>
  );

  return (
    <dl className="grid grid-cols-6 md:grid-cols-5 bg-white rounded-lg shadow">
      <div className={`${cell} col-span-2 md:col-span-1`}>
        <dt className={label}>収入</dt>
        {amount(income, 'text-green-700')}
        {compare && <CompareAmount label={compare.label} a={orNull(has, income)} b={orNull(compareHas, compare.income)} />}
      </div>
      <div className={`${cell} col-span-2 md:col-span-1`}>
        <dt className={label}>支出</dt>
        {amount(expense, 'text-red-600')}
        {compare && <CompareAmount label={compare.label} a={orNull(has, expense)} b={orNull(compareHas, compare.expense)} />}
      </div>
      <div className={`${cell} col-span-2 md:col-span-1`}>
        <dt className={label}>収支</dt>
        {amount(balance, balanceColorClass(balance))}
        {compare && <CompareAmount label={compare.label} a={orNull(has, balance)} b={orNull(compareHas, compare.income - compare.expense)} />}
      </div>
      <div className={`${cell} col-span-3 md:col-span-1 border-t border-gray-100 md:border-t-0`}>
        <dt className={label}>貯蓄率</dt>
        <dd className={`${value} ${balanceColorClass(rate)}`}>{formatRate(rate)}</dd>
        {compare && (
          <dd className={SUB}>
            <span className="text-gray-600">{compare.label} {formatRate(compareRate)}</span>
            <span className={compareRateDiff === null ? 'text-gray-500' : 'text-gray-700'}>{formatRateDiff(compareRateDiff)}</span>
          </dd>
        )}
      </div>
      <div className={`${cell} col-span-3 md:col-span-1 border-t border-gray-100 md:border-t-0`}>
        <dt className={label}>
          月平均
          {average !== null && (
            <InfoTip label="月平均について">支出 ÷ 記録のある{recordedMonthCount}か月</InfoTip>
          )}
        </dt>
        <dd className={`${value} ${balanceColorClass(average)}`} title={average === null ? undefined : formatYen(average)}>
          {average === null ? '-' : formatMan(average)}
        </dd>
        {/* 比較先の月平均も、同じ計算（比較先の年の、記録のある月数で割る） */}
        {compare && (
          <CompareAmount
            label={compare.label}
            a={average}
            b={monthlyAverage(compare.expense, compare.recordedMonthCount)}
          />
        )}
      </div>
    </dl>
  );
}
