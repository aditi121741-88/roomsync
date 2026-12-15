import { Info } from 'lucide-react';
import { ENV_CONFIG } from '@/constants/env';

interface DevelopmentModeBannerProps {
  context?: string;
}

export function DevelopmentModeBanner({ context }: DevelopmentModeBannerProps) {
  if (!ENV_CONFIG.developmentMockMode) {
    return null;
  }

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-100/80 px-4 py-2.5 text-xs text-slate-700"
    >
      <div className="flex items-center gap-2">
        <Info className="h-4 w-4 shrink-0 text-blue-800" />
        <span>
          <strong className="font-semibold text-slate-900">Development Fixture Mode:</strong>{' '}
          {context ??
            'Showing isolated Phase 1 sample fixtures. Live FastAPI & Supabase data connects in Phase 2.'}
        </span>
      </div>
      <span className="font-mono text-[11px] text-slate-500">
        API Target: {ENV_CONFIG.apiBaseUrl}
      </span>
    </div>
  );
}
