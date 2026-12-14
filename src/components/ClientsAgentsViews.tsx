import React, { useState } from 'react';
import { Mail, Phone, Pencil } from 'lucide-react';
import { Agent, Client } from '../types';
import { formatCompactMAD, formatDateFR, formatMAD } from '../utils/format';

interface ClientsViewProps {
  clients: Client[];
  agents: Agent[];
  currencyLabel: 'MAD' | 'DH';
  onSelectClient: (client: Client) => void;
}

export const ClientsView: React.FC<ClientsViewProps> = ({
  clients,
  agents,
  currencyLabel,
  onSelectClient,
}) => {
  const [typeFilter, setTypeFilter] = useState<
    'Tous' | 'Acquéreur' | 'Investisseur' | 'Vendeur'
  >('Tous');

  const filtered =
    typeFilter === 'Tous'
      ? clients
      : clients.filter((c) => c.clientType === typeFilter);

  const getAgentName = (id: string) =>
    agents.find((a) => a.id === id)?.fullName ?? 'Non assigné';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filtrer par profil client"
          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {(['Tous', 'Acquéreur', 'Investisseur', 'Vendeur'] as const).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setTypeFilter(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === tab
                    ? 'bg-white text-[#0B1D36] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1D36]'
                }`}
              >
                {tab === 'Tous' ? 'Tous les clients' : `${tab}s`}
              </button>
            )
          )}
        </div>
        <span className="text-xs text-slate-500 tabular-nums">
          {filtered.length} dossier{filtered.length > 1 ? 's' : ''} · Cliquez sur une ligne pour modifier ou supprimer
        </span>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            Aucun client trouvé pour ce critère.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  <th className="px-5 py-3 sm:px-6">Client</th>
                  <th className="px-4 py-3">Profil & Recherche</th>
                  <th className="px-4 py-3">Coordonnées</th>
                  <th className="px-4 py-3">Conseiller</th>
                  <th className="px-4 py-3">Dernier contact</th>
                  <th className="px-5 py-3 text-right sm:px-6">Budget cible</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((client) => (
                  <tr
                    key={client.id}
                    onClick={() => onSelectClient(client)}
                    className="cursor-pointer transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-5 py-3.5 sm:px-6">
                      <div className="font-medium text-[#0B1D36]">
                        {client.fullName}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {client.city} · {client.activeRequests} demande
                        {client.activeRequests > 1 ? 's' : ''} active
                        {client.activeRequests > 1 ? 's' : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <span className="font-medium text-[#0B1D36]">
                        {client.clientType}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{client.preferredCategory}</span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <div>{client.email}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                        {client.phone}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                      {getAgentName(client.assignedAgentId)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDateFR(client.lastContact)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#0B1D36] whitespace-nowrap tabular-nums sm:px-6">
                      {formatMAD(client.budgetMad, currencyLabel)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

interface AgentsViewProps {
  agents: Agent[];
  currencyLabel: 'MAD' | 'DH';
  onSelectAgent: (agent: Agent) => void;
}

export const AgentsView: React.FC<AgentsViewProps> = ({
  agents,
  currencyLabel,
  onSelectAgent,
}) => {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {agents.map((agent) => {
        const initials = agent.fullName
          .split(' ')
          .map((p) => p[0])
          .join('')
          .slice(0, 2);
        return (
          <article
            key={agent.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                {agent.avatarUrl ? (
                  <img
                    src={agent.avatarUrl}
                    alt={agent.fullName}
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 rounded-full object-cover ring-1 ring-[#C69C2B]/50"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#0B1D36] text-sm font-semibold text-[#E6C567]">
                    {initials}
                  </div>
                )}
                <div>
                  <h3 className="text-base font-semibold text-[#0B1D36]">
                    {agent.fullName}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">{agent.role}</p>
                  <p className="mt-0.5 text-xs font-medium text-[#A47E1B]">
                    Bureau {agent.city}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                  {agent.conversionRate}% conv.
                </span>
                <button
                  type="button"
                  onClick={() => onSelectAgent(agent)}
                  aria-label={`Modifier ${agent.fullName}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-[#0B1D36]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-4 border-y border-slate-100 py-4">
              <div>
                <p className="text-[11px] text-slate-500">Volume vendu</p>
                <p className="mt-1 font-mono text-sm font-semibold text-[#0B1D36] tabular-nums">
                  {formatCompactMAD(agent.totalVolumeMad, currencyLabel)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Commissions</p>
                <p className="mt-1 font-mono text-sm font-semibold text-[#A47E1B] tabular-nums">
                  {formatCompactMAD(agent.commissionEarnedMad, currencyLabel)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Mandats / Ventes</p>
                <p className="mt-1 font-mono text-sm font-semibold text-[#0B1D36] tabular-nums">
                  {agent.activeListings} / {agent.closedDeals}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <a
                href={`mailto:${agent.email}`}
                className="inline-flex items-center gap-1.5 hover:text-[#0B1D36]"
              >
                <Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                {agent.email}
              </a>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                {agent.phone}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
};
