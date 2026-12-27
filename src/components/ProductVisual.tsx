import React, { useState } from 'react';
import {
  Headphones,
  Shirt,
  Briefcase,
  Lamp,
  Laptop,
  Activity,
  Sparkles,
  Compass,
  Package,
} from 'lucide-react';

interface ProductVisualProps {
  src?: string | null;
  alt: string;
  categorySlug?: string;
  sku?: string;
  className?: string;
  imgClassName?: string;
}

const CATEGORY_THEME: Record<string, { bg: string; accent: string; Icon: React.FC<{ className?: string }> }> = {
  electronics: { bg: 'from-[#EFF3F8] to-[#DFE7F2]', accent: 'text-[#172B4D]', Icon: Headphones },
  fashion: { bg: 'from-[#F1F4F8] to-[#E2E8F0]', accent: 'text-[#172B4D]', Icon: Shirt },
  accessories: { bg: 'from-[#F4F2EF] to-[#E6E1DB]', accent: 'text-[#334155]', Icon: Briefcase },
  'home-living': { bg: 'from-[#F4F5F6] to-[#E6E9EC]', accent: 'text-[#1E293B]', Icon: Lamp },
  'computer-it': { bg: 'from-[#EEF2F6] to-[#DCE4EE]', accent: 'text-[#172B4D]', Icon: Laptop },
  sports: { bg: 'from-[#EFF3F6] to-[#DFE6ED]', accent: 'text-[#FF6B00]', Icon: Activity },
  beauty: { bg: 'from-[#F4F2F0] to-[#E9E4DF]', accent: 'text-[#475569]', Icon: Sparkles },
  lifestyle: { bg: 'from-[#F2F4F7] to-[#E4E9EF]', accent: 'text-[#172B4D]', Icon: Compass },
};

export const ProductVisual: React.FC<ProductVisualProps> = ({
  src,
  alt,
  categorySlug = '',
  sku,
  className = '',
  imgClassName = '',
}) => {
  const [failed, setFailed] = useState(false);
  const theme = CATEGORY_THEME[categorySlug] || { bg: 'from-[#F1F4F8] to-[#E2E8F0]', accent: 'text-[#172B4D]', Icon: Package };
  const Icon = theme.Icon;

  if (src && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[#F1F4F8] ${className}`}>
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover ${imgClassName}`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${theme.bg} flex flex-col items-center justify-center p-6 select-none ${className}`}
      role="img"
      aria-label={alt}
    >
      <div className="w-16 h-16 rounded-2xl bg-white/80 border border-white flex items-center justify-center shadow-sm">
        <Icon className={`w-8 h-8 ${theme.accent}`} />
      </div>
      <div className="mt-3 text-center max-w-[85%]">
        <p className="text-[11px] font-medium text-[#64748B] truncate">{sku || 'UrbanMart Essential'}</p>
      </div>
    </div>
  );
};
