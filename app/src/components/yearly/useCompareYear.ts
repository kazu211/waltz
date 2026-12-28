import { useStickyState } from '../../lib/useStickyState';

export interface CompareYearState {
  /** 比較先の年 */
  otherYear: number;
  pickOther: (year: number) => void;
}

/**
 * 比較先の年（月次タブへ行って戻っても保つ）。year は比較元の年（表示中の年）。
 * まだ選んでいないときは比較元の前年。選んだ年が比較元と重なったときも前年にする。
 */
export function useCompareYear(year: number): CompareYearState {
  const [picked, setPicked] = useStickyState<number | null>('yearly.compare.other', null);
  return {
    otherYear: picked !== null && picked !== year ? picked : year - 1,
    pickOther: setPicked,
  };
}
