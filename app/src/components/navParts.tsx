import type { SelectHTMLAttributes } from 'react';

/** ‹ › の線画 */
function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={direction === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
    </svg>
  );
}

/** 前後へ1つ送る矢印ボタン（MonthNav・YearNav で共用） */
export function ArrowButton({ direction, label, onClick }: {
  direction: 'left' | 'right';
  /** 読み上げとツールチップの文言（「前の月」など） */
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <Chevron direction={direction} />
    </button>
  );
}

/** 年・月・使用者の切り替えに使うプルダウン（見た目をそろえた select） */
export function NavSelect({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`h-8 shrink-0 rounded border border-gray-300 bg-white px-1 text-sm font-bold text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${className}`}
    />
  );
}
