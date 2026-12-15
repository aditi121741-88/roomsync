import type {
  CleanlinessLevel,
  FurnishingType,
  PropertyCategory,
  SleepSchedule,
  VerificationStatus,
  WorkMode,
} from '@/types/domain';

export function formatCurrencyINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPropertyCategory(category: PropertyCategory): string {
  const labels: Record<PropertyCategory, string> = {
    private_room: 'Private Room',
    shared_apartment: 'Shared Apartment',
    studio: 'Studio',
    co_living: 'Co-Living Suite',
  };
  return labels[category];
}

export function formatFurnishing(furnishing: FurnishingType): string {
  const labels: Record<FurnishingType, string> = {
    fully_furnished: 'Fully Furnished',
    semi_furnished: 'Semi-Furnished',
    unfurnished: 'Unfurnished',
  };
  return labels[furnishing];
}

export function formatSleepSchedule(schedule: SleepSchedule): string {
  const labels: Record<SleepSchedule, string> = {
    early_bird: 'Early riser',
    flexible: 'Flexible schedule',
    night_owl: 'Night owl',
  };
  return labels[schedule];
}

export function formatCleanliness(level: CleanlinessLevel): string {
  const labels: Record<CleanlinessLevel, string> = {
    structured: 'Structured & tidy',
    balanced: 'Balanced upkeep',
    relaxed: 'Relaxed routine',
  };
  return labels[level];
}

export function formatWorkMode(mode: WorkMode): string {
  const labels: Record<WorkMode, string> = {
    remote: 'Remote work',
    hybrid: 'Hybrid schedule',
    on_site: 'On-site work',
    student: 'University / research',
  };
  return labels[mode];
}

export function formatVerificationStatus(status: VerificationStatus): string {
  const labels: Record<VerificationStatus, string> = {
    not_started: 'Not verified (Phase 1)',
    pending_review: 'Pending review',
    verified: 'Verified',
    rejected: 'Action required',
  };
  return labels[status];
}
