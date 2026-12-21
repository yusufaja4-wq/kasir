import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface ProductThumbnailProps {
  src: string;
  alt: string;
  className?: string;
}

export function ProductThumbnail({ src, alt, className = '' }: ProductThumbnailProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFECE5] dark:bg-[#1D2225] text-[#8A8478] dark:text-[#6A7370] ${className}`}
        role="img"
        aria-label={alt}
      >
        <UtensilsCrossed className="h-6 w-6 mb-1.5 text-[#8A8478] dark:text-[#6A7370]" />
        <span className="text-[11px] font-medium text-[#6A665E] dark:text-[#8E9794] px-2 text-center truncate max-w-full">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover bg-[#EFECE5] dark:bg-[#1D2225] dark:brightness-[0.94] dark:contrast-[1.03] transition-[filter,transform] duration-300 group-hover:dark:brightness-100 ${className}`}
      loading="lazy"
    />
  );
}
