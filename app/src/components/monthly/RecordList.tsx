import { useMemo, useState } from 'react';
import { useData } from '../../contexts/data-context';
import { useRecordForm } from '../../contexts/record-form-context';
import type { KakeiboRecord } from '../../types';
import CategoryFilter from '../CategoryFilter';
import DeleteConfirmDialog from '../DeleteConfirmDialog';
import { errorMessage } from '../../lib/api';
import { countSelected } from '../../lib/category';
import { summarize } from '../../lib/aggregate';
import { formatSignedYen, formatYen } from '../../lib/format';
import { categoryTreeOf, filterRecords, normalize } from '../../lib/monthly';
import { TYPE_LABEL, TYPE_TEXT_CLASS } from '../../lib/transactionType';

/** 明細の金額。収入は +¥、支出は −¥ と符号を付ける（色だけに頼らない） */
const signedAmount = (r: KakeiboRecord) => formatSignedYen(r.type === 'income' ? r.amount : -r.amount);

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

/** yyyy-MM-dd を「12月27日(日)」にする。曜日は UTC で計算し、端末のタイムゾーンでずれないようにする */
const dayLabel = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}月${d}日(${weekday})`;
};

interface DayGroup {
  date: string;
  items: KakeiboRecord[];
  income: number;
  expense: number;
  hasIncome: boolean;
  hasExpense: boolean;
}

interface Props {
  /** 表示中の月の明細（使用者で絞り込み済み） */
  records: KakeiboRecord[];
  month: number;
  /** カテゴリの絞り込み（選択キーの配列。空=すべて） */
  catFilter: string[];
  onCatFilterChange: (next: string[]) => void;
  /** 検索語（空=絞り込まない） */
  query: string;
  onQueryChange: (next: string) => void;
}

/** 明細（検索・カテゴリ絞り込み・並べ替え）。PC は表、スマホは日ごとのカード */
export default function RecordList({ records, month, catFilter, onCatFilterChange, query, onQueryChange }: Props) {
  const { deleteRecord } = useData();
  const { openEdit } = useRecordForm();

  const [deleteTarget, setDeleteTarget] = useState<KakeiboRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [sortAsc, setSortAsc] = useState(false); // false=降順（新しい順）
  const [filterOpen, setFilterOpen] = useState<'desktop' | 'mobile' | null>(null);

  // 当月の明細から親子カテゴリのツリーを組み立てる
  const categoryTree = useMemo(() => categoryTreeOf(records), [records]);

  const keyword = normalize(query.trim());
  const filteredRecords = useMemo(() => filterRecords(records, catFilter, keyword), [records, catFilter, keyword]);

  const filterCount = countSelected(categoryTree, catFilter);
  // 選んだカテゴリが今の明細に無いと filterCount は 0 になる。絞り込みは効いているので、有無は catFilter で見る
  const catFiltering = catFilter.length > 0;
  const filtering = catFiltering || keyword !== '';
  const filteredSum = summarize(filteredRecords);

  const clearFilters = () => {
    onCatFilterChange([]);
    onQueryChange('');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteRecord(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(errorMessage(err, '削除に失敗しました。もう一度お試しください'));
    } finally {
      setDeleting(false);
    }
  };

  const sortedRecords = [...filteredRecords].sort((a, b) =>
    sortAsc ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date),
  );

  // 日ごとのまとまりと小計（検索・絞り込みの適用後。並びは sortedRecords の日付順のまま）
  const dayGroups: DayGroup[] = [];
  for (const r of sortedRecords) {
    let group = dayGroups[dayGroups.length - 1];
    if (!group || group.date !== r.date) {
      group = { date: r.date, items: [], income: 0, expense: 0, hasIncome: false, hasExpense: false };
      dayGroups.push(group);
    }
    group.items.push(r);
    if (r.type === 'income') {
      group.income += r.amount;
      group.hasIncome = true;
    } else {
      group.expense += r.amount;
      group.hasExpense = true;
    }
  }

  return (
    <div>
      {/* 見出し。絞り込み中は、絞り込み後の件数と合計を添える */}
      <div className="flex items-center gap-x-3 gap-y-1 flex-wrap mb-3">
        <h3 className="text-base font-bold text-gray-800">明細</h3>
        {filtering ? (
          <p className="text-xs text-gray-600" aria-live="polite">
            {filteredRecords.length}件
            {filteredSum.expense > 0 && <span className="ml-2">支出 <span className="font-medium text-red-600">{formatYen(filteredSum.expense)}</span></span>}
            {filteredSum.income > 0 && <span className="ml-2">収入 <span className="font-medium text-green-700">{formatYen(filteredSum.income)}</span></span>}
          </p>
        ) : (
          <p className="text-xs text-gray-500">{records.length}件</p>
        )}
      </div>

      {/* 検索。スマホはカード表示なので、カテゴリの絞り込みと並べ替えもここから行う */}
      <div className="flex items-center gap-2 flex-wrap mb-3">
        <input
          type="search"
          value={query}
          onChange={e => onQueryChange(e.target.value)}
          placeholder="店名・メモ・カテゴリで検索"
          aria-label={`${month}月の明細を検索`}
          className="w-full md:max-w-sm px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <div className="md:hidden flex items-center gap-2 w-full">
          {categoryTree.length > 0 && (
            <button
              type="button"
              data-category-filter-toggle
              onClick={() => setFilterOpen(prev => (prev === 'mobile' ? null : 'mobile'))}
              aria-expanded={filterOpen === 'mobile'}
              className={`px-3 py-1.5 border rounded-md text-sm transition-colors ${
                catFiltering ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-gray-300 bg-white text-gray-600'
              }`}
            >
              カテゴリ{filterCount > 0 ? ` (${filterCount})` : ''} ▾
            </button>
          )}
          <button
            type="button"
            onClick={() => setSortAsc(prev => !prev)}
            className="ml-auto px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-white text-gray-600"
          >
            {sortAsc ? '古い日から ▲' : '新しい日から ▼'}
          </button>
        </div>
      </div>

      {/* 絞り込み中の表示 */}
      {filtering && (
        <div className="flex items-center gap-2 mb-3 text-xs text-gray-500 flex-wrap">
          {catFiltering && (
            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full font-medium">
              {filterCount > 0 ? `カテゴリ ${filterCount} 件で絞り込み中` : 'カテゴリで絞り込み中'}
            </span>
          )}
          {keyword && (
            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full font-medium max-w-[16rem] truncate">
              検索: {query.trim()}
            </span>
          )}
          <button
            type="button"
            onClick={clearFilters}
            className="text-gray-600 hover:text-gray-900 underline"
          >
            クリア
          </button>
        </div>
      )}

      {sortedRecords.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
          {records.length === 0 ? 'データがありません' : '該当するデータがありません'}
        </div>
      ) : (
        <>
          {/* PC: 表 */}
          <div className="hidden md:block bg-white rounded-lg shadow">
            <table className="w-full table-fixed text-sm">
              <colgroup>
                <col className="w-[4.5rem]" />
                <col className="w-[22%]" />
                <col className="w-[18%]" />
                <col className="w-[5.5rem]" />
                <col />
                <col className="w-[6.5rem]" />
                <col className="w-[4.5rem]" />
              </colgroup>
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th
                    scope="col"
                    aria-sort={sortAsc ? 'ascending' : 'descending'}
                    className="px-3 py-3 text-left font-medium text-gray-500 rounded-tl-lg"
                  >
                    <button
                      type="button"
                      onClick={() => setSortAsc(prev => !prev)}
                      className="font-medium whitespace-nowrap hover:text-gray-700"
                    >
                      日付 {sortAsc ? '▲' : '▼'}
                    </button>
                  </th>
                  <th scope="col" className="px-3 py-3 text-left font-medium text-gray-500 relative">
                    <button
                      type="button"
                      data-category-filter-toggle
                      onClick={() => setFilterOpen(prev => (prev === 'desktop' ? null : 'desktop'))}
                      aria-expanded={filterOpen === 'desktop'}
                      disabled={categoryTree.length === 0}
                      className={`flex items-center gap-1 font-medium transition-colors disabled:cursor-default ${
                        catFiltering ? 'text-blue-700' : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      カテゴリ
                      {categoryTree.length > 0 && (
                        <span className="text-[10px]">▾{filterCount > 0 ? ` (${filterCount})` : ''}</span>
                      )}
                    </button>
                    {filterOpen === 'desktop' && (
                      <CategoryFilter
                        tree={categoryTree}
                        selected={catFilter}
                        onApply={onCatFilterChange}
                        onClose={() => setFilterOpen(null)}
                      />
                    )}
                  </th>
                  <th scope="col" className="px-3 py-3 text-left font-medium text-gray-500">店名</th>
                  <th scope="col" className="px-3 py-3 text-left font-medium text-gray-500 whitespace-nowrap">使用者</th>
                  <th scope="col" className="px-3 py-3 text-left font-medium text-gray-500">メモ</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium text-gray-500">金額</th>
                  <th scope="col" className="px-2 py-3 rounded-tr-lg"><span className="sr-only">操作</span></th>
                </tr>
              </thead>
              <tbody>
                {sortedRecords.map((r, i) => {
                  const category = `${r.parentCategory}${r.childCategory ? ` / ${r.childCategory}` : ''}`;
                  const persons = r.persons.join(', ');
                  // 収入と支出は金額の符号と色で示す。読み上げには種別の名前を入れる
                  const typeName = TYPE_LABEL[r.type];
                  const rowName = `${r.date.slice(5)} ${category} ${typeName} ${formatYen(r.amount)}`;
                  return (
                    // 日付が変わる行の上は、少し濃い区切りにする
                    <tr
                      key={r.id}
                      className={`hover:bg-gray-50 transition-colors ${
                        i === 0 ? '' : sortedRecords[i - 1].date !== r.date ? 'border-t-2 border-gray-300' : 'border-t border-gray-100'
                      }`}
                    >
                      <td className="px-3 py-2.5 whitespace-nowrap">{r.date.slice(5)}</td>
                      <td className="px-3 py-2.5 truncate" title={category}>{category}</td>
                      <td className="px-3 py-2.5 text-gray-700 truncate" title={r.storeName || undefined}>{r.storeName || ''}</td>
                      <td className="px-3 py-2.5 text-gray-600 truncate" title={persons || undefined}>{persons || '-'}</td>
                      <td className="px-3 py-2.5 text-gray-500 truncate" title={r.memo || undefined}>{r.memo || ''}</td>
                      <td className={`px-3 py-2.5 text-right font-medium whitespace-nowrap ${TYPE_TEXT_CLASS[r.type]}`}>
                        <span className="sr-only">{typeName} </span>{signedAmount(r)}
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="flex gap-0.5">
                          <button
                            type="button"
                            onClick={() => openEdit(r)}
                            className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                            title="編集"
                            aria-label={`${rowName} を編集`}
                          >✏️</button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(r)}
                            className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                            title="削除"
                            aria-label={`${rowName} を削除`}
                          >🗑️</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* スマホ: 日ごとにまとめたカード。カードを押すと編集が開く（削除は編集フォームの中） */}
          <div className="md:hidden space-y-4">
            {dayGroups.map(g => (
              <section key={g.date} aria-label={dayLabel(g.date)}>
                <div className="flex items-baseline justify-between gap-3 px-1 mb-1.5">
                  <h4 className="text-sm font-bold text-gray-700">{dayLabel(g.date)}</h4>
                  {/* その日の合計は、2件以上あるときだけ出す（1件なら明細の金額と同じ） */}
                  {g.items.length >= 2 && (
                    <p className="text-xs text-gray-600 whitespace-nowrap">
                      {g.hasIncome && <span>収入 <span className="text-green-700">{formatYen(g.income)}</span></span>}
                      {g.hasIncome && g.hasExpense && <span className="mx-1.5 text-gray-300" aria-hidden="true">|</span>}
                      {g.hasExpense && <span>支出 <span className="text-red-600">{formatYen(g.expense)}</span></span>}
                    </p>
                  )}
                </div>
                <ul className="space-y-1.5">
                  {g.items.map(r => {
                    const sub = [r.storeName, r.persons.join(', '), r.memo].filter(Boolean).join(' ・ ');
                    return (
                      <li key={r.id}>
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          className="block w-full text-left bg-white rounded-lg shadow px-4 py-3 transition-colors hover:bg-gray-50 active:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          <span className="flex items-center justify-between gap-3">
                            <span className="min-w-0 text-sm text-gray-900 truncate">
                              {r.parentCategory}{r.childCategory ? ` / ${r.childCategory}` : ''}
                            </span>
                            <span className={`shrink-0 text-base font-bold ${TYPE_TEXT_CLASS[r.type]}`}>
                              <span className="sr-only">{TYPE_LABEL[r.type]} </span>{signedAmount(r)}
                            </span>
                          </span>
                          {sub && <span className="block text-xs text-gray-500 mt-1 truncate">{sub}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}

      {/* スマホ: カテゴリの絞り込み */}
      {filterOpen === 'mobile' && (
        <CategoryFilter
          variant="sheet"
          tree={categoryTree}
          selected={catFilter}
          onApply={onCatFilterChange}
          onClose={() => setFilterOpen(null)}
        />
      )}

      {deleteTarget && (
        <DeleteConfirmDialog
          message={`${deleteTarget.date} ${deleteTarget.parentCategory} ${formatYen(deleteTarget.amount)} を削除しますか？`}
          onConfirm={handleDelete}
          onCancel={() => { setDeleteTarget(null); setDeleteError(''); }}
          loading={deleting}
          error={deleteError}
        />
      )}
    </div>
  );
}
