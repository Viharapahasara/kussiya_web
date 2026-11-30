/**
 * ResilientImage Component
 * ------------------------
 * Guarantees Zero-Broken-Image behavior with referrerPolicy="no-referrer"
 * and a refined dark fallback container if an external image fails to load.
 */

import { useEffect, useState } from 'react';
import { Utensils } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#191919] to-[#111111] border border-white/10 text-[#A8A49B] p-6 text-center ${className}`}
      >
        <Utensils className="w-7 h-7 mb-2.5 opacity-60" />
        <span className="text-xs font-medium tracking-wide text-[#D6D3CB]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
