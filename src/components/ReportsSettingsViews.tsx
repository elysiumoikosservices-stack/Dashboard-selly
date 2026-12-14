import React, { useMemo, useState } from 'react';
import { Download, Check, RotateCcw } from 'lucide-react';
import {
  AgencySettings,
  MonthlyPerformance,
  Property,
  Transaction,
} from '../types';
import { exportToCsv, formatCompactMAD, formatMAD } from '../utils/format';

interface ReportsViewProps {
  properties: Property[];
  transactions: Transaction[];
  monthlyData: MonthlyPerformance[];
  currencyLabel: 'MAD' | 'DH';
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  properties,
  transactions,
  monthlyData,
  currencyLabel,
}) => {
  const cityMetrics = useMemo(() => {
    const cities = ['Casablanca', 'Marrakech', 'Rabat', 'Tanger'] as const;
    return cities.map((city) => {
      const cityProps = properties.filter((p) => p.city === city);
      const cityTx = transactions.filter(
        (t) => t.city === city && t.status !== 'Annulée'
      );
      const portfolioMad = cityProps.reduce((acc, p) => acc + p.priceMad, 0);
      const salesMad = cityTx.reduce((acc, t) => acc + t.amountMad, 0);
      const profitMad = cityTx.reduce((acc, t) => acc + t.netProfitMad, 0);
      return {
        city,
        listingsCount: cityProps.length,
        dealsCount: cityTx.length,
        portfolioMad,
        salesMad,
        profitMad,
      };
    });
  }, [properties, transactions]);

  const handleExportTransactions = () => {
    exportToCsv(
      'immo-luxe-transactions-2026.csv',
      transactions.map((t) => ({
        Reference: t.reference,
        Bien: t.propertyTitle,
        Typologie: t.category,
        Ville: t.city,
        Client: t.clientName,
        Agent: t.agentName,
        Date: t.date,
        Statut: t.status,
        [`Montant_${currencyLabel}`]: t.amountMad,
        [`Commission_${currencyLabel}`]: t.commissionMad,
        [`Benefice_Net_${currencyLabel}`]: t.netProfitMad,
      }))
    );
  };

  const handleExportMonthly = () => {
    exportToCsv(
      'immo-luxe-performance-mensuelle-2026.csv',
      monthlyData.map((m) => ({
        Mois: m.month,
        Ventes: m.salesCount,
        [`Chiffre_Affaires_${currencyLabel}`]: m.revenueMad,
        [`Benefices_${currencyLabel}`]: m.profitMad,
        [`Villas_${currencyLabel}`]: m.villasMad,
        [`Appartements_${currencyLabel}`]: m.appartementsMad,
        [`Studios_${currencyLabel}`]: m.studiosMad,
        [`Terrains_${currencyLabel}`]: m.terrainsMad,
      }))
    );
  };

  return (
    <div className="space-y-6">
      {/* Export Actions */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#0B1D36]">
            Rapports financiers & territoriaux
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Synthèse par ville marocaine et exports comptables compatibles Excel
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportMonthly}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-[#0B1D36] hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-[#A47E1B]" aria-hidden="true" />
            Performance mensuelle (CSV)
          </button>
          <button
            type="button"
            onClick={handleExportTransactions}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0B1D36] px-3.5 text-xs font-medium text-white hover:bg-[#132A4A] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-[#D8B44B]" aria-hidden="true" />
            Journal des ventes (CSV)
          </button>
        </div>
      </div>

      {/* Performance by City */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <h3 className="text-sm font-semibold text-[#0B1D36]">
            Performance par marché local
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <th className="px-5 py-3 sm:px-6">Ville</th>
                <th className="px-4 py-3 text-right">Mandats actifs</th>
                <th className="px-4 py-3 text-right">Transactions</th>
                <th className="px-4 py-3 text-right">Valeur portefeuille</th>
                <th className="px-4 py-3 text-right">Volume vendu</th>
                <th className="px-5 py-3 text-right sm:px-6">Bénéfice net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {cityMetrics.map((row) => (
                <tr key={row.city} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3.5 font-medium text-[#0B1D36] sm:px-6">
                    {row.city}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-slate-600 tabular-nums">
                    {row.listingsCount}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-slate-600 tabular-nums">
                    {row.dealsCount}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-[#0B1D36] tabular-nums">
                    {formatCompactMAD(row.portfolioMad, currencyLabel)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-medium text-[#0B1D36] tabular-nums">
                    {formatMAD(row.salesMad, currencyLabel)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#A47E1B] tabular-nums sm:px-6">
                    {formatMAD(row.profitMad, currencyLabel)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

interface SettingsViewProps {
  settings: AgencySettings;
  isAdmin: boolean;
  onSaveSettings: (next: AgencySettings) => Promise<boolean>;
  onResetDemoData: () => Promise<boolean>;
  onRequireAuth: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  isAdmin,
  onSaveSettings,
  onResetDemoData,
  onRequireAuth,
}) => {
  const [form, setForm] = useState<AgencySettings>(settings);
  const [savedFeedback, setSavedFeedback] = useState(false);

  React.useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      onRequireAuth();
      return;
    }
    const ok = await onSaveSettings(form);
    if (ok) {
      setSavedFeedback(true);
      window.setTimeout(() => setSavedFeedback(false), 2500);
    }
  };

  const handleReset = async () => {
    if (!isAdmin) {
      onRequireAuth();
      return;
    }
    await onResetDemoData();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-3xl space-y-6 rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-semibold text-[#0B1D36]">
            Paramètres de l’agence
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Identité IMMO Luxe, taux d’honoraires et affichage des montants en dirham marocain
          </p>
        </div>
        {!isAdmin && (
          <button
            type="button"
            onClick={onRequireAuth}
            className="h-9 rounded-lg border border-[#C69C2B] px-3.5 text-xs font-semibold text-[#A47E1B] hover:bg-[#F8F1DA]"
          >
            Connexion Admin requise pour modifier
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block text-xs font-medium text-slate-700">
          Nom de la société
          <input
            type="text"
            required
            value={form.agencyName}
            onChange={(e) => setForm({ ...form, agencyName: e.target.value })}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
          />
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Direction générale
          <input
            type="text"
            required
            value={form.directorName}
            onChange={(e) => setForm({ ...form, directorName: e.target.value })}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
          />
        </label>

        <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
          Siège social
          <input
            type="text"
            required
            value={form.headquarters}
            onChange={(e) => setForm({ ...form, headquarters: e.target.value })}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
          />
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Email de contact
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
          />
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Téléphone
          <input
            type="text"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
          />
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Devise affichée
          <select
            value={form.currencyLabel}
            onChange={(e) =>
              setForm({
                ...form,
                currencyLabel: e.target.value as 'MAD' | 'DH',
              })
            }
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
          >
            <option value="MAD">MAD (Dirham marocain)</option>
            <option value="DH">DH (Dirham)</option>
          </select>
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Commission agence par défaut (%)
          <input
            type="number"
            step="0.5"
            min="1"
            max="15"
            required
            value={form.defaultCommissionRate}
            onChange={(e) =>
              setForm({
                ...form,
                defaultCommissionRate: Number(e.target.value) || 5,
              })
            }
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
          />
        </label>

        <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
          Objectif trimestriel de chiffre d’affaires ({form.currencyLabel})
          <input
            type="number"
            step="1000000"
            min="1000000"
            required
            value={form.quarterlyTargetMad}
            onChange={(e) =>
              setForm({
                ...form,
                quarterlyTargetMad: Number(e.target.value) || 48000000,
              })
            }
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-[#0B1D36] whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Réinitialiser les données
        </button>

        <div className="flex items-center gap-3">
          {savedFeedback && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <Check className="h-4 w-4" aria-hidden="true" />
              Paramètres enregistrés
            </span>
          )}
          <button
            type="submit"
            className="inline-flex h-10 items-center rounded-lg bg-[#0B1D36] px-5 text-sm font-medium text-white hover:bg-[#132A4A] whitespace-nowrap"
          >
            Enregistrer les modifications
          </button>
        </div>
      </div>
    </form>
  );
};
