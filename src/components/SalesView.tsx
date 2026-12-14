import React, { useMemo, useState } from 'react';
import { Transaction, TransactionStatus } from '../types';
import { formatCompactMAD } from '../utils/format';
import { TransactionsTable } from './TransactionsTable';

interface SalesViewProps {
  transactions: Transaction[];
  currencyLabel: 'MAD' | 'DH';
  onSelectTransaction: (tx: Transaction) => void;
}

const STATUS_TABS: Array<'Toutes' | TransactionStatus> = [
  'Toutes',
  'Acte signé',
  'Compromis',
  'En négociation',
  'Annulée',
];

export const SalesView: React.FC<SalesViewProps> = ({
  transactions,
  currencyLabel,
  onSelectTransaction,
}) => {
  const [statusFilter, setStatusFilter] = useState<'Toutes' | TransactionStatus>(
    'Toutes'
  );

  const filtered = useMemo(() => {
    if (statusFilter === 'Toutes') return transactions;
    return transactions.filter((t) => t.status === statusFilter);
  }, [transactions, statusFilter]);

  const summary = useMemo(() => {
    const signed = transactions.filter((t) => t.status === 'Acte signé');
    const pending = transactions.filter(
      (t) => t.status === 'Compromis' || t.status === 'En négociation'
    );
    return {
      signedVolumeMad: signed.reduce((acc, t) => acc + t.amountMad, 0),
      pendingVolumeMad: pending.reduce((acc, t) => acc + t.amountMad, 0),
      totalCommissionsMad: signed.reduce((acc, t) => acc + t.commissionMad, 0),
      signedCount: signed.length,
    };
  }, [transactions]);

  return (
    <div className="space-y-6">
      {/* Sales Pipeline Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Volume acté ({summary.signedCount} ventes)
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0B1D36] tabular-nums">
            {formatCompactMAD(summary.signedVolumeMad, currencyLabel)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Encours compromis & négociations
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0B1D36] tabular-nums">
            {formatCompactMAD(summary.pendingVolumeMad, currencyLabel)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Commissions encaissées
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#A47E1B] tabular-nums">
            {formatCompactMAD(summary.totalCommissionsMad, currencyLabel)}
          </p>
        </div>
      </div>

      {/* Status Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filtrer les ventes par statut"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {STATUS_TABS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === status
                  ? 'bg-white text-[#0B1D36] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1D36]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <TransactionsTable
        transactions={filtered}
        currencyLabel={currencyLabel}
        title="Registre des transactions"
        subtitle="Cliquez sur une ligne pour consulter ou mettre à jour le statut de la vente"
        onSelectTransaction={onSelectTransaction}
      />
    </div>
  );
};
