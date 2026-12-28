import { useId } from 'react';
import { useData } from '../contexts/data-context';
import { NO_CHILD_LABEL, hasNamedChildren, type CategoryCompareGroup, type CategoryCompareItem } from '../lib/aggregate';
import { categoryColor } from '../lib/categoryColor';
import { formatDiff, formatSignedYen, formatYen } from '../lib/format';
import type { CollapsedParents } from '../lib/useCollapsedParents';
import type { TransactionType } from '../types';
import DisclosureMark from './DisclosureMark';

interface Props {
  /** 親カテゴリごとの比較（lib/aggregate.ts の compareCategories の結果。並びはそのまま出す） */
  groups: CategoryCompareGroup[];
  /** 選んだ期間の名前（12月、2026年）。列見出しになる */
  labelA: string;
  /** 比べる相手の名前（11月、25年12月、2025年）。列見出しになる */
  labelB: string;
  /** 収入か支出か（閉じた親は種別ごとに覚える） */
  type: TransactionType;
  /** 親ごとの開閉（useCollapsedParents の結果）。子のある親の行を押すと、その子を開閉する */
  collapse: CollapsedParents;
  /** 選んだ期間に記録があるか（既定 true）。false なら A の列と差を「-」にする */
  hasA?: boolean;
  /** 比べる相手の期間に記録があるか（既定 true）。false なら B の列と差を「-」にする */
  hasB?: boolean;
}

// 列見出しと全部の行で同じ列にする。スマホは名前を上の段に置き、金額3つを等分
const GRID = 'grid grid-cols-3 md:grid-cols-[minmax(0,1fr)_7rem_7rem_6.5rem] gap-x-3';
const NUM = 'text-right whitespace-nowrap tabular-nums';

interface RowProps {
  item: CategoryCompareItem;
  /** 表示する名前 */
  name: string;
  /** 親の行の丸の色（子の行は渡さない） */
  dotColor?: string;
  /** 親の行の名前の前に置く開閉の印（子の行は渡さない。子のない親は 'none' = 同じ幅の空の印） */
  mark?: 'open' | 'closed' | 'none';
  hasA: boolean;
  hasB: boolean;
}

const NONE = <span className="text-gray-500">-</span>;

/**
 * 1行の見える部分。
 * aria-hidden にして、読み上げは呼ぶ側が1文にまとめる（sr-only の文か、ボタンの aria-label）。
 * ボタンの中にも置くので、中身は span だけにする。
 */
function Row({ item, name, dotColor, mark, hasA, hasB }: RowProps) {
  const child = dotColor === undefined;
  return (
    <span aria-hidden="true" className={`${GRID} items-center gap-y-1 text-sm ${child ? 'py-1.5' : 'py-2.5'}`}>
      <span
        className={`col-span-3 md:col-span-1 flex min-w-0 items-center ${
          child ? 'pl-10 text-gray-700' : 'font-medium text-gray-900'
        }`}
      >
        {mark && <DisclosureMark state={mark} />}
        <span className="flex min-w-0 items-center gap-1.5">
          {!child && (
            <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} />
          )}
          <span className="truncate" title={name}>{name}</span>
        </span>
      </span>
      <span className={`${NUM} text-gray-900 ${child ? '' : 'font-medium'}`}>{hasA ? formatYen(item.a) : NONE}</span>
      <span className={`${NUM} text-gray-600`}>{hasB ? formatYen(item.b) : NONE}</span>
      <span className={`${NUM} text-gray-700`}>{hasA && hasB ? formatDiff(item.a - item.b) : NONE}</span>
    </span>
  );
}

/**
 * カテゴリ別の比較の一覧（月次の比較と年次の比較で共用）。
 * 「カテゴリ別」の見出しは呼ぶ側が置く。
 * 子のある親は行全体がボタンになり、押すとその子を開閉する（初期は開いている）。子のない親は押せない。
 */
export default function CategoryCompareList({
  groups, labelA, labelB, type, collapse, hasA = true, hasB = true,
}: Props) {
  const { categories } = useData();
  const baseId = useId();

  if (groups.length === 0) {
    return <p className="py-4 text-center text-gray-500">データがありません</p>;
  }

  // 記録の無い側は「記録なし」と読み、差は読まない
  const spoken = (name: string, item: CategoryCompareItem) => {
    const a = `${labelA} ${hasA ? formatYen(item.a) : '記録なし'}`;
    const b = `${labelB} ${hasB ? formatYen(item.b) : '記録なし'}`;
    const diff = hasA && hasB ? `、差 ${formatSignedYen(item.a - item.b)}` : '';
    return `${name} ${a}、${b}${diff}`;
  };

  return (
    <div>
      {/* 列見出し。期間の名前は各行の読み上げ用の文に入っているので、読み上げからは外す */}
      <div aria-hidden="true" className={`${GRID} border-b border-gray-200 pb-1.5 text-xs text-gray-600`}>
        <div className="hidden md:block" />
        <div className={NUM}>{labelA}</div>
        <div className={NUM}>{labelB}</div>
        <div className={NUM}>差</div>
      </div>
      <ul className="divide-y divide-gray-100">
        {groups.map((g, i) => {
          const dotColor = categoryColor(g.name, categories);
          const expandable = hasNamedChildren(g.children.map(c => c.name));
          const open = expandable && !collapse.isCollapsed(type, g.name);
          const childrenId = `${baseId}-${i}`;
          return (
            <li key={g.name}>
              {expandable ? (
                <button
                  type="button"
                  aria-label={spoken(g.name, g)}
                  aria-expanded={open}
                  aria-controls={open ? childrenId : undefined}
                  onClick={() => collapse.toggle(type, g.name)}
                  className="block w-full rounded-md text-left hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <Row item={g} name={g.name} dotColor={dotColor} mark={open ? 'open' : 'closed'} hasA={hasA} hasB={hasB} />
                </button>
              ) : (
                <>
                  <span className="sr-only">{spoken(g.name, g)}</span>
                  <Row item={g} name={g.name} dotColor={dotColor} mark="none" hasA={hasA} hasB={hasB} />
                </>
              )}
              {open && (
                <ul id={childrenId} className="pb-1.5">
                  {g.children.map(c => {
                    const name = c.name || NO_CHILD_LABEL;
                    return (
                      <li key={c.name}>
                        <span className="sr-only">{spoken(`${g.name} ${name}`, c)}</span>
                        <Row item={c} name={name} hasA={hasA} hasB={hasB} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
