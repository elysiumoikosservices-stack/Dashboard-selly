import React from 'react';
import {
  CheckCircle2,
  FileSignature,
  Clock,
  XCircle,
  ArrowUpRight,
} from 'lucide-react';
import { Transaction, TransactionStatus } from '../types';
import { formatDateFR, formatMAD } from '../utils/format';

interface TransactionsTableProps {
  transactions: Transaction[];
  currencyLabel: 'MAD' | 'DH';
  title?: string;
  subtitle?: string;
  limit?: number;
  onViewAll?: () => void;
  onSelectTransaction?: (tx: Transaction) => void;
}

export const StatusIndicator: React.FC<{ status: TransactionStatus }> = ({
  status,
}) => {
  switch (status) {
    case 'Acte signé':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Acte signé
        </span>
      );
    case 'Compromis':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B1D36] whitespace-nowrap">
          <FileSignature className="h-3.5 w-3.5 shrink-0 text-[#C69C2B]" aria-hidden="true" />
          Compromis
        </span>
      );
    case 'En négociation':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          En négociation
        </span>
      );
    case 'Annulée':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 whitespace-nowrap">
          <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Annulée
        </span>
      );
  }
};

export const TransactionsTable: React.FC<TransactionsTableProps> = ({
  transactions,
  currencyLabel,
  title = 'Dernières transactions',
  subtitle = 'Suivi des actes, compromis et commissions en cours',
  limit,
  onViewAll,
  onSelectTransaction,
}) => {
  const rows = limit ? transactions.slice(0, limit) : transactions;

  return (
    <section
      aria-label={title}
      className="rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-base font-semibold text-[#0B1D36]">{title}</h2>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>

        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1D36] underline-offset-4 hover:text-[#A47E1B] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Voir toutes les ventes</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="px-6 py-10 text-center text-sm text-slate-500">
          Aucune transaction ne correspond à votre recherche.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <th className="px-5 py-3 sm:px-6">Référence & Bien</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Agent</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-5 py-3 text-right sm:px-6">Montant</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {rows.map((tx) => (
                <tr
                  key={tx.id}
                  onClick={() => onSelectTransaction?.(tx)}
                  className={`transition-colors hover:bg-slate-50/80 ${
                    onSelectTransaction ? 'cursor-pointer' : ''
                  }`}
                >
                  <td className="px-5 py-3.5 sm:px-6">
                    <div className="font-medium text-[#0B1D36]">
                      {tx.propertyTitle}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <span className="font-mono text-[11px] text-slate-400">
                        {tx.reference}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{tx.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tx.city}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                    {tx.clientName}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                    {tx.agentName}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                    {formatDateFR(tx.date)}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusIndicator status={tx.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right sm:px-6">
                    <div className="font-mono font-semibold text-[#0B1D36] whitespace-nowrap tabular-nums">
                      {formatMAD(tx.amountMad, currencyLabel)}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#A47E1B] whitespace-nowrap tabular-nums">
                      +{formatMAD(tx.commissionMad, currencyLabel)} com.
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
