import { useMemo } from 'react';
import type { KakeiboRecord, TransactionType } from '../../types';
import { compareCategories, summarizeByCategory } from '../../lib/aggregate';
import type { CollapsedParents } from '../../lib/useCollapsedParents';
import CategoryCompareList from '../CategoryCompareList';
import TypeToggle from '../TypeToggle';

interface Props {
  /** 比較元の月（表示中の月）の明細（使用者で絞り込み済み） */
  records: KakeiboRecord[];
  /** 比較先の月の明細（使用者で絞り込み済み） */
  otherRecords: KakeiboRecord[];
  /** 比較元の月の名前（12月、26年12月） */
  labelA: string;
  /** 比較先の月の名前（11月、25年12月） */
  labelB: string;
  type: TransactionType;
  onTypeChange: (type: TransactionType) => void;
  /** 親ごとの子の開閉（内訳・年次と共通） */
  collapse: CollapsedParents;
}

/** 2つの月をカテゴリ別に比べる（月全体どうし）。収支の比較は帯（SummaryBar）に出す */
export default function MonthCompare({
  records, otherRecords, labelA, labelB, type, onTypeChange, collapse,
}: Props) {
  // 並びは差の絶対値の大きい順（親どうし、同じ親の子どうし）
  const groups = useMemo(
    () => compareCategories(summarizeByCategory(records, type), summarizeByCategory(otherRecords, type)),
    [records, otherRecords, type],
  );

  return (
    <div>
      <div className="mb-3">
        <TypeToggle value={type} onChange={onTypeChange} />
      </div>

      <div className="bg-white rounded-lg shadow p-4 min-w-0">
        <h3 className="mb-2 text-base font-bold text-gray-800">カテゴリ別</h3>
        <CategoryCompareList
          groups={groups}
          labelA={labelA}
          labelB={labelB}
          type={type}
          collapse={collapse}
        />
      </div>
    </div>
  );
}
