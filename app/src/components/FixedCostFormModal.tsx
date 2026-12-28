import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import FixedCostModalFrame from './FixedCostModalFrame';
import { errorMessage } from '../lib/api';
import { TYPE_LABEL, TYPE_TEXT_CLASS } from '../lib/transactionType';
import type { CategoryRecord, FixedCost, FixedCostCreateRequest, MemberRecord, TransactionType } from '../types';

interface Props {
  fixedCost: FixedCost | null; // null = 新規追加
  categories: CategoryRecord[];
  members: MemberRecord[];
  onSave: (data: FixedCostCreateRequest) => Promise<void>;
  onClose: () => void;
}

const inputClass = 'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent';
const labelClass = 'block text-sm font-medium text-gray-700 mb-1';

/** 固定費の追加・編集フォーム */
export default function FixedCostFormModal({ fixedCost, categories, members, onSave, onClose }: Props) {
  const id = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(fixedCost?.name ?? '');
  const [type, setType] = useState<TransactionType>(fixedCost?.type ?? 'expense');
  const [parentCategory, setParentCategory] = useState(fixedCost?.parentCategory ?? '');
  const [childCategory, setChildCategory] = useState(fixedCost?.childCategory ?? '');
  const [amount, setAmount] = useState(fixedCost ? String(fixedCost.amount) : '');
  const [day, setDay] = useState(fixedCost ? String(fixedCost.day) : '1');
  const [persons, setPersons] = useState<string[]>(fixedCost ? [...fixedCost.persons] : []);
  const [storeName, setStoreName] = useState(fixedCost?.storeName ?? '');
  const [memo, setMemo] = useState(fixedCost?.memo ?? '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  // 選択中の種別に対応するカテゴリのみ表示
  const filteredCategories = categories.filter(c => c.type === type);
  const parentCategories = [...new Set(filteredCategories.map(c => c.parentCategory))];
  const childCategories = filteredCategories
    .filter(c => c.parentCategory === parentCategory && c.childCategory)
    .map(c => c.childCategory);

  // メンバーから消えた人が残っていても、外せるように選択肢に出す
  const personNames = [...new Set([...members.map(m => m.name), ...(fixedCost?.persons ?? [])])];

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    setParentCategory('');
    setChildCategory('');
  };

  const handleParentChange = (value: string) => {
    setParentCategory(value);
    setChildCategory('');
  };

  const togglePerson = (person: string) => {
    setPersons(prev => (prev.includes(person) ? prev.filter(p => p !== person) : [...prev, person]));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    if (!trimmedName) { setError('名前を入力してください'); return; }
    if (!parentCategory) { setError('親カテゴリを選択してください'); return; }
    if (!childCategory) { setError('子カテゴリを選択してください'); return; }
    const amountNum = Number(amount);
    if (!amount || !Number.isInteger(amountNum) || amountNum < 0) { setError('金額を正しく入力してください'); return; }
    const dayNum = Number(day);
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 31) { setError('毎月の日付は 1〜31 で選択してください'); return; }

    setLoading(true);
    try {
      await onSave({
        name: trimmedName,
        type, parentCategory, childCategory, storeName, persons,
        amount: amountNum, day: dayNum, memo,
      });
    } catch (err) {
      setError(errorMessage(err, fixedCost
        ? '保存に失敗しました。もう一度保存してください'
        : '登録できたか確認できませんでした。二重登録を防ぐため、いったん閉じて、画面上部の更新ボタンで一覧を確かめてからやり直してください。'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <FixedCostModalFrame title={fixedCost ? '固定費の編集' : '固定費の追加'} busy={loading} onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {/* 名前 */}
        <div>
          <label htmlFor={`${id}-name`} className={labelClass}>名前 *</label>
          <input
            ref={nameRef}
            id={`${id}-name`}
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="例: 家賃"
            className={inputClass}
          />
        </div>

        {/* 種別 */}
        <div role="radiogroup" aria-labelledby={`${id}-type-label`}>
          <span id={`${id}-type-label`} className={labelClass}>種別 *</span>
          <div className="flex gap-4">
            <label className="flex items-center gap-1.5 text-sm cursor-pointer">
              <input type="radio" name={`${id}-type`} value="expense" checked={type === 'expense'} onChange={() => handleTypeChange('expense')} className="accent-red-500" />
              <span className={TYPE_TEXT_CLASS.expense}>{TYPE_LABEL.expense}</span>
            </label>
            <label className="flex items-center gap-1.5 text-sm cursor-pointer">
              <input type="radio" name={`${id}-type`} value="income" checked={type === 'income'} onChange={() => handleTypeChange('income')} className="accent-green-500" />
              <span className={TYPE_TEXT_CLASS.income}>{TYPE_LABEL.income}</span>
            </label>
          </div>
        </div>

        {/* 親カテゴリ */}
        <div>
          <label htmlFor={`${id}-parent`} className={labelClass}>親カテゴリ *</label>
          <select id={`${id}-parent`} value={parentCategory} onChange={e => handleParentChange(e.target.value)} className={inputClass}>
            <option value="">選択してください</option>
            {parentCategories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* 子カテゴリ */}
        {childCategories.length > 0 && (
          <div>
            <label htmlFor={`${id}-child`} className={labelClass}>子カテゴリ *</label>
            <select id={`${id}-child`} value={childCategory} onChange={e => setChildCategory(e.target.value)} className={inputClass}>
              <option value="">選択してください</option>
              {childCategories.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          {/* 金額 */}
          <div>
            <label htmlFor={`${id}-amount`} className={labelClass}>金額 *</label>
            <input
              id={`${id}-amount`}
              type="number"
              min="0"
              inputMode="numeric"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0"
              className={inputClass}
            />
          </div>

          {/* 毎月の日付 */}
          <div>
            <label htmlFor={`${id}-day`} className={labelClass}>毎月の日付 *</label>
            <select id={`${id}-day`} value={day} onChange={e => setDay(e.target.value)} className={inputClass}>
              {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                <option key={d} value={d}>{d}日</option>
              ))}
            </select>
          </div>
        </div>
        <p className="text-xs text-gray-500 -mt-2">
          金額は毎月の基本の額です（記録するときに月ごとに直せます）。その月に無い日付は月末になります。
        </p>

        {/* 使用者 */}
        {personNames.length > 0 && (
          <div role="group" aria-labelledby={`${id}-persons-label`}>
            <span id={`${id}-persons-label`} className={labelClass}>使用者</span>
            <div className="flex flex-wrap gap-2">
              {personNames.map(p => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={persons.includes(p)}
                  onClick={() => togglePerson(p)}
                  className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                    persons.includes(p)
                      ? 'bg-blue-100 border-blue-400 text-blue-700'
                      : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 店名 */}
        <div>
          <label htmlFor={`${id}-store`} className={labelClass}>店名</label>
          <input id={`${id}-store`} type="text" value={storeName} onChange={e => setStoreName(e.target.value)} placeholder="任意" className={inputClass} />
        </div>

        {/* メモ */}
        <div>
          <label htmlFor={`${id}-memo`} className={labelClass}>メモ</label>
          <input id={`${id}-memo`} type="text" value={memo} onChange={e => setMemo(e.target.value)} placeholder="任意" className={inputClass} />
        </div>

        {error && <p role="alert" className="text-red-600 text-sm">{error}</p>}

        {/* ボタン */}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-md transition-colors disabled:opacity-50"
          >
            キャンセル
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50"
          >
            {loading ? '保存中...' : '保存'}
          </button>
        </div>
      </form>
    </FixedCostModalFrame>
  );
}
