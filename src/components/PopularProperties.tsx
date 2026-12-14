import React from 'react';
import { ArrowUpRight, Eye, MessageSquare } from 'lucide-react';
import { Property } from '../types';
import { formatMAD } from '../utils/format';
import { PropertyCardVisual } from './PropertyCardVisual';

interface PopularPropertiesProps {
  properties: Property[];
  currencyLabel: 'MAD' | 'DH';
  onViewAll: () => void;
  onSelectProperty: (property: Property) => void;
}

export const PopularProperties: React.FC<PopularPropertiesProps> = ({
  properties,
  currencyLabel,
  onViewAll,
  onSelectProperty,
}) => {
  const topProperties = [...properties]
    .sort((a, b) => b.views - a.views)
    .slice(0, 4);

  return (
    <section aria-label="Biens les plus populaires" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#0B1D36]">
            Biens les plus populaires
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Mandats générant le plus fort intérêt acquéreur ce trimestre
          </p>
        </div>

        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1D36] underline-offset-4 hover:text-[#A47E1B] hover:underline whitespace-nowrap shrink-0"
        >
          <span>Explorer le catalogue</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {topProperties.map((property) => (
          <article
            key={property.id}
            onClick={() => onSelectProperty(property)}
            className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-[#C69C2B]"
          >
            <div className="relative overflow-hidden bg-slate-100">
              <PropertyCardVisual
                imageUrl={property.imageUrl}
                title={property.title}
                category={property.category}
                className="h-44 w-full transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>

            <div className="p-4">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className="font-medium text-[#A47E1B]">
                  {property.category}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  {property.district}, {property.city}
                </span>
              </div>

              <h3 className="mt-1.5 truncate text-sm font-semibold text-[#0B1D36] group-hover:text-[#1D3B64]">
                {property.title}
              </h3>

              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                {property.surfaceM2} m²
                {property.rooms ? ` · ${property.rooms} pièces` : ''} ·{' '}
                {property.status}
              </div>

              <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="font-mono text-sm font-semibold text-[#0B1D36] tabular-nums">
                  {formatMAD(property.priceMad, currencyLabel)}
                </span>

                <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums">
                  <span
                    className="inline-flex items-center gap-1"
                    title="Vues"
                  >
                    <Eye className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    {property.views}
                  </span>
                  <span
                    className="inline-flex items-center gap-1"
                    title="Demandes de visite"
                  >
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
    </section>
  );
};
