import { Fragment, useId, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useData } from '../../contexts/data-context';
import { NO_CHILD_LABEL, hasNamedChildren } from '../../lib/aggregate';
import { categoryColor } from '../../lib/categoryColor';
import { formatShare, formatYen } from '../../lib/format';
import { TYPE_LABEL } from '../../lib/transactionType';
import type { CollapsedParents } from '../../lib/useCollapsedParents';
import { useStickyState } from '../../lib/useStickyState';
import { amountAxis, categoryMonthMatrix, monthlyAverage, type CategoryMonthRow } from '../../lib/yearly';
import DisclosureMark from '../DisclosureMark';
import InfoTip from '../InfoTip';
import TypeToggle from '../TypeToggle';
import type { KakeiboRecord, TransactionType } from '../../types';
import { useMonthTicks } from './useMonthTicks';

interface Props {
  /** 表示中の年の明細（使用者で絞り込み済み） */
  yearRecords: KakeiboRecord[];
  /** 記録のある月の数（月平均の割る数） */
  recordedMonthCount: number;
  /** 親ごとの子の開閉 */
  collapse: CollapsedParents;
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

const chipBase =
  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const chipOff = 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50';
const chipOn = 'bg-blue-100 border-blue-400 text-blue-700';

// 表のセル。16列を PC の幅に収めるため、余白を詰める
const CELL = 'px-1 py-2 text-right';
// 月の列はさらに詰める（文字を小さくし、¥ を付けない）
const MONTH_CELL = 'text-[11px] last:pr-2';

/** 表の金額。0 は値なし。plain は ¥ を付けない（月の列） */
function Cell0({ value, plain = false, className = '' }: { value: number; plain?: boolean; className?: string }) {
  return value === 0
    ? <td className={`${CELL} text-gray-500 ${className}`}>-</td>
    : <td className={`${CELL} ${className}`}>{plain ? value.toLocaleString('ja-JP') : formatYen(value)}</td>;
}

/** 推移のカテゴリ別: 「カテゴリ別の推移」（月ごとの金額をカテゴリで積み上げた棒）と「カテゴリ別の金額」（カテゴリ × 月 の表） */
export default function YearCategory({ yearRecords, recordedMonthCount, collapse }: Props) {
  const { categories } = useData();
  const baseId = useId();
  // 支出/収入と選んだカテゴリは、月次タブへ行って戻っても保つ
  const [type, setType] = useStickyState<TransactionType>('yearly.category.type', 'expense');
  const [picked, setPicked] = useStickyState('yearly.category.picked', '');
  const { monthTicks, onResize } = useMonthTicks();

  const typeLabel = TYPE_LABEL[type];
  // 親カテゴリ × 月（年間の金額順）
  const parents = useMemo(() => categoryMonthMatrix(yearRecords, type), [yearRecords, type]);
  const names = parents.map(p => p.name);
  // 年や使用者を変えて、選んでいたカテゴリが無くなったら「すべて」に戻す
  const selected = names.includes(picked) ? picked : '';
  // グラフと表に出す親カテゴリ（「すべて」は全部、1つ選んだときはその親だけ）
  const shown = selected ? parents.filter(p => p.name === selected) : parents;
  // 表の親の行と、そのすぐ下に出す子の行（子はいつも計算し、親が開いているときだけ描く）
  const groups = useMemo(
    () => shown.map(p => ({
      parent: p,
      children: categoryMonthMatrix(yearRecords, type, p.name),
    })),
    [shown, yearRecords, type],
  );
  // 合計の行は親の行だけの合計（子を足して二重にしない）
  const monthTotals = MONTHS.map(m => shown.reduce((s, r) => s + r.months[m - 1], 0));
  // グラフの縦軸: 出している親の積み上げのいちばん高い月に合わせる
  const amountMax = Math.max(0, ...monthTotals);
  const axis = useMemo(() => amountAxis(amountMax), [amountMax]);
  const total = shown.reduce((s, r) => s + r.total, 0);
  // 構成比の分母は、種別（支出/収入）の全体。親を1つ選んでも「すべて」のときと同じ値になる
  const typeTotal = parents.reduce((s, r) => s + r.total, 0);
  const totalAverage = monthlyAverage(total, recordedMonthCount);

  // グラフのデータはいつも全部の親を持つ（棒の出し分けは下の hide でする）
  const chartData = MONTHS.map(m => {
    const row: Record<string, string | number> = { name: `${m}月` };
    for (const p of parents) row[p.name] = p.months[m - 1];
    return row;
  });

  const changeType = (next: TransactionType) => {
    setType(next);
    setPicked('');
  };

  const th = 'px-1 py-2.5 font-medium text-gray-500 text-right';
  // カテゴリ名の列は左に固定（横スクロールしても見える）
  const stickyBase = 'sticky left-0 z-10 text-left border-r border-gray-100';
  const stickyCol = `${stickyBase} px-2 py-2`;

  // 親の行のカテゴリ名の中身の形（開閉のボタンと、子の無い親で同じ。スマホは押しやすい高さにする）
  const parentName = 'flex w-full min-h-11 md:min-h-0 items-center px-2 py-2 text-left font-medium';

  /**
   * 表の1行。
   * 親の行: toggle を渡すと、カテゴリ名のセルが子を開閉するボタンになる（渡さなければ子の無い親）。
   * 子の行: parent（親の名前）と id を渡す（字下げ）。
   */
  const renderRow = (
    r: CategoryMonthRow,
    opts: { parent?: string; id?: string; toggle?: { open: boolean; controls: string; onClick: () => void } } = {},
  ) => {
    const { parent, id, toggle } = opts;
    const child = parent !== undefined;
    const avg = monthlyAverage(r.total, recordedMonthCount);
    const label = (
      <>
        <DisclosureMark state={toggle ? (toggle.open ? 'open' : 'closed') : 'none'} />
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: categoryColor(r.name, categories) }} />
          {r.name}
        </span>
      </>
    );
    return (
      <tr key={child ? `${parent}\u0000${r.name}` : r.name} id={id} className={child ? 'text-gray-700' : ''}>
        {child ? (
          <th scope="row" className={`${stickyCol} bg-white pl-6 font-normal`}>{r.name || NO_CHILD_LABEL}</th>
        ) : (
          // 親のセルは余白を 0 にして、中のボタン（または同じ形の span）が余白を持つ。背景は白のまま（横スクロールで下の数字が透けない）
          <th scope="row" className={`${stickyBase} bg-white p-0 font-medium`}>
            {toggle ? (
              <button
                type="button"
                aria-expanded={toggle.open}
                aria-controls={toggle.open ? toggle.controls : undefined}
                onClick={toggle.onClick}
                className={`${parentName} hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500`}
              >
                {label}
              </button>
            ) : (
              <span className={parentName}>{label}</span>
            )}
          </th>
        )}
        <Cell0 value={r.total} className={child ? '' : 'font-medium'} />
        <td className={`${CELL} text-gray-700`}>{avg !== null ? formatYen(avg) : '-'}</td>
        <td className={`${CELL} border-r border-gray-200 pr-2 text-gray-700`}>{formatShare(r.total, typeTotal)}</td>
        {MONTHS.map(m => <Cell0 key={m} plain value={r.months[m - 1]} className={MONTH_CELL} />)}
      </tr>
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg shadow p-3 sm:p-5">
        <h3 className="mb-3 text-base font-bold text-gray-800">カテゴリ別の推移</h3>
        <div className="mb-3">
          <TypeToggle value={type} onChange={changeType} />
        </div>

        {names.length === 0 ? (
          <p className="text-center text-gray-500 py-8">{typeLabel}の記録がありません</p>
        ) : (
          <>
            {/* チップは凡例も兼ねる（色は親カテゴリごとに固定） */}
            <div role="group" aria-label="カテゴリ" className="flex flex-wrap gap-1.5 mb-3">
              <button type="button" aria-pressed={selected === ''} onClick={() => setPicked('')} className={`${chipBase} ${selected === '' ? chipOn : chipOff}`}>
                すべて
              </button>
              {names.map(name => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={selected === name}
                  onClick={() => setPicked(name)}
                  className={`${chipBase} ${selected === name ? chipOn : chipOff}`}
                >
                  <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: categoryColor(name, categories) }} />
                  {name}
                </button>
              ))}
            </div>
            <ResponsiveContainer width="100%" height={320} onResize={onResize} className="overflow-hidden">
              {/* key: 親の並びが変わったら（使用者・年・支出/収入の切り替え）グラフを作り直す。
                  作り直さないと、前から残っている棒が積み上げの下に居座り、チップの順とずれる */}
              <BarChart key={`${type}\u0000${names.join('\u0000')}`} data={chartData} margin={{ top: 5, left: 0, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} ticks={monthTicks} interval={0} />
                <YAxis width={axis.width} ticks={axis.ticks} domain={axis.domain} interval={0} tickFormatter={axis.tickFormatter} tick={{ fontSize: 11 }} />
                <Tooltip
                  cursor={{ fill: 'rgba(0, 0, 0, 0.05)' }}
                  content={({ active, label }) => {
                    const at = active ? MONTHS.findIndex(m => `${m}月` === label) : -1;
                    if (at < 0) return null;
                    const items = shown.filter(p => p.months[at] !== 0);
                    return (
                      <div className="rounded border border-gray-200 bg-white px-3 py-2 text-xs shadow">
                        <p className="mb-1 font-bold text-gray-800">{MONTHS[at]}月</p>
                        {items.map(p => (
                          <p key={p.name} className="flex items-center justify-between gap-4">
                            <span className="inline-flex items-center gap-1.5 text-gray-600">
                              <span aria-hidden="true" className="h-2 w-2 rounded-sm" style={{ backgroundColor: categoryColor(p.name, categories) }} />
                              {p.name}
                            </span>
                            <span className="text-gray-900">{formatYen(p.months[at])}</span>
                          </p>
                        ))}
                        {shown.length > 1 && (
                          <p className="mt-1 flex justify-between gap-4 border-t border-gray-200 pt-1 font-bold text-gray-900">
                            <span>合計</span>
                            <span>{formatYen(shown.reduce((s, p) => s + p.months[at], 0))}</span>
                          </p>
                        )}
                      </div>
                    );
                  }}
                />
                {/* 棒はいつも全部の親をチップの並びの順で置き、選んでいない親は hide で隠す。
                    選んだ親だけを置くと、「すべて」に戻したときにその親が積み上げの一番下に残る */}
                {parents.map(p => (
                  <Bar
                    key={p.name}
                    dataKey={p.name}
                    stackId="category"
                    fill={categoryColor(p.name, categories)}
                    maxBarSize={32}
                    hide={selected !== '' && p.name !== selected}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </>
        )}
      </div>

      {names.length > 0 && (
        <div className="bg-white rounded-lg shadow">
          <h3 className="px-3 sm:px-5 pt-3 sm:pt-4 pb-2 text-base font-bold text-gray-800">{selected || 'カテゴリ別'}の金額</h3>
          <div className="overflow-x-auto">
            {/* 列は カテゴリ / 年間 / 月平均 / 構成比 / 1〜12月。狭い画面でも年間が最初に見える */}
            <table className="w-full text-xs tabular-nums whitespace-nowrap">
              <caption className="sr-only">
                {selected || 'カテゴリ別'}の月ごとの{typeLabel}
              </caption>
              <thead className="bg-gray-50 border-y">
                <tr>
                  <th scope="col" className={`${stickyCol} bg-gray-50 font-medium text-gray-500`}>カテゴリ</th>
                  <th scope="col" className={th}>年間</th>
                  <th scope="col" className={th}>
                    月平均
                    <InfoTip label="月平均について">年間 ÷ 記録のある{recordedMonthCount}か月</InfoTip>
                  </th>
                  <th scope="col" className={`${th} border-r border-gray-200 pr-2`}>構成比</th>
                  {MONTHS.map(m => (
                    <th key={m} scope="col" className={`${th} ${MONTH_CELL}`}>{m}月</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {groups.map((g, gi) => {
                  const parent = g.parent.name;
                  const expandable = hasNamedChildren(g.children.map(c => c.name));
                  const open = expandable && !collapse.isCollapsed(type, parent);
                  const childId = (ci: number) => `${baseId}-${gi}-${ci}`;
                  return (
                    <Fragment key={parent}>
                      {renderRow(g.parent, {
                        toggle: expandable ? {
                          open,
                          controls: g.children.map((_, ci) => childId(ci)).join(' '),
                          onClick: () => collapse.toggle(type, parent),
                        } : undefined,
                      })}
                      {open && g.children.map((c, ci) => renderRow(c, { parent, id: childId(ci) }))}
                    </Fragment>
                  );
                })}
                {/* 合計の行は、表示している親が2つ以上のときだけ（親が1つなら、その親の行と同じ数字になる） */}
                {shown.length > 1 && (
                  <tr className="border-t-2 border-gray-200 font-bold">
                    <th scope="row" className={`${stickyCol} bg-gray-50`}>合計</th>
                    <Cell0 value={total} className="bg-gray-50" />
                    <td className={`${CELL} bg-gray-50`}>{totalAverage !== null ? formatYen(totalAverage) : '-'}</td>
                    <td className={`${CELL} border-r border-gray-200 pr-2 bg-gray-50`}>{total > 0 ? '100%' : '-'}</td>
                    {monthTotals.map((v, i) => <Cell0 key={i} plain value={v} className={`bg-gray-50 ${MONTH_CELL}`} />)}
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
