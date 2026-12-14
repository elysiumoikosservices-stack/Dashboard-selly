import React from 'react';
import { Menu, Search, Plus } from 'lucide-react';
import { NavSection } from '../types';

interface TopBarProps {
  activeSection: NavSection;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenMobileMenu: () => void;
  onPrimaryAction: () => void;
}

const SECTION_LABELS: Record<NavSection, string> = {
  dashboard: 'Tableau de bord',
  properties: 'Biens immobiliers',
  sales: 'Ventes',
  clients: 'Clients',
  agents: 'Agents',
  reports: 'Rapports',
  settings: 'Paramètres',
};

const ACTION_LABELS: Record<NavSection, string> = {
  dashboard: 'Nouvelle vente',
  properties: 'Ajouter un bien',
  sales: 'Enregistrer une vente',
  clients: 'Nouveau client',
  agents: 'Ajouter un agent',
  reports: 'Exporter CSV',
  settings: 'Enregistrer',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onPrimaryAction,
}) => {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      {/* Zone 1: Menu toggle + Breadcrumb */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Ouvrir le menu"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-[#0B1D36] hover:bg-slate-50 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav
          aria-label="Fil d'Ariane"
          className="flex items-center gap-2 text-sm whitespace-nowrap"
        >
          <span className="hidden font-medium text-slate-400 sm:inline">
            IMMO Luxe
          </span>
          <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-semibold text-[#0B1D36] truncate">
            {SECTION_LABELS[activeSection]}
          </h1>
        </nav>
      </div>

      {/* Zone 2: Live search + Primary CTA */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="relative hidden md:block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Rechercher un bien, client, ville..."
            aria-label="Rechercher dans le tableau de bord"
            className="h-10 w-64 rounded-lg border border-slate-200 bg-slate-50/60 pl-9 pr-3 text-sm text-[#0B1D36] placeholder:text-slate-400 transition-colors focus:border-[#0B1D36] focus:bg-white focus:outline-none lg:w-72"
          />
        </div>

        <button
          type="button"
          onClick={onPrimaryAction}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0B1D36] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#132A4A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69C2B] whitespace-nowrap shrink-0"
        >
          {activeSection !== 'reports' && activeSection !== 'settings' && (
            <Plus className="h-4 w-4 text-[#D8B44B]" aria-hidden="true" />
          )}
          <span>{ACTION_LABELS[activeSection]}</span>
        </button>
      </div>
    </header>
  );
};
