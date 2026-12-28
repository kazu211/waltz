import { useId, useState } from 'react';
import { useData } from '../contexts/data-context';
import { ConnectionError } from '../lib/api';
import { fixedCostDate, fixedCostStatuses, fixedCostToRecord, totalsByType, type FixedCostStatus } from '../lib/fixedCost';
import { formatSignedYen, formatYen } from '../lib/format';
import { TYPE_LABEL, TYPE_TEXT_CLASS } from '../lib/transactionType';
import type { KakeiboRecord } from '../types';
import FixedCostModalFrame from './FixedCostModalFrame';

interface Props {
  year: number;
  month: number;
  onClose: () => void;
}

/** 金額は 0 以上の整数だけ受け付ける（小数や空は null） */
const parseAmount = (value: string): number | null => {
  if (value.trim() === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 ? n : null;
};

/**
 * 行の2行目（12-10 ・ 通信費 / スマホ ・ 太郎）。使用者が空なら出さない。
 * 狭い画面で「・」や「/」が行の先頭に来ないように、その前は改行しない空白にする
 */
const detailText = (r: Pick<KakeiboRecord, 'date' | 'parentCategory' | 'childCategory' | 'persons'>) =>
  [
    r.date.slice(5),
    [r.parentCategory, r.childCategory].filter(Boolean).join('\u00a0/ '),
    r.persons.join(', '),
  ].filter(Boolean).join('\u00a0・ ');

/** 未入力の固定費を、その月の明細としてまとめて登録する */
export default function FixedCostBulkModal({ year, month, onClose }: Props) {
  const { records, fixedCosts, refreshing, createRecord } = useData();
  const uid = useId();
  const [checks, setChecks] = useState<Record<string, boolean>>({}); // 利用者が変えたチェック（固定費の id ごと）
  const [amounts, setAmounts] = useState<Record<string, string>>({}); // 今回だけ直した金額
  const [created, setCreated] = useState<Record<string, KakeiboRecord>>({}); // この画面で登録した明細（固定費の id ごと）
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

  // この画面で登録した固定費は、金額を直していても入力済みとして扱う（やり直しで二重登録しないため）。
  // 登録した明細がほかの固定費に対応付かないように、判定からは除く
  const createdIds = new Set(Object.values(created).map(r => r.id));
  const rows = fixedCostStatuses(
    fixedCosts, records.filter(r => !createdIds.has(r.id)), year, month,
  ).map((s): FixedCostStatus => {
    const record = created[s.fixedCost.id];
    return record ? { fixedCost: s.fixedCost, record } : s;
  });

  const amountText = (s: FixedCostStatus) => amounts[s.fixedCost.id] ?? String(s.fixedCost.amount);
  // 似た明細がある固定費は、二重登録を防ぐため初めはチェックを外しておく
  const isChecked = (s: FixedCostStatus) => !s.record && (checks[s.fixedCost.id] ?? !s.similar);
  const targets = rows.filter(isChecked);
  const hasInvalidAmount = targets.some(s => parseAmount(amountText(s)) === null);

  // 登録する分の合計（種別ごと。対象が0件の種別は出さない）
  const totals = totalsByType(
    targets.map(s => ({ type: s.fixedCost.type, amount: parseAmount(amountText(s)) ?? 0 })),
  );

  const handleSubmit = async () => {
    if (targets.length === 0 || hasInvalidAmount) return;
    setError('');
    setSubmitting(true);
    let done = 0;
    try {
      // 1件ずつ順に登録する。失敗したらそこで止め、自動ではやり直さない（二重登録を避けるため）
      for (const s of targets) {
        setProgress(`${done + 1} / ${targets.length} 件目を登録中...`);
        try {
          const record = await createRecord(fixedCostToRecord(s.fixedCost, year, month, parseAmount(amountText(s))!));
          setCreated(prev => ({ ...prev, [s.fixedCost.id]: record }));
        } catch (err) {
          const name = `「${s.fixedCost.name}」`;
          const reason = err instanceof ConnectionError || !(err instanceof Error)
            ? `${name}を登録できたか確認できませんでした。二重登録を防ぐため、いったん閉じて、画面上部の更新ボタンで一覧を確かめてからやり直してください。`
            : `${name}の登録に失敗しました（${err.message}）。`;
          setError(`${reason}${done > 0 ? `それより前の ${done}件は登録済みです。` : ''}`);
          return;
        }
        done++;
      }
      onClose();
    } finally {
      setSubmitting(false);
      setProgress('');
    }
  };

  return (
    <FixedCostModalFrame title={`${month}月の固定費をまとめて入力`} busy={submitting} onClose={onClose}>
      <div className="p-5 space-y-4">
        <p className="text-xs text-gray-500">
          金額はこの場で直せます（今回だけの変更で、固定費の登録内容は変わりません）。
        </p>

        <ul className="divide-y divide-gray-100 border border-gray-200 rounded-md">
          {rows.map(s => {
            const f = s.fixedCost;
            if (s.record) {
              return (
                <li key={f.id} className="flex items-center gap-3 px-3 py-2.5 bg-gray-50">
                  {/* 名前の位置を、チェック欄のある行とそろえる */}
                  <span className="w-4 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{f.name}</p>
                    <p className="text-xs text-gray-500 break-keep break-words">{detailText(s.record)}</p>
                  </div>
                  <p className="shrink-0 text-xs text-gray-500">
                    入力済み <span className={`text-sm ${TYPE_TEXT_CLASS[f.type]}`}>{formatSignedYen(f.type === 'income' ? s.record.amount : -s.record.amount)}</span>
                  </p>
                </li>
              );
            }
            const checked = isChecked(s);
            const invalid = checked && parseAmount(amountText(s)) === null;
            const similarId = `${uid}-similar-${f.id}`;
            return (
              <li key={f.id} className="px-3 py-2.5">
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={submitting}
                      onChange={() => setChecks(prev => ({ ...prev, [f.id]: !checked }))}
                      aria-describedby={s.similar ? similarId : undefined}
                      className="accent-blue-600 w-4 h-4 shrink-0"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-gray-800 truncate">{f.name}</span>
                      <span className="block text-xs text-gray-500 break-keep break-words">
                        {detailText({ ...f, date: fixedCostDate(f, year, month) })}
                      </span>
                    </span>
                  </label>
                  <span className="shrink-0 flex items-center gap-1">
                    <span className={`text-sm ${TYPE_TEXT_CLASS[f.type]}`}>{f.type === 'income' ? '+¥' : '\u2212¥'}</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      aria-label={`${f.name}の金額`}
                      aria-invalid={invalid}
                      value={amountText(s)}
                      disabled={!checked || submitting}
                      onChange={e => setAmounts(prev => ({ ...prev, [f.id]: e.target.value }))}
                      className={`w-28 px-2 py-1.5 border rounded-md text-sm text-right focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:text-gray-400 ${
                        invalid ? 'border-red-400' : 'border-gray-300'
                      }`}
                    />
                  </span>
                </div>
                {s.similar && (
                  <p id={similarId} className="mt-1 pl-7 text-xs text-gray-600 break-words">
                    似た明細: {[s.similar.date.slice(5), s.similar.storeName || s.similar.memo, formatYen(s.similar.amount)]
                      .filter(Boolean).join(' ')}
                  </p>
                )}
              </li>
            );
          })}
        </ul>

        {targets.length > 0 && !hasInvalidAmount && (
          <dl className="space-y-0.5 text-sm text-gray-600">
            {totals.map(t => (
              <div key={t.type} className="flex justify-end gap-2">
                <dt>{TYPE_LABEL[t.type]}の合計（{t.count}件）</dt>
                <dd className={`font-medium ${TYPE_TEXT_CLASS[t.type]}`}>{formatYen(t.amount)}</dd>
              </div>
            ))}
          </dl>
        )}
        {hasInvalidAmount && <p role="alert" className="text-red-600 text-sm">金額は 0 以上の整数で入力してください</p>}
        {error && <p role="alert" className="text-red-600 text-sm">{error}</p>}

        <div className="flex items-center justify-end gap-3 pt-2">
          {progress && <span className="text-xs text-gray-500 mr-auto">{progress}</span>}
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-md transition-colors disabled:opacity-50"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || refreshing || targets.length === 0 || hasInvalidAmount}
            className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50"
          >
            {submitting ? '登録中...' : refreshing ? '更新中...' : `${targets.length}件を登録`}
          </button>
        </div>
      </div>
    </FixedCostModalFrame>
  );
}
