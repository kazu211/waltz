import { useId, useRef, type ReactNode } from 'react';
import { useFocusTrap } from '../lib/useFocusTrap';

interface Props {
  title: string;
  /** 保存・登録の最中（閉じる操作を受け付けない） */
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * 固定費のモーダルの枠（背景・見出し・閉じるボタン）。
 * Esc で閉じる、Tab のフォーカスを中に閉じ込める、閉じたら開く前の要素にフォーカスを戻す、をまとめて受け持つ。
 */
export default function FixedCostModalFrame({ title, busy, onClose, children }: Props) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, { onEscape: onClose, escapeDisabled: busy });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="bg-white rounded-lg shadow-lg w-full max-w-lg max-h-[90vh] overflow-y-auto focus:outline-none"
      >
        <div className="sticky top-0 bg-white border-b px-5 py-3 flex items-center justify-between">
          <h3 id={titleId} className="text-lg font-bold text-gray-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="閉じる"
            className="text-gray-400 hover:text-gray-600 text-xl disabled:opacity-50"
          >✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
