import type {
  KakeiboRecord,
  CategoryRecord,
  MemberRecord,
  FixedCost,
  TransactionType,
} from '../types';
import { jstDateParts } from '../lib/date';
import { daysInMonth } from '../lib/aggregate';

export const mockCategories: CategoryRecord[] = [
  { id: '1', type: 'expense', parentCategory: '食費', childCategory: '外食' },
  { id: '2', type: 'expense', parentCategory: '食費', childCategory: '自炊' },
  { id: '3', type: 'expense', parentCategory: '食費', childCategory: 'カフェ' },
  { id: '4', type: 'expense', parentCategory: '交通費', childCategory: '電車' },
  { id: '5', type: 'expense', parentCategory: '交通費', childCategory: 'バス' },
  { id: '6', type: 'expense', parentCategory: '住居費', childCategory: '家賃' },
  { id: '7', type: 'expense', parentCategory: '住居費', childCategory: '光熱費' },
  { id: '8', type: 'expense', parentCategory: '日用品', childCategory: '消耗品' },
  { id: '9', type: 'expense', parentCategory: '日用品', childCategory: '衛生用品' },
  { id: '10', type: 'expense', parentCategory: '娯楽', childCategory: '映画' },
  { id: '11', type: 'expense', parentCategory: '娯楽', childCategory: 'ゲーム' },
  { id: '12', type: 'expense', parentCategory: '通信費', childCategory: 'スマホ' },
  { id: '13', type: 'expense', parentCategory: '通信費', childCategory: 'インターネット' },
  { id: '14', type: 'income', parentCategory: '給与', childCategory: '本業' },
  { id: '15', type: 'income', parentCategory: '給与', childCategory: '残業' },
  { id: '16', type: 'income', parentCategory: '副収入', childCategory: 'フリーランス' },
  { id: '17', type: 'income', parentCategory: '副収入', childCategory: 'その他' },
  { id: '18', type: 'expense', parentCategory: '保険', childCategory: '生命保険' },
];

export const mockMembers: MemberRecord[] = [
  { id: '1', name: '太郎' },
  { id: '2', name: '花子' },
];

export const mockFixedCosts: FixedCost[] = [
  { id: 'f1', name: '家賃', type: 'expense', parentCategory: '住居費', childCategory: '家賃', storeName: '', persons: [], amount: 85000, day: 1, memo: '' },
  { id: 'f2', name: 'スマホ代', type: 'expense', parentCategory: '通信費', childCategory: 'スマホ', storeName: '', persons: [], amount: 5500, day: 10, memo: '' },
  { id: 'f3', name: '保険', type: 'expense', parentCategory: '保険', childCategory: '生命保険', storeName: '', persons: [], amount: 12000, day: 27, memo: '' },
  { id: 'f4', name: '給与', type: 'income', parentCategory: '給与', childCategory: '本業', storeName: '', persons: ['太郎'], amount: 300000, day: 25, memo: '' },
];

/** モックの明細を作る月数（今月を含む） */
const MOCK_MONTHS = 13;
const SALARY_DAY = 25;

/** 毎月くり返す買い物のひな形。金額は base に月ごとの決まった幅（step × 0〜spread-1）を足す */
interface Template {
  day: number;
  type: TransactionType;
  parent: string;
  child: string;
  store: string;
  persons: string[];
  base: number;
  step: number;
  spread: number;
  memo: string;
}

