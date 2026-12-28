import { useState, useId, useRef, type FormEvent } from 'react';
import { todayJST } from '../lib/date';
import { ConnectionError } from '../lib/api';
import { useFocusTrap } from '../lib/useFocusTrap';
import DeleteConfirmDialog from './DeleteConfirmDialog';
import type { KakeiboRecord, CategoryRecord, MemberRecord, TransactionType, CreateRequest, UpdateRequest } from '../types';

interface Props {
  record: KakeiboRecord | null; // null = 新規作成
  categories: CategoryRecord[];
  members: MemberRecord[];
  /** 店名の候補（候補に出したい順） */
  storeNames?: string[];
  /** 保存する。失敗したら例外を投げる */
  onSave: (data: CreateRequest | UpdateRequest) => Promise<void>;
  /** 削除する。失敗したら例外を投げる。渡すと、編集のときだけ「削除」ボタンを出す */
  onDelete?: (id: string) => Promise<void>;
  onClose: () => void;
}

const fmt = (n: number) => n.toLocaleString();

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent';
const labelClass = 'block text-sm font-medium text-gray-700 mb-1';

/**
 * 明細の入力フォーム。開くたびに作り直す前提（初期値は最初の描画でだけ決める）。
 */
export default function RecordFormModal({ record, categories, members, storeNames = [], onSave, onDelete, onClose }: Props) {
  // 新規作成: 日付は今日（JST）を初期値にする
  const [date, setDate] = useState(() => record?.date ?? todayJST());
  const [type, setType] = useState<TransactionType>(record?.type ?? 'expense');
  const [parentCategory, setParentCategory] = useState(record?.parentCategory ?? '');
  const [childCategory, setChildCategory] = useState(record?.childCategory ?? '');
  const [storeName, setStoreName] = useState(record?.storeName ?? '');
  const [persons, setPersons] = useState<string[]>(() => (record ? [...record.persons] : []));
  const [amount, setAmount] = useState(record ? String(record.amount) : '');
  const [memo, setMemo] = useState(record?.memo ?? '');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // 「保存して続ける」で1件でも保存したか（閉じるボタンの文言に使う）
  const [savedAny, setSavedAny] = useState(false);
  const [loading, setLoading] = useState(false);
  // 削除の確認ダイアログ
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const uid = useId();
  const ids = {
    title: `${uid}-title`,
    amount: `${uid}-amount`,
    type: `${uid}-type`,
    parent: `${uid}-parent`,
    child: `${uid}-child`,
    date: `${uid}-date`,
    persons: `${uid}-persons`,
    store: `${uid}-store`,
    storeList: `${uid}-store-list`,
    memo: `${uid}-memo`,
  };

  const dialogRef = useRef<HTMLDivElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const parentRef = useRef<HTMLSelectElement>(null);
  const childRef = useRef<HTMLSelectElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const isCreate = record === null;

  // 開いたら最初の入力欄（金額）にフォーカスを置き、閉じたら開く前の要素に戻す。
  // Esc で閉じる（保存中は閉じない）。Tab のフォーカスはフォームの中に閉じ込める。
  // 削除の確認を出している間は、確認ダイアログ側がキー操作を受け持つ
  useFocusTrap(dialogRef, {
    onEscape: onClose,
    escapeDisabled: loading,
    active: !confirmingDelete,
    initialFocusRef: amountRef,
  });

  // 親カテゴリのユニーク一覧
  // 選択中の種別に対応するカテゴリのみ表示
  const filteredCategories = categories.filter(c => c.type === type);
  const parentCategories = [...new Set(filteredCategories.map(c => c.parentCategory))];

  // 選択中の親カテゴリに属する子カテゴリ一覧
  const childCategories = filteredCategories
    .filter(c => c.parentCategory === parentCategory)
    .map(c => c.childCategory);

  // 親カテゴリ変更時に子カテゴリをリセット
  const handleParentChange = (value: string) => {
    setParentCategory(value);
    setChildCategory('');
  };

  // 種別変更時にカテゴリもリセット
  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    setParentCategory('');
    setChildCategory('');
  };

  const togglePerson = (name: string) => {
    setPersons(prev =>
      prev.includes(name) ? prev.filter(p => p !== name) : [...prev, name],
    );
  };

  /** keepOpen = true: 保存後もフォームを閉じず、続けて入力できるようにする（新規作成のみ） */
  const submit = async (keepOpen: boolean) => {
    if (loading) return;
    setError('');
    setNotice('');

    // 画面の項目順に確かめ、最初に見つかったエラーの入力欄へフォーカスを移す
    const fail = (message: string, field: HTMLElement | null) => {
      setError(message);
      field?.focus();
    };
    const amountNum = Number(amount);
    if (!amount.trim()) { fail('金額を入力してください', amountRef.current); return; }
    // 金額は 0 以上の整数だけ（300.5 のような小数は受け付けない）
    if (!Number.isInteger(amountNum) || amountNum < 0) { fail('金額を正しく入力してください', amountRef.current); return; }
    if (!parentCategory) { fail('親カテゴリを選択してください', parentRef.current); return; }
    // 子カテゴリの欄が出ていないとき（子カテゴリの無い親カテゴリ）は親カテゴリを選び直してもらう
    if (!childCategory) { fail('子カテゴリを選択してください', childRef.current ?? parentRef.current); return; }
    if (!date) { fail('日付を入力してください', dateRef.current); return; }

    setLoading(true);
    try {
      if (record) {
        // 更新
        const data: UpdateRequest = {
          id: record.id,
          date, type, parentCategory, childCategory, storeName, persons,
          amount: amountNum, memo,
        };
        await onSave(data);
      } else {
        // 新規作成
        const data: CreateRequest = {
          date, type, parentCategory, childCategory, storeName, persons,
          amount: amountNum, memo,
        };
        await onSave(data);
      }
    } catch (err) {
      // 通信エラーは原因が分かりにくいので定型文にする。入力チェックなど API のエラーはそのまま表示
      setError(err instanceof ConnectionError || !(err instanceof Error)
        ? '保存に失敗しました。もう一度保存してください'
        : err.message);
      setLoading(false);
      return;
    }
    setLoading(false);

    if (keepOpen) {
      // 日付・種別・使用者は残し、それ以外を空にして次の入力へ
      setAmount('');
      setParentCategory('');
      setChildCategory('');
      setStoreName('');
      setMemo('');
      setNotice('保存しました。続けて入力できます');
      setSavedAny(true);
      amountRef.current?.focus();
    } else {
      onClose();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submit(false);
  };

  const canDelete = record !== null && onDelete !== undefined;

  const closeDeleteConfirm = () => {
    setConfirmingDelete(false);
    setDeleteError('');
  };

  const handleDelete = async () => {
    if (!record || !onDelete || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await onDelete(record.id);
    } catch (err) {
      setDeleteError(err instanceof ConnectionError || !(err instanceof Error)
        ? '削除に失敗しました。もう一度削除してください'
        : err.message);
      setDeleting(false);
      return;
    }
    setDeleting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={ids.title}
        tabIndex={-1}
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-lg bg-white shadow-lg focus:outline-none"
      >
        <div className="shrink-0 border-b px-5 py-3 flex items-center justify-between">
          <h3 id={ids.title} className="text-lg font-bold text-gray-900">
            {record ? 'レコード編集' : '新規作成'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="閉じる"
            className="text-gray-500 hover:text-gray-700 text-xl disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        {/* 入力欄だけがスクロールし、ボタンの行は下端に留まる */}
        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            {/* 金額 */}
            <div>
              <label htmlFor={ids.amount} className={labelClass}>金額 *</label>
              <input
                ref={amountRef}
                id={ids.amount}
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={amount}
                onChange={e => { setAmount(e.target.value); setNotice(''); }}
                placeholder="0"
                className={inputClass}
              />
            </div>

            {/* 種別 */}
            <div role="radiogroup" aria-labelledby={ids.type}>
              <span id={ids.type} className={labelClass}>種別 *</span>
              <div className="flex gap-4">
                <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                  <input type="radio" name="type" value="expense" checked={type === 'expense'} onChange={() => handleTypeChange('expense')} className="accent-red-500" />
                  <span className="text-red-600">支出</span>
                </label>
                <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                  <input type="radio" name="type" value="income" checked={type === 'income'} onChange={() => handleTypeChange('income')} className="accent-green-500" />
                  <span className="text-green-600">収入</span>
                </label>
              </div>
            </div>

            {/* 親カテゴリ */}
            <div>
              <label htmlFor={ids.parent} className={labelClass}>親カテゴリ *</label>
              <select
                ref={parentRef}
                id={ids.parent}
                value={parentCategory}
                onChange={e => handleParentChange(e.target.value)}
                className={inputClass}
              >
                <option value="">選択してください</option>
                {parentCategories.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* 子カテゴリ（必須。子カテゴリの無い親カテゴリは登録できない） */}
            {childCategories.length > 0 && (
              <div>
                <label htmlFor={ids.child} className={labelClass}>子カテゴリ *</label>
                <select
                  ref={childRef}
                  id={ids.child}
                  value={childCategory}
                  onChange={e => setChildCategory(e.target.value)}
                  className={inputClass}
                >
                  <option value="">選択してください</option>
                  {childCategories.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            )}

            {/* 日付 */}
            <div>
              <label htmlFor={ids.date} className={labelClass}>日付 *</label>
              <input
                ref={dateRef}
                id={ids.date}
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className={inputClass}
              />
            </div>

            {/* メンバー */}
            {members.length > 0 && (
              <div role="group" aria-labelledby={ids.persons}>
                <span id={ids.persons} className={labelClass}>使用者</span>
                <div className="flex flex-wrap gap-2">
                  {members.map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => togglePerson(m.name)}
                      aria-pressed={persons.includes(m.name)}
                      className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                        persons.includes(m.name)
                          ? 'bg-blue-100 border-blue-400 text-blue-700'
                          : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 店名: 過去の明細の店名を候補に出す */}
            <div>
              <label htmlFor={ids.store} className={labelClass}>店名</label>
              <input
                id={ids.store}
                type="text"
                list={ids.storeList}
                autoComplete="off"
                value={storeName}
                onChange={e => setStoreName(e.target.value)}
                placeholder="任意"
                className={inputClass}
              />
              <datalist id={ids.storeList}>
                {storeNames.map(name => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>

            {/* メモ */}
            <div>
              <label htmlFor={ids.memo} className={labelClass}>メモ</label>
              <input
                id={ids.memo}
                type="text"
                value={memo}
                onChange={e => setMemo(e.target.value)}
                placeholder="任意"
                className={inputClass}
              />
            </div>

          </div>

          <div className="shrink-0 border-t px-5 py-3">
            {error && <p role="alert" className="mb-2 text-red-600 text-sm">{error}</p>}
            <p role="status" className={notice ? 'mb-2 text-green-600 text-sm' : 'sr-only'}>{notice}</p>

            {/* ボタン: スマホ幅でも1行に収める */}
            <div className="flex items-center gap-2">
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  disabled={loading}
                  className="whitespace-nowrap px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors disabled:opacity-50"
                >
                  削除
                </button>
              )}
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  className="whitespace-nowrap px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-md transition-colors disabled:opacity-50"
                >
                  {savedAny ? '閉じる' : 'キャンセル'}
                </button>
                {isCreate && (
                  <button
                    type="button"
                    onClick={() => void submit(true)}
                    disabled={loading}
                    className="whitespace-nowrap px-3 py-2 text-sm text-blue-600 border border-blue-600 hover:bg-blue-50 rounded-md transition-colors disabled:opacity-50"
                  >
                    保存して続ける
                  </button>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="whitespace-nowrap px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50"
                >
                  {loading ? '保存中...' : '保存'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>

      {confirmingDelete && record && (
        <DeleteConfirmDialog
          message={`${record.date} ${record.parentCategory} ¥${fmt(record.amount)} を削除しますか？`}
          onConfirm={() => void handleDelete()}
          onCancel={closeDeleteConfirm}
          loading={deleting}
          error={deleteError}
        />
      )}
    </div>
  );
}
