interface Props {
  /** open=子が開いている（下向き）、closed=閉じている（右向き）、none=子が無い親（同じ幅の空き） */
  state: 'open' | 'closed' | 'none';
}

/**
 * 親カテゴリの名前の前に置く開閉の三角。飾りなので読み上げない（開閉の状態はボタンの aria-expanded が伝える）。
 * 子の無い親にも同じ幅の空きを置いて、名前の位置をそろえる。
 */
export default function DisclosureMark({ state }: Props) {
  if (state === 'none') return <span aria-hidden="true" className="mr-1 w-3 shrink-0" />;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      className={`mr-1 h-3 w-3 shrink-0 text-gray-500 transition-transform motion-reduce:transition-none ${
        state === 'open' ? 'rotate-90' : ''
      }`}
    >
      <path d="M4 2l5 4-5 4z" fill="currentColor" />
    </svg>
  );
}
