/** 収支タイプ */
type TransactionType = 'income' | 'expense';

/** 家計簿レコード */
interface KakeiboRecord {
  id: string;
  date: string; // yyyy-MM-dd
  type: TransactionType;
  parentCategory: string;
  childCategory: string;
  storeName: string;
  persons: string[];
  amount: number;
  memo: string;
}

/** 新規作成リクエスト（idは自動生成） */
type CreateRequest = Omit<KakeiboRecord, 'id'>;

/** 更新リクエスト（idは必須、他はオプション） */
type UpdateRequest = Pick<KakeiboRecord, 'id'> & Partial<Omit<KakeiboRecord, 'id'>>;

/** 削除リクエスト */
interface DeleteRequest {
  id: string;
}

/** 一覧取得リクエスト */
interface ListRequest {
  startDate?: string; // yyyy-MM-dd
  endDate?: string;   // yyyy-MM-dd
}

/** APIレスポンス */
interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/** カテゴリレコード */
interface CategoryRecord {
  id: string;
  type: TransactionType;
  parentCategory: string;
  childCategory: string;
}

/** カテゴリ別集計の各カテゴリ */
interface CategorySummaryItem {
  parentCategory: string;
  childCategory: string;
  amount: number;
}

/** 月次推移の各月データ */
interface MonthlyTrendItem {
  month: number;
  income: number;
  expense: number;
  balance: number;
}

/** メンバーレコード */
interface MemberRecord {
  id: string;
  name: string;
}

/** 固定費（毎月くり返す収支の登録内容） */
interface FixedCost {
  id: string;
  name: string;            // 一覧に出る名前（例: 家賃）
  type: TransactionType;
  parentCategory: string;
  childCategory: string;   // 必須
  storeName: string;
  persons: string[];
  amount: number;          // 毎月の基本の金額
  day: number;             // 毎月の日付 1〜31。その月に無い日は月末扱い
  memo: string;
}

/** 固定費の新規作成リクエスト（idは自動生成） */
type FixedCostCreateRequest = Omit<FixedCost, 'id'>;

/** 固定費の更新リクエスト（idは必須、他はオプション） */
type FixedCostUpdateRequest = Pick<FixedCost, 'id'> & Partial<Omit<FixedCost, 'id'>>;

/** アクション種別 */
type ActionType =
  | 'create' | 'update' | 'delete' | 'list'
  | 'categoryList'
  | 'memberList'
  | 'fixedCostList' | 'fixedCostCreate' | 'fixedCostUpdate' | 'fixedCostDelete';
