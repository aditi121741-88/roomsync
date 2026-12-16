import { Bookmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { FlatmateCandidate } from '@/types/domain';
import {
  formatCleanliness,
  formatCurrencyINR,
  formatSleepSchedule,
  formatWorkMode,
} from '@/utils/formatters';

interface FlatmateDetailDialogProps {
  candidate: FlatmateCandidate | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSaved: boolean;
  onToggleSave: (flatmateId: string) => void;
}

export function FlatmateDetailDialog({
  candidate,
  open,
  onOpenChange,
  isSaved,
  onToggleSave,
}: FlatmateDetailDialogProps) {
  if (!candidate) return null;

  const targetArea = [candidate.preferredLocality, candidate.preferredCity]
    .filter(Boolean)
    .join(', ');

  const subtitleParts = [
    candidate.occupation,
    candidate.ageRange ? `Age ${candidate.ageRange}` : null,
    targetArea ? `Looking in ${targetArea}` : null,
  ].filter(Boolean);

  const smokingLabel =
    candidate.lifestyle.smokingAllowed === null
      ? 'Not specified'
      : candidate.lifestyle.smokingAllowed
        ? 'Smoking OK'
        : 'Non-smoking';
  const petsLabel =
    candidate.lifestyle.petsFriendly === null
      ? 'Not specified'
      : candidate.lifestyle.petsFriendly
        ? 'Pet-friendly'
        : 'No pets';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <p className="text-xs font-medium text-teal-700">
            {candidate.isDevelopmentFixture && candidate.sampleCompatibilityPercent !== null
              ? `Sample Profile Fixture · ${candidate.sampleCompatibilityPercent}% placeholder score`
              : 'Opted-in Adult Discovery Profile'}
          </p>
          <DialogTitle className="text-xl">{candidate.displayName}</DialogTitle>
          {subtitleParts.length > 0 ? (
            <DialogDescription>{subtitleParts.join(' · ')}</DialogDescription>
          ) : null}
        </DialogHeader>

        {candidate.bio ? (
          <p className="text-sm leading-relaxed text-slate-700">{candidate.bio}</p>
        ) : null}

        <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">Sleep Schedule</p>
            <p className="mt-0.5 font-medium text-slate-900">
              {formatSleepSchedule(candidate.lifestyle.sleepSchedule)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Cleanliness Preference</p>
            <p className="mt-0.5 font-medium text-slate-900">
              {formatCleanliness(candidate.lifestyle.cleanliness)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Work Mode</p>
            <p className="mt-0.5 font-medium text-slate-900">
              {formatWorkMode(candidate.lifestyle.workMode)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Budget Ceiling</p>
            <p className="mt-0.5 font-medium text-slate-900 tabular-nums">
              {candidate.monthlyBudgetMax !== null
                ? `${formatCurrencyINR(candidate.monthlyBudgetMax)} / mo`
                : 'Flexible'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Smoking / Pets</p>
            <p className="mt-0.5 font-medium text-slate-900">
              {smokingLabel} · {petsLabel}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Move-in Window</p>
            <p className="mt-0.5 font-medium text-slate-900">
              {candidate.moveInWindow ?? 'Flexible'}
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Private contact details and exact addresses are withheld from public discovery.
        </p>

        <DialogFooter>
          <Button variant="outline" onClick={() => onToggleSave(candidate.id)}>
            <Bookmark className="h-4 w-4" />
            {isSaved ? 'Saved' : 'Save profile'}
          </Button>
          <Button variant="default" onClick={() => onOpenChange(false)}>
            Close preview
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
