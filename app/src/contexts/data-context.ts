import { createContext, useContext } from 'react';
import type {
  KakeiboRecord,
  CategoryRecord,
  MemberRecord,
  CreateRequest,
  UpdateRequest,
  FixedCost,
  FixedCostCreateRequest,
  FixedCostUpdateRequest,
} from '../types';

export interface DataContextType {
  /** 全明細（日付の降順） */
  records: KakeiboRecord[];
  categories: CategoryRecord[];
  members: MemberRecord[];
  /** 固定費（毎月くり返す収支の登録内容）。取得できなかったときは前に取得できた内容（無ければ空） */
  fixedCosts: FixedCost[];
  /** 直近の読み込みで固定費だけ取得できなかったときの文言（取得できていれば null） */
  fixedCostsError: string | null;
  /** 初回の読み込み中（まだ一度もデータを取得できていない） */
  initialLoading: boolean;
  /** 読み込み中（「↻ 更新」による再取得も含む） */
  refreshing: boolean;
  /** 最後にデータを取得できた時刻 */
  lastUpdated: Date | null;
  /** 直近の読み込みエラー */
  error: string | null;
  /** スプレッドシートから全データを取り直す */
  refresh: () => Promise<void>;
  /** 保存に成功したら、そのレコードだけアプリ内のデータに反映する */
  createRecord: (data: CreateRequest) => Promise<KakeiboRecord>;
  updateRecord: (data: UpdateRequest) => Promise<KakeiboRecord>;
  deleteRecord: (id: string) => Promise<void>;
  /** 固定費の登録内容を変える（明細は変わらない） */
  createFixedCost: (data: FixedCostCreateRequest) => Promise<FixedCost>;
  updateFixedCost: (data: FixedCostUpdateRequest) => Promise<FixedCost>;
  deleteFixedCost: (id: string) => Promise<void>;
}

export const DataContext = createContext<DataContextType | null>(null);

export function useData(): DataContextType {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
