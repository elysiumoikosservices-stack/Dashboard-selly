import React, { useMemo, useState } from 'react';
import { MonthlyPerformance, Property, PropertyCategory } from '../types';
import { formatCompactMAD, formatMAD } from '../utils/format';

interface InteractiveChartsProps {
  monthlyData: MonthlyPerformance[];
  properties: Property[];
  currencyLabel: 'MAD' | 'DH';
  onFilterByCategory: (category: PropertyCategory) => void;
}

type PeriodOption = '6m' | '12m' | 'q4';
type CategoryFilter = 'Tous' | 'Villa' | 'Appartement' | 'Studio' | 'Terrain';

const CATEGORY_COLORS: Record<PropertyCategory, string> = {
  Villa: '#0B1D36',
  Appartement: '#C69C2B',
  Terrain: '#2E5077',
  Studio: '#D8B44B',
};

export const InteractiveCharts: React.FC<InteractiveChartsProps> = ({
  monthlyData,
  properties,
  currencyLabel,
  onFilterByCategory,
}) => {
  const [period, setPeriod] = useState<PeriodOption>('12m');
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>('Tous');
  const [hoveredMonthIndex, setHoveredMonthIndex] = useState<number | null>(
    null
  );
  const [hoveredSlice, setHoveredSlice] = useState<PropertyCategory | null>(
    null
  );

  const visibleMonths = useMemo(() => {
    if (period === 'q4') return monthlyData.slice(-3);
    if (period === '6m') return monthlyData.slice(-6);
    return monthlyData;
  }, [monthlyData, period]);

  const getMonthRevenue = (m: MonthlyPerformance) => {
    switch (selectedCategory) {
      case 'Villa':
        return m.villasMad;
      case 'Appartement':
        return m.appartementsMad;
      case 'Studio':
        return m.studiosMad;
      case 'Terrain':
        return m.terrainsMad;
      default:
        return m.revenueMad;
    }
  };

  const getMonthProfit = (m: MonthlyPerformance) => {
    const rev = getMonthRevenue(m);
    if (selectedCategory === 'Tous') return m.profitMad;
    return Math.round(rev * 0.05);
  };

  const maxRevenue = useMemo(() => {
    const maxVal = Math.max(...visibleMonths.map(getMonthRevenue), 1000000);
    return Math.ceil(maxVal / 5000000) * 5000000;
  }, [visibleMonths, selectedCategory]);

  // Portfolio breakdown by category
  const categoryBreakdown = useMemo(() => {
    const categories: PropertyCategory[] = [
      'Villa',
      'Appartement',
      'Terrain',
      'Studio',
    ];
    const totals = categories.map((cat) => {
      const items = properties.filter((p) => p.category === cat);
      const totalMad = items.reduce((acc, p) => acc + p.priceMad, 0);
      return {
        category: cat,
        count: items.length,
        totalMad,
        color: CATEGORY_COLORS[cat],
      };
    });
    const grandTotal = totals.reduce((acc, t) => acc + t.totalMad, 0) || 1;
    return totals.map((t) => ({
      ...t,
      percent: Math.round((t.totalMad / grandTotal) * 100),
    }));
  }, [properties]);

  const totalPortfolioMad = useMemo(
    () => properties.reduce((acc, p) => acc + p.priceMad, 0),
    [properties]
  );

  // SVG Geometry for Bar + Profit Line Chart
  const chartWidth = 680;
  const chartHeight = 250;
  const padLeft = 64;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const barSlotW = plotW / Math.max(visibleMonths.length, 1);
  const barW = Math.min(34, Math.max(16, barSlotW * 0.52));

  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  // Profit line points scaled cleanly (amplified x10 on secondary perception or plotted relative to maxRevenue * 0.08 so curve stays legible!)
  const maxProfit = Math.max(
    ...visibleMonths.map(getMonthProfit),
    500000
  );
  const profitPoints = visibleMonths
    .map((m, i) => {
      const x = padLeft + i * barSlotW + barSlotW / 2;
      const y =
        padTop + plotH - (getMonthProfit(m) / (maxProfit * 1.15)) * plotH;
      return `${x},${y}`;
    })
    .join(' ');

  const activeMonth =
    hoveredMonthIndex !== null ? visibleMonths[hoveredMonthIndex] : null;

  // Donut geometry
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  return (
    <section
      aria-label="Analyses graphiques"
      className="grid grid-cols-1 gap-6 xl:grid-cols-12"
    >
      {/* Chart 1: Revenue & Net Profit Evolution */}
      <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#0B1D36]">
              Évolution du chiffre d’affaires & bénéfices
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Volume de transactions et honoraires nets en {currencyLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Period Segmented Control */}
            <div
              role="group"
              aria-label="Période du graphique"
              className="inline-flex items-center rounded-lg bg-slate-100 p-1"
            >
              {[
                { id: 'q4', label: 'T4' },
                { id: '6m', label: '6 mois' },
                { id: '12m', label: '12 mois' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPeriod(opt.id as PeriodOption)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    period === opt.id
                      ? 'bg-white text-[#0B1D36] shadow-xs'
                      : 'text-slate-600 hover:text-[#0B1D36]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Category Filter Select */}
            <select
              aria-label="Filtrer par typologie"
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(e.target.value as CategoryFilter)
              }
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
            >
              <option value="Tous">Toutes typologies</option>
              <option value="Villa">Villas</option>
              <option value="Appartement">Appartements</option>
              <option value="Studio">Studios</option>
              <option value="Terrain">Terrains</option>
            </select>
          </div>
        </div>

        {/* Legend & Live Hover Readout */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 text-xs">
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#0B1D36]" />
              Chiffre d’affaires
            </span>
            <span className="inline-flex items-center gap-2 text-slate-600">
              <span className="h-0.5 w-4 bg-[#C69C2B]" />
              Bénéfices nets
            </span>
          </div>

          <div className="font-mono text-xs text-[#0B1D36] tabular-nums">
            {activeMonth ? (
              <span>
                {activeMonth.month} :{' '}
                <strong>
                  {formatMAD(getMonthRevenue(activeMonth), currencyLabel)}
                </strong>{' '}
                · Bénéfice :{' '}
                <strong className="text-[#A47E1B]">
                  {formatMAD(getMonthProfit(activeMonth), currencyLabel)}
                </strong>
              </span>
            ) : (
              <span className="text-slate-400">
                Survolez un mois pour afficher le détail
              </span>
            )}
          </div>
        </div>

        {/* Responsive Interactive SVG Chart */}
        <div className="relative mt-4 w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="h-[240px] w-full min-w-[480px] select-none"
            role="img"
            aria-label="Graphique mensuel du chiffre d'affaires et des bénéfices en MAD"
          >
            {/* Horizontal grid lines */}
            {yTicks.map((t) => {
              const y = padTop + plotH - t * plotH;
              const val = maxRevenue * t;
              return (
                <g key={t}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={chartWidth - padRight}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeDasharray={t === 0 ? undefined : '3 3'}
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 font-mono text-[10px]"
                  >
                    {val === 0 ? '0' : `${Math.round(val / 1_000_000)} M`}
                  </text>
                </g>
              );
            })}

            {/* Bars */}
            {visibleMonths.map((m, i) => {
              const rev = getMonthRevenue(m);
              const barH = Math.max(2, (rev / maxRevenue) * plotH);
              const x = padLeft + i * barSlotW + (barSlotW - barW) / 2;
              const y = padTop + plotH - barH;
              const isHovered = hoveredMonthIndex === i;

              return (
                <g
                  key={m.shortMonth}
                  onMouseEnter={() => setHoveredMonthIndex(i)}
                  onMouseLeave={() => setHoveredMonthIndex(null)}
                  className="cursor-pointer"
                >
                  {/* Hover column highlight */}
                  <rect
                    x={padLeft + i * barSlotW}
                    y={padTop}
                    width={barSlotW}
                    height={plotH}
                    fill={isHovered ? '#F8FAFC' : 'transparent'}
                  />
                  {/* Bar */}
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx="4"
                    fill={isHovered ? '#1D3B64' : '#0B1D36'}
                    className="transition-colors duration-150"
                  />
                  {/* Month label */}
                  <text
                    x={padLeft + i * barSlotW + barSlotW / 2}
                    y={chartHeight - 10}
                    textAnchor="middle"
                    className={`text-[11px] font-medium ${
                      isHovered ? 'fill-[#0B1D36]' : 'fill-slate-500'
                    }`}
                  >
                    {m.shortMonth}
                  </text>
                </g>
              );
            })}

            {/* Gold Profit Curve */}
            {visibleMonths.length > 1 && (
              <polyline
                fill="none"
                stroke="#C69C2B"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={profitPoints}
                className="pointer-events-none"
              />
            )}

            {/* Gold Data Dots */}
            {visibleMonths.map((m, i) => {
              const cx = padLeft + i * barSlotW + barSlotW / 2;
              const cy =
                padTop +
                plotH -
                (getMonthProfit(m) / (maxProfit * 1.15)) * plotH;
              const isHovered = hoveredMonthIndex === i;
              return (
                <circle
                  key={`pt-${m.shortMonth}`}
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 5 : 3.5}
                  fill="#FFFFFF"
                  stroke="#C69C2B"
                  strokeWidth="2"
                  className="pointer-events-none"
                />
              );
            })}
          </svg>
        </div>
      </div>

      {/* Chart 2: Typology Portfolio Distribution */}
      <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-4">
        <div>
          <h2 className="text-base font-semibold text-[#0B1D36]">
            Répartition par typologie
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Cliquez sur une catégorie pour filtrer le catalogue
          </p>
        </div>

        {/* Interactive Donut Chart */}
        <div className="my-5 flex items-center justify-center">
          <div className="relative h-44 w-44">
            <svg
              viewBox="0 0 160 160"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label="Répartition du portefeuille immobilier par typologie"
            >
              {categoryBreakdown.map((slice) => {
                const dashLength = (slice.percent / 100) * circumference;
                const offset = -((cumulativePercent / 100) * circumference);
                cumulativePercent += slice.percent;
                const isHovered = hoveredSlice === slice.category;

                return (
                  <circle
                    key={slice.category}
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="transparent"
                    stroke={slice.color}
                    strokeWidth={isHovered ? 20 : 16}
                    strokeDasharray={`${dashLength} ${circumference}`}
                    strokeDashoffset={offset}
                    onMouseEnter={() => setHoveredSlice(slice.category)}
                    onMouseLeave={() => setHoveredSlice(null)}
                    onClick={() => onFilterByCategory(slice.category)}
                    className="cursor-pointer transition-all duration-150"
                  />
                );
              })}
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium text-slate-500">
                {hoveredSlice ?? 'Portefeuille'}
              </span>
              <span className="mt-0.5 font-mono text-base font-semibold text-[#0B1D36] tabular-nums">
                {hoveredSlice
                  ? formatCompactMAD(
                      categoryBreakdown.find((c) => c.category === hoveredSlice)
                        ?.totalMad ?? 0,
                      currencyLabel
                    )
                  : formatCompactMAD(totalPortfolioMad, currencyLabel)}
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Legend Rows */}
        <div className="space-y-2 border-t border-slate-100 pt-4">
          {categoryBreakdown.map((item) => (
            <button
              key={item.category}
              type="button"
              onMouseEnter={() => setHoveredSlice(item.category)}
              onMouseLeave={() => setHoveredSlice(null)}
              onClick={() => onFilterByCategory(item.category)}
              className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69C2B]"
            >
              <span className="flex items-center gap-2.5 font-medium text-[#0B1D36]">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-xs"
                  style={{ backgroundColor: item.color }}
                />
                <span>
                  {item.category}s · {item.count}
                </span>
              </span>
              <span className="font-mono text-slate-600 tabular-nums">
                {formatCompactMAD(item.totalMad, currencyLabel)} ({item.percent}%)
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
