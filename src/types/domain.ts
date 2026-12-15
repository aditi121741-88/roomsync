export type UserRole = 'seeker' | 'owner' | 'admin';

export type VerificationStatus = 'not_started' | 'pending_review' | 'verified' | 'rejected';

export type PropertyCategory = 'private_room' | 'shared_apartment' | 'studio' | 'co_living';

export type FurnishingType = 'fully_furnished' | 'semi_furnished' | 'unfurnished';

export type PropertySortOption = 'recommended' | 'rent_asc' | 'rent_desc' | 'newest';

export interface PropertyListing {
  id: string;
  title: string;
  category: PropertyCategory;
  furnishing: FurnishingType;
  city: string;
  locality: string;
  monthlyRent: number;
  securityDeposit: number;
  availableFrom: string;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
  amenities: string[];
  imageUrl: string;
  imageAlt: string;
  ownerDisplayName: string;
  verificationState: VerificationStatus;
  isDevelopmentFixture: boolean;
}

export interface PropertyFilters {
  query: string;
  city: string;
  locality: string;
  minBudget?: number;
  maxBudget?: number;
  category: PropertyCategory | 'all';
  furnishing: FurnishingType | 'all';
  sort: PropertySortOption;
  page: number;
  pageSize: number;
}

export type SleepSchedule = 'early_bird' | 'flexible' | 'night_owl';
export type CleanlinessLevel = 'structured' | 'balanced' | 'relaxed';
export type WorkMode = 'remote' | 'hybrid' | 'on_site' | 'student';

export interface LifestyleSummary {
  sleepSchedule: SleepSchedule;
  cleanliness: CleanlinessLevel;
  workMode: WorkMode;
  smokingAllowed: boolean;
  petsFriendly: boolean;
  guestsFrequency: 'rarely' | 'occasionally' | 'weekends';
}

export interface FlatmateCandidate {
  id: string;
  displayName: string;
  initials: string;
  ageRange: string;
  occupation: string;
  preferredCity: string;
  preferredLocality: string;
  monthlyBudgetMax: number;
  moveInWindow: string;
  bio: string;
  lifestyle: LifestyleSummary;
  sampleCompatibilityPercent: number;
  isSampleCompatibility: true;
  isDevelopmentFixture: boolean;
}

export interface FlatmateFilters {
  query: string;
  city: string;
  workMode: WorkMode | 'all';
  sleepSchedule: SleepSchedule | 'all';
  maxBudget?: number;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  city: string;
  occupation: string;
  verificationStatus: VerificationStatus;
  profileCompletionPercent: number;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  isPlaceholderNotice?: boolean;
}

export interface ActivityLogItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  category: 'property' | 'flatmate' | 'account';
}

export interface ModerationQueueItem {
  id: string;
  subjectTitle: string;
  submittedBy: string;
  city: string;
  queueType: 'property' | 'verification' | 'report';
  status: 'pending_review' | 'flagged' | 'awaiting_docs';
  submittedAt: string;
}
