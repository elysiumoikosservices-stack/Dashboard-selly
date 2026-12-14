import React from 'react';
import { Eye, MessageSquare, Plus } from 'lucide-react';
import {
  Agent,
  Property,
  PropertyCategory,
  PropertyStatus,
} from '../types';
import { formatMAD } from '../utils/format';
import { PropertyCardVisual } from './PropertyCardVisual';

interface PropertiesViewProps {
  properties: Property[];
  agents: Agent[];
  currencyLabel: 'MAD' | 'DH';
  selectedCategory: 'Tous' | PropertyCategory;
  onSelectCategory: (cat: 'Tous' | PropertyCategory) => void;
  selectedCity: string;
  onSelectCity: (city: string) => void;
  selectedStatus: 'Tous' | PropertyStatus;
  onSelectStatus: (status: 'Tous' | PropertyStatus) => void;
  onOpenNewProperty: () => void;
  onSelectProperty: (property: Property) => void;
}

const CATEGORIES: Array<'Tous' | PropertyCategory> = [
  'Tous',
  'Villa',
  'Appartement',
  'Studio',
  'Terrain',
];

export const PropertiesView: React.FC<PropertiesViewProps> = ({
  properties,
  agents,
  currencyLabel,
  selectedCategory,
  onSelectCategory,
  selectedCity,
  onSelectCity,
  selectedStatus,
  onSelectStatus,
  onOpenNewProperty,
  onSelectProperty,
}) => {
  const getAgentName = (agentId: string) =>
    agents.find((a) => a.id === agentId)?.fullName ?? 'Non assigné';

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filtrer par typologie de bien"
          className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-white text-[#0B1D36] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1D36]'
              }`}
            >
              {cat === 'Tous' ? 'Tous les biens' : `${cat}s`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filtrer par ville"
            value={selectedCity}
            onChange={(e) => onSelectCity(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
          >
            <option value="Toutes">Toutes les villes</option>
            <option value="Casablanca">Casablanca</option>
            <option value="Marrakech">Marrakech</option>
            <option value="Rabat">Rabat</option>
            <option value="Tanger">Tanger</option>
          </select>

          <select
            aria-label="Filtrer par statut"
            value={selectedStatus}
            onChange={(e) =>
              onSelectStatus(e.target.value as 'Tous' | PropertyStatus)
            }
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
          >
            <option value="Tous">Tous statuts</option>
            <option value="Disponible">Disponible</option>
            <option value="Sous offre">Sous offre</option>
            <option value="Vendu">Vendu</option>
          </select>
        </div>
      </div>

      {/* Results grid or Empty State */}
      {properties.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <p className="text-sm font-medium text-[#0B1D36]">
            Aucun bien immobilier ne correspond à vos critères.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Modifiez vos filtres ou enregistrez un nouveau mandat dans le catalogue.
          </p>
          <button
            type="button"
            onClick={onOpenNewProperty}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0B1D36] px-4 py-2 text-xs font-medium text-white hover:bg-[#132A4A]"
          >
            <Plus className="h-4 w-4 text-[#D8B44B]" aria-hidden="true" />
            Ajouter un bien
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {properties.map((property) => (
            <article
              key={property.id}
              onClick={() => onSelectProperty(property)}
              className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-[#C69C2B]"
            >
              <div className="overflow-hidden bg-slate-100">
                <PropertyCardVisual
                  imageUrl={property.imageUrl}
                  title={property.title}
                  category={property.category}
                  className="h-44 w-full transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>

              <div className="p-4">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono text-[11px] text-slate-400">
                    {property.reference}
                  </span>
                  <span
                    className={`font-medium ${
                      property.status === 'Disponible'
                        ? 'text-emerald-700'
                        : property.status === 'Sous offre'
                        ? 'text-amber-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {property.status}
                  </span>
                </div>

                <h3 className="mt-1.5 truncate text-sm font-semibold text-[#0B1D36]">
                  {property.title}
                </h3>

                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {property.category} · {property.district}, {property.city}
                </p>

                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  {property.surfaceM2} m²
                  {property.rooms ? ` · ${property.rooms} pièces` : ''} ·{' '}
                  {getAgentName(property.agentId)}
                </p>

                <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="font-mono text-sm font-semibold text-[#0B1D36] tabular-nums">
                    {formatMAD(property.priceMad, currencyLabel)}
                  </span>

                  <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {property.views}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare
                        className="h-3.5 w-3.5 text-[#C69C2B]"
                        aria-hidden="true"
                      />
                      {property.inquiries}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
