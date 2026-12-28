import { useRecordForm } from '../contexts/record-form-context';

/**
 * 画面右下の追加ボタン（月次・年次のすべての表示に出す）。
 * スマホは下部タブの上の丸いボタン、PC は「＋ 追加」のボタン。
 * 下部タブ（z-40）と入力フォーム（z-50）より下に置く。
 */
export default function AddRecordFab() {
  const { openCreate } = useRecordForm();
  return (
    <button
      type="button"
      onClick={() => openCreate()}
      aria-label="明細を追加"
      className="fixed z-30 right-4 bottom-[calc(4.5rem+1px+env(safe-area-inset-bottom))] flex h-14 w-14 items-center justify-center gap-1 rounded-full bg-blue-600 text-white shadow-lg transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 md:right-6 md:bottom-6 md:h-12 md:w-auto md:rounded-lg md:px-5"
    >
      <span aria-hidden="true" className="text-2xl leading-none md:text-sm md:font-medium">＋</span>
      <span aria-hidden="true" className="hidden text-sm font-medium md:inline">追加</span>
    </button>
  );
}
