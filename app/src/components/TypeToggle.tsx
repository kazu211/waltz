import { TYPE_LABEL } from '../lib/transactionType';
import type { TransactionType } from '../types';

interface ChipsProps<T extends string> {
  label: string;
  options: { id: T; label: string; activeClass: string }[];
  value: T;
  onChange: (id: T) => void;
}

/** 2〜3個の中から1つを選ぶ小さなチップ */
function ChipToggle<T extends string>({ label, options, value, onChange }: ChipsProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex gap-1">
      {options.map(o => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`px-3 py-1 text-xs rounded-full border whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            value === o.id ? o.activeClass : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const TYPES: { id: TransactionType; label: string; activeClass: string }[] = [
  { id: 'expense', label: TYPE_LABEL.expense, activeClass: 'bg-red-100 border-red-400 text-red-700' },
  { id: 'income', label: TYPE_LABEL.income, activeClass: 'bg-green-100 border-green-400 text-green-700' },
];

/** 支出 / 収入 の切り替え */
export default function TypeToggle({ value, onChange }: { value: TransactionType; onChange: (t: TransactionType) => void }) {
  return <ChipToggle label="支出と収入の切り替え" options={TYPES} value={value} onChange={onChange} />;
}
