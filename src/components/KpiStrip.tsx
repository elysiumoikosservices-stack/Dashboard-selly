import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { formatCompactMAD, formatMAD } from '../utils/format';

interface KpiStripProps {
  totalRevenueMad: number;
  totalSalesCount: number;
  activeClientsCount: number;
  netProfitMad: number;
  currencyLabel: 'MAD' | 'DH';
  quarterlyTargetMad: number;
}

export const KpiStrip: React.FC<KpiStripProps> = ({
  totalRevenueMad,
  totalSalesCount,
  activeClientsCount,
  netProfitMad,
  currencyLabel,
  quarterlyTargetMad,
}) => {
  const targetProgress = Math.min(
    100,
    Math.round((totalRevenueMad / Math.max(quarterlyTargetMad, 1)) * 100)
  );
  const marginPercent =
    totalRevenueMad > 0
      ? ((netProfitMad / totalRevenueMad) * 100).toFixed(1).replace('.', ',')
      : '0,0';

  const kpis = [
    {
      label: "Chiffre d'affaires",
      value: formatCompactMAD(totalRevenueMad, currencyLabel),
      fullValue: formatMAD(totalRevenueMad, currencyLabel),
      delta: '+18,4%',
      positive: true,
      context: `Objectif atteint à ${targetProgress}%`,
    },
    {
      label: 'Ventes conclues',
      value: String(totalSalesCount),
      fullValue: `${totalSalesCount} transactions`,
      delta: '+12,5%',
      positive: true,
      context: 'Actes signés & compromis',
    },
    {
      label: 'Clients actifs',
      value: String(activeClientsCount),
      fullValue: `${activeClientsCount} dossiers actifs`,
      delta: '+9,1%',
      positive: true,
      context: 'Acquéreurs & investisseurs',
    },
    {
      label: 'Bénéfices nets',
      value: formatCompactMAD(netProfitMad, currencyLabel),
      fullValue: formatMAD(netProfitMad, currencyLabel),
      delta: `${marginPercent}% marge`,
      positive: true,
      context: 'Honoraires nets agence',
    },
  ];

  return (
    <section
      aria-label="Indicateurs clés de performance"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {kpis.map((item) => (
        <article
          key={item.label}
          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-slate-500">
              {item.label}
            </span>
            <span
              className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
                item.positive ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {item.positive ? (
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {item.delta}
            </span>
          </div>

          <div className="mt-3">
            <p
              title={item.fullValue}
              className="font-mono text-2xl font-semibold tracking-tight text-[#0B1D36] tabular-nums"
            >
              {item.value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{item.context}</p>
          </div>
        </article>
      ))}
    </section>
  );
};
