import type { KeyboardEvent } from 'react';

interface Props<T extends string> {
  tabs: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  /** tablist の名前 */
  ariaLabel: string;
  /**
   * id の元（英数字とハイフン。例 `monthly-view`）。
   * タブの id は `${idBase}-tab-${id}`、切り替わる中身（role="tabpanel"）の id は `${idBase}-panel` にする
   */
  idBase: string;
  className?: string;
}

/** 画面の中で表示を切り替える部品（左右キー・Home・End で移動できる） */
export default function ViewTabs<T extends string>({ tabs, value, onChange, ariaLabel, idBase, className = '' }: Props<T>) {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = tabs.findIndex(t => t.id === value);
    let to: number;
    if (e.key === 'ArrowRight') to = (at + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') to = (at + tabs.length - 1) % tabs.length;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = tabs.length - 1;
    else return;
    e.preventDefault();
    const next = tabs[to];
    onChange(next.id);
    // 選んだタブへフォーカスも移す
    e.currentTarget.querySelector<HTMLElement>(`[data-tab-id="${CSS.escape(next.id)}"]`)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={`inline-flex rounded-lg bg-gray-200 p-1 ${className}`}
    >
      {tabs.map(tab => {
        const selected = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${idBase}-tab-${tab.id}`}
            aria-controls={`${idBase}-panel`}
            data-tab-id={tab.id}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={`flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              selected ? 'bg-white text-blue-700 shadow' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
