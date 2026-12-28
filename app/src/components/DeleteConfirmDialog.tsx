import { useId, useRef } from 'react';
import { useFocusTrap } from '../lib/useFocusTrap';

interface Props {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
  error?: string;
}

export default function DeleteConfirmDialog({ message, onConfirm, onCancel, loading, error }: Props) {
  const uid = useId();
  const messageId = `${uid}-message`;
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // 誤って削除しないよう、最初は「キャンセル」にフォーカスを置く
  useFocusTrap(dialogRef, { onEscape: onCancel, escapeDisabled: loading, initialFocusRef: cancelRef });

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4">
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={messageId}
        tabIndex={-1}
        className="bg-white rounded-lg shadow-lg w-full max-w-sm p-6 focus:outline-none"
      >
        <p id={messageId} className="text-gray-800 text-sm">{message}</p>
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-3 mt-6">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-md transition-colors disabled:opacity-50"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="px-4 py-2 text-sm text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors disabled:opacity-50"
          >
            {loading ? '削除中...' : '削除する'}
          </button>
        </div>
      </div>
    </div>
  );
}
