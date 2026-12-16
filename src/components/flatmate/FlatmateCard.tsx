import { Bookmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { FlatmateCandidate } from '@/types/domain';
import {
  formatCleanliness,
  formatCurrencyINR,
  formatSleepSchedule,
  formatWorkMode,
} from '@/utils/formatters';

interface FlatmateCardProps {
  candidate: FlatmateCandidate;
  isSaved: boolean;
  onToggleSave: (flatmateId: string) => void;
  onSelect: (candidate: FlatmateCandidate) => void;
}

export function FlatmateCard({
  candidate,
  isSaved,
  onToggleSave,
  onSelect,
}: FlatmateCardProps) {
  const subtitleParts = [
    candidate.occupation,
    candidate.ageRange ? `Age ${candidate.ageRange}` : null,
  ].filter(Boolean);

  const targetArea = [candidate.preferredLocality, candidate.preferredCity]
    .filter(Boolean)
    .join(', ');

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors duration-150 hover:border-slate-300">
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-900 font-display text-sm font-semibold text-white"
            >
              {candidate.initials}
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {candidate.displayName}
              </h3>
              {subtitleParts.length > 0 ? (
                <p className="text-xs text-slate-600">{subtitleParts.join(' · ')}</p>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            aria-label={
              isSaved
                ? `Remove ${candidate.displayName} from saved`
                : `Save ${candidate.displayName}`
            }
            aria-pressed={isSaved}
            onClick={() => onToggleSave(candidate.id)}
            className={cn(
              'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer',
              isSaved
                ? 'border-blue-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900',
            )}
          >
            <Bookmark className={cn('h-4 w-4', isSaved && 'fill-current')} />
          </button>
        </div>

        {candidate.bio ? (
          <p className="mt-4 text-sm leading-relaxed text-slate-600">{candidate.bio}</p>
        ) : null}

        <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-slate-100 pt-4 text-xs">
          <div>
            <dt className="text-slate-500">Target Area</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {targetArea || 'Flexible'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Max Budget</dt>
            <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
              {candidate.monthlyBudgetMax !== null
                ? `${formatCurrencyINR(candidate.monthlyBudgetMax)} / mo`
                : 'Flexible'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Routine</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {formatSleepSchedule(candidate.lifestyle.sleepSchedule)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Work & Upkeep</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {formatWorkMode(candidate.lifestyle.workMode)}
              {candidate.lifestyle.cleanliness
                ? ` · ${formatCleanliness(candidate.lifestyle.cleanliness)}`
                : ''}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div>
          {candidate.isDevelopmentFixture && candidate.sampleCompatibilityPercent !== null ? (
            <>
              <p className="text-xs font-medium text-teal-700 tabular-nums">
                {candidate.sampleCompatibilityPercent}% sample compatibility
              </p>
              <p className="text-[11px] text-slate-500">
                Placeholder fixture — ML scoring connects in Phase 2
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-medium text-teal-700">
                Opted-in discovery profile
              </p>
              {candidate.moveInWindow ? (
                <p className="text-[11px] text-slate-500">
                  Move-in: {candidate.moveInWindow}
                </p>
              ) : null}
            </>
          )}
        </div>
        <Button variant="outline" size="sm" onClick={() => onSelect(candidate)}>
          View profile
        </Button>
      </div>
    </article>
  );
}
