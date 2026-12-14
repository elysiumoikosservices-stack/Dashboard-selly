import React, { useState } from 'react';
import { Building2 } from 'lucide-react';
import { PropertyCategory } from '../types';

interface PropertyCardVisualProps {
  imageUrl?: string;
  title: string;
  category: PropertyCategory;
  className?: string;
}

export const PropertyCardVisual: React.FC<PropertyCardVisualProps> = ({
  imageUrl,
  title,
  category,
  className = 'h-48 w-full',
}) => {
  const [hasError, setHasError] = useState(false);

  if (!imageUrl || hasError) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#0B1D36] via-[#132A4A] to-[#1D3B64] p-4 text-center text-white ${className}`}
      >
        <Building2
          className="mb-2 h-8 w-8 text-[#D8B44B]"
          aria-hidden="true"
        />
        <span className="font-display text-base font-semibold tracking-wide text-white/95 line-clamp-1">
          {title}
        </span>
        <span className="mt-0.5 text-[11px] text-[#D8B44B]">{category}</span>
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={title}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`object-cover ${className}`}
    />
  );
};
