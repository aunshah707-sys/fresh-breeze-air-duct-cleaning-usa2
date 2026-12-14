import React, { useState } from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'white';
  layout?: 'horizontal' | 'stacked';
}

export const Logo: React.FC<LogoProps> = ({
  className = '',
  size = 'md',
  variant = 'default',
  layout = 'horizontal',
}) => {
  const [imageError, setImageError] = useState(false);

  const isDarkBg = variant === 'white';

  // Responsive widths for horizontal navbar lockup (~155-185px on mobile)
  const horizontalSizeClasses = {
    sm: 'w-[144px] sm:w-[168px] h-auto',
    md: 'w-[148px] min-[360px]:w-[164px] sm:w-[192px] md:w-[212px] h-auto',
    lg: 'w-[192px] sm:w-[240px] h-auto',
  };

  // Height mappings for stacked badge (e.g. footer)
  const stackedHeightClasses = {
    sm: 'h-10 sm:h-12 w-auto',
    md: 'h-14 sm:h-16 w-auto',
    lg: 'h-16 sm:h-20 w-auto',
  };

  if (imageError) {
    /* Fallback vector emblem */
    return (
      <div className={`inline-flex items-center gap-2.5 ${className}`}>
        <svg viewBox="0 0 200 200" className="w-10 h-10 shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="100" cy="100" r="82" stroke="#0284c7" strokeWidth="8" strokeDasharray="320 200" strokeLinecap="round" />
          <circle cx="100" cy="100" r="82" stroke="#22c55e" strokeWidth="8" strokeDasharray="130 390" strokeDashoffset="-320" strokeLinecap="round" />
          <path d="M62 78L100 48L138 78V82H62V78Z" fill="#0f3d6c" />
          <rect x="87" y="65" width="11" height="11" rx="1.5" fill="#38bdf8" />
          <rect x="102" y="65" width="11" height="11" rx="1.5" fill="#38bdf8" />
          <rect x="87" y="79" width="11" height="11" rx="1.5" fill="#38bdf8" />
          <rect x="102" y="79" width="11" height="11" rx="1.5" fill="#38bdf8" />
          <path d="M34 104C56 94 88 102 110 118" stroke="#0284c7" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="137" cy="100" rx="18" ry="24" fill="#0f3d6c" stroke="#38bdf8" strokeWidth="2.5" />
        </svg>
        <div className="flex flex-col text-left">
          <span className={`font-display font-black text-base uppercase tracking-tight ${isDarkBg ? 'text-white' : 'text-[#0f3d6c]'}`}>
            FRESH BREEZE
          </span>
          <span className="font-display font-bold text-[10px] uppercase tracking-widest text-emerald-500">
            DUCT CLEANING
          </span>
        </div>
      </div>
    );
  }

  // Stacked clean badge for dark backgrounds (e.g. Footer)
  if (isDarkBg || layout === 'stacked') {
    return (
      <div className={`inline-flex items-center ${className}`}>
        <div className="bg-white px-3 py-1.5 rounded-xl shadow-xs inline-flex items-center justify-center border border-white/20 hover:border-sky-400 transition-colors">
          <img
            src="/images/fresh-breeze-logo-clean.webp"
            alt="Fresh Breeze Duct Cleaning"
            loading="eager"
            decoding="async"
            width={658}
            height={505}
            onError={() => setImageError(true)}
            className={`${stackedHeightClasses[size]} max-w-full object-contain shrink-0`}
          />
        </div>
      </div>
    );
  }

  // Default horizontal lockup on crisp white background (Navbar & light headers)
  return (
    <div className={`inline-flex items-center ${className}`}>
      <div className="bg-white rounded-lg inline-flex items-center justify-center">
        <img
          src="/images/fresh-breeze-logo-horizontal.webp"
          alt="Fresh Breeze Duct Cleaning"
          loading="eager"
          decoding="async"
          width={1313}
          height={268}
          onError={() => setImageError(true)}
          className={`${horizontalSizeClasses[size]} max-w-full object-contain shrink-0`}
        />
      </div>
    </div>
  );
};