const TEMPLATES: Template[] = [
  { day: 2, type: 'expense', parent: '食費', child: '自炊', store: 'スーパーB', persons: ['花子'], base: 2800, step: 130, spread: 9, memo: '食材' },
  { day: 3, type: 'expense', parent: '交通費', child: '電車', store: '', persons: ['太郎'], base: 480, step: 160, spread: 4, memo: '通勤' },
  { day: 5, type: 'expense', parent: '食費', child: 'カフェ', store: 'カフェE', persons: ['太郎'], base: 480, step: 70, spread: 5, memo: '' },
  { day: 6, type: 'expense', parent: '住居費', child: '光熱費', store: '', persons: [], base: 6800, step: 450, spread: 8, memo: '電気代' },
  { day: 8, type: 'expense', parent: '食費', child: '外食', store: 'レストランA', persons: ['太郎', '花子'], base: 2600, step: 300, spread: 6, memo: 'ランチ' },
  { day: 9, type: 'expense', parent: '日用品', child: '衛生用品', store: 'ドラッグストアC', persons: ['花子'], base: 880, step: 110, spread: 7, memo: 'シャンプー' },
  { day: 12, type: 'expense', parent: '食費', child: '自炊', store: 'スーパーB', persons: ['花子'], base: 3100, step: 170, spread: 7, memo: '' },
  { day: 13, type: 'expense', parent: '通信費', child: 'インターネット', store: '', persons: [], base: 4800, step: 0, spread: 1, memo: '光回線' },
  { day: 14, type: 'expense', parent: '娯楽', child: '映画', store: '映画館D', persons: ['太郎', '花子'], base: 3600, step: 400, spread: 3, memo: '映画' },
  { day: 16, type: 'expense', parent: '交通費', child: 'バス', store: '', persons: ['花子'], base: 230, step: 230, spread: 3, memo: '' },
  { day: 18, type: 'expense', parent: '食費', child: '外食', store: 'レストランF', persons: ['太郎'], base: 1500, step: 220, spread: 5, memo: '' },
  { day: 19, type: 'expense', parent: '日用品', child: '消耗品', store: 'ホームセンターG', persons: ['太郎'], base: 1200, step: 190, spread: 6, memo: '洗剤など' },
  { day: 21, type: 'expense', parent: '食費', child: '自炊', store: 'スーパーH', persons: ['太郎', '花子'], base: 2400, step: 210, spread: 8, memo: 'まとめ買い' },
  { day: 23, type: 'expense', parent: '食費', child: 'カフェ', store: 'カフェE', persons: ['花子'], base: 520, step: 60, spread: 4, memo: '' },
  { day: 26, type: 'expense', parent: '娯楽', child: 'ゲーム', store: 'オンラインストア', persons: ['太郎'], base: 1980, step: 990, spread: 4, memo: '' },
  { day: 28, type: 'expense', parent: '食費', child: '外食', store: 'レストランA', persons: ['太郎', '花子'], base: 4200, step: 350, spread: 5, memo: 'ディナー' },
];

/**
 * 今日（日本時間）から見て直近 MOCK_MONTHS か月の明細を、決まった値で作る（乱数は使わない）。
 * 今月分は今日までの日付だけ。今月の家賃・スマホ代・保険は入れず、固定費の「未入力」を試せるようにする。
 */
function buildMockRecords(): KakeiboRecord[] {
  const today = jstDateParts();
  const records: KakeiboRecord[] = [];

  for (let back = MOCK_MONTHS - 1; back >= 0; back--) {
    const index = today.year * 12 + (today.month - 1) - back;
    const year = Math.floor(index / 12);
    const month = (index % 12) + 1;
    const isCurrent = back === 0;
    const lastDay = isCurrent ? today.day : daysInMonth(year, month);
    const ym = `${year}-${String(month).padStart(2, '0')}`;
    let seq = 0;
    const add = (day: number, t: Omit<Template, 'day' | 'base' | 'step' | 'spread'>, amount: number) => {
      records.push({
        id: `m${ym}-${++seq}`,
        date: `${ym}-${String(day).padStart(2, '0')}`,
        type: t.type,
        parentCategory: t.parent,
        childCategory: t.child,
        storeName: t.store,
        persons: [...t.persons],
        amount,
        memo: t.memo,
      });
    };

    if (!isCurrent) {
      add(1, { type: 'expense', parent: '住居費', child: '家賃', store: '', persons: [], memo: '家賃' }, 85000);
      add(10, { type: 'expense', parent: '通信費', child: 'スマホ', store: '', persons: [], memo: 'スマホ代' }, 5500);
      add(27, { type: 'expense', parent: '保険', child: '生命保険', store: '', persons: [], memo: '保険' }, 12000);
    }
    // 今月の給与は「入力済み」を見せるため必ず入れる（25日より前なら今日の日付にする）
    add(
      Math.min(SALARY_DAY, lastDay),
      { type: 'income', parent: '給与', child: '本業', store: '', persons: ['太郎'], memo: `${month}月給与` },
      300000,
    );
    // 3か月に1回の副収入
    if (index % 3 === 0 && lastDay >= 20) {
      add(20, { type: 'income', parent: '副収入', child: 'フリーランス', store: '', persons: ['花子'], memo: '' }, 30000 + (index % 4) * 5000);
    }

    TEMPLATES.forEach((t, i) => {
      if (t.day > lastDay) return;
      add(t.day, t, t.base + ((index * 7 + i * 3) % t.spread) * t.step);
    });
  }

  return records.sort((a, b) => b.date.localeCompare(a.date));
}

export const mockRecords: KakeiboRecord[] = buildMockRecords();
