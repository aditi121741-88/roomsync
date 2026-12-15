import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SafeImageProps {
  src: string;
  alt: string;
  fallbackTitle?: string;
  className?: string;
}

export function SafeImage({ src, alt, fallbackTitle, className }: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50 p-6 text-center text-slate-500',
          className,
        )}
      >
        <Building2 className="mb-2 h-8 w-8 text-slate-400" />
        {fallbackTitle ? (
          <span className="max-w-[20ch] text-xs font-medium text-slate-600">{fallbackTitle}</span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={cn('h-full w-full object-cover', className)}
    />
  );
}
