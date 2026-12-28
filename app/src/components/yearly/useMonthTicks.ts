import { useState } from 'react';

const NARROW_CHART_WIDTH = 480;
const ALL_MONTH_TICKS = Array.from({ length: 12 }, (_, i) => `${i + 1}月`);
const ODD_MONTH_TICKS = ALL_MONTH_TICKS.filter((_, i) => i % 2 === 0);

/** グラフの横軸の月の目盛り。幅が足りないとき（スマホ幅）は奇数の月だけ。onResize は ResponsiveContainer に渡す */
export function useMonthTicks(): { monthTicks: string[]; onResize: (width: number) => void } {
  const [width, setWidth] = useState(() => window.innerWidth);
  return { monthTicks: width < NARROW_CHART_WIDTH ? ODD_MONTH_TICKS : ALL_MONTH_TICKS, onResize: setWidth };
}
