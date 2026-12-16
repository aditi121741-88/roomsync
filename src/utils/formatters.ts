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

export function formatPropertyCategory(
  category: PropertyCategory | null,
  rawFallback?: string | null,
): string | null {
  if (!category) {
    const trimmed = rawFallback?.trim();
    return trimmed ? trimmed.replace(/_/g, ' ') : null;
  }
  const labels: Record<PropertyCategory, string> = {
    entire_flat: 'Entire Flat',
    private_room: 'Private Room',
    shared_room: 'Shared Room',
    pg: 'PG Accommodation',
    coliving: 'Co-Living',
    shared_apartment: 'Shared Apartment',
    studio: 'Studio',
    co_living: 'Co-Living Suite',
  };
  return labels[category];
}

export function formatFurnishing(furnishing: FurnishingType | null): string | null {
  if (!furnishing) {
    return null;
  }
  const labels: Record<FurnishingType, string> = {
    fully_furnished: 'Fully Furnished',
    semi_furnished: 'Semi-Furnished',
    unfurnished: 'Unfurnished',
  };
  return labels[furnishing];
}

export function formatSleepSchedule(schedule: SleepSchedule | null): string {
  if (!schedule) return 'Not specified';
  const labels: Record<SleepSchedule, string> = {
    early_bird: 'Early riser',
    flexible: 'Flexible schedule',
    night_owl: 'Night owl',
  };
  return labels[schedule];
}

export function formatCleanliness(level: CleanlinessLevel | null): string {
  if (!level) return 'Not specified';
  const labels: Record<CleanlinessLevel, string> = {
    structured: 'Structured & tidy',
    balanced: 'Balanced upkeep',
    relaxed: 'Relaxed routine',
  };
  return labels[level];
}

export function formatWorkMode(mode: WorkMode | null): string {
  if (!mode) return 'Not specified';
  const labels: Record<WorkMode, string> = {
    remote: 'Remote work',
    hybrid: 'Hybrid schedule',
    on_site: 'On-site work',
    student: 'University / research',
  };
  return labels[mode];
}

export function formatVerificationStatus(status: VerificationStatus | null): string | null {
  if (!status) {
    return null;
  }
  const labels: Record<VerificationStatus, string> = {
    not_started: 'Not verified',
    pending_review: 'Pending review',
    verified: 'Verified',
    rejected: 'Action required',
  };
  return labels[status];
}
