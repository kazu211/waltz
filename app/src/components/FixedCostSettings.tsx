import { useState } from 'react';
import { useData } from '../contexts/data-context';
import { errorMessage } from '../lib/api';
import { sortFixedCosts, totalsByType } from '../lib/fixedCost';
import { formatSignedYen, formatYen } from '../lib/format';
import { TYPE_LABEL, TYPE_TEXT_CLASS } from '../lib/transactionType';
import type { FixedCost, FixedCostCreateRequest } from '../types';
import FixedCostFormModal from './FixedCostFormModal';
import DeleteConfirmDialog from './DeleteConfirmDialog';

/** 設定画面の「固定費」の節（一覧・追加・編集・削除） */
export default function FixedCostSettings() {
  const { fixedCosts, fixedCostsError, categories, members, createFixedCost, updateFixedCost, deleteFixedCost } = useData();
  const [formTarget, setFormTarget] = useState<FixedCost | null | undefined>(undefined); // undefined=閉, null=追加, 固定費=編集
  const [deleteTarget, setDeleteTarget] = useState<FixedCost | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const sorted = sortFixedCosts(fixedCosts);
  const monthlyTotals = totalsByType(fixedCosts);

  const handleSave = async (data: FixedCostCreateRequest) => {
    if (formTarget) await updateFixedCost({ id: formTarget.id, ...data });
    else await createFixedCost(data);
    setFormTarget(undefined);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteFixedCost(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(errorMessage(err, '削除に失敗しました。もう一度お試しください'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h3 className="text-base font-bold text-gray-800">固定費</h3>
          {/* 登録件数と毎月の合計（支出と収入を分ける。登録の無い種別は出さない） */}
          {monthlyTotals.map(t => (
            <p key={t.type} className="text-xs text-gray-600 whitespace-nowrap">
              {TYPE_LABEL[t.type]} {t.count}件 <span className={`font-medium ${TYPE_TEXT_CLASS[t.type]}`}>{formatYen(t.amount)}</span> / 月
            </p>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setFormTarget(null)}
          className="shrink-0 px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
        >
          ＋ 追加
        </button>
      </div>

      {fixedCostsError && (
        <p role="alert" className="text-sm text-red-600 mb-3">
          {fixedCostsError}。画面上部の更新ボタンでもう一度お試しください。
          {sorted.length > 0 && '（下は前に読み込んだ内容です）'}
        </p>
      )}

      {sorted.length === 0 ? (
        // 読み込めなかったときは「登録されていません」とは言わない（登録が無いのか分からないため）
        !fixedCostsError && (
          <p className="text-sm text-gray-500">
            固定費が登録されていません。家賃や通信費など、毎月くり返す収支を登録できます。
          </p>
        )
      ) : (
        <ul className="divide-y divide-gray-100">
          {sorted.map(f => (
            <li key={f.id} className="flex items-center gap-3 py-2.5">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{f.name}</p>
                <p className="text-xs text-gray-500 truncate">
                  毎月{f.day}日 ・ {f.parentCategory} / {f.childCategory}
                  {f.persons.length > 0 ? ` ・ ${f.persons.join(', ')}` : ''}
                </p>
              </div>
              <p className={`text-sm font-medium whitespace-nowrap ${TYPE_TEXT_CLASS[f.type]}`}>
                {formatSignedYen(f.type === 'income' ? f.amount : -f.amount)}
              </p>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setFormTarget(f)}
                  aria-label={`${f.name}を編集`}
                  className="text-xs text-blue-600 hover:underline"
                >編集</button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(f)}
                  aria-label={`${f.name}を削除`}
                  className="text-xs text-red-600 hover:underline"
                >削除</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-gray-500 mt-3">
        毎月の記録は、月次タブの「まとめて入力」から行います。
      </p>

      {formTarget !== undefined && (
        <FixedCostFormModal
          key={formTarget?.id ?? 'new'}
          fixedCost={formTarget}
          categories={categories}
          members={members}
          onSave={handleSave}
          onClose={() => setFormTarget(undefined)}
        />
      )}

      {deleteTarget && (
        <DeleteConfirmDialog
          message={`固定費「${deleteTarget.name}」を削除しますか？ これまでに記録した明細は消えません。`}
          onConfirm={handleDelete}
          onCancel={() => { setDeleteTarget(null); setDeleteError(''); }}
          loading={deleting}
          error={deleteError}
        />
      )}
    </div>
  );
}
