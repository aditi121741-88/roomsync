export type UserRole = 'seeker' | 'owner' | 'admin' | 'moderator';

export type VerificationStatus = 'not_started' | 'pending_review' | 'verified' | 'rejected';

export type PropertyCategory =
  | 'entire_flat'
  | 'private_room'
  | 'shared_room'
  | 'pg'
  | 'coliving'
  | 'shared_apartment'
  | 'studio'
  | 'co_living';

export type FurnishingType = 'fully_furnished' | 'semi_furnished' | 'unfurnished';

export type PropertySortOption = 'newest' | 'rent_asc' | 'rent_desc' | 'recommended';

export interface PropertyListing {
  id: string;
  title: string;
  category: PropertyCategory | null;
  rawPropertyType?: string | null;
  furnishing: FurnishingType | null;
  city: string;
  locality: string;
  monthlyRent: number | null;
  securityDeposit: number | null;
  availableFrom: string | null;
  occupancyCapacity?: number | null;
  availableBeds?: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  areaSqFt: number | null;
  amenities: string[];
  imageUrl: string | null;
  imageAlt: string;
  ownerDisplayName: string | null;
  verificationState: VerificationStatus | null;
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
export type GuestsFrequency = 'rarely' | 'occasionally' | 'weekends';
export type FlatmateSortOption = 'newest' | 'budget_asc' | 'budget_desc';

export interface LifestyleSummary {
  sleepSchedule: SleepSchedule | null;
  cleanliness: CleanlinessLevel | null;
  workMode: WorkMode | null;
  smokingAllowed: boolean | null;
  petsFriendly: boolean | null;
  guestsFrequency: GuestsFrequency | null;
}

export interface FlatmateCandidate {
  id: string;
  displayName: string;
  initials: string;
  avatarUrl?: string | null;
  ageRange: string | null;
  occupation: string | null;
  preferredCity: string | null;
  preferredLocality: string | null;
  preferredLocalities?: string[];
  monthlyBudgetMax: number | null;
  moveInWindow: string | null;
  bio: string | null;
  lifestyle: LifestyleSummary;
  sampleCompatibilityPercent: number | null;
  isSampleCompatibility: boolean;
  isDevelopmentFixture: boolean;
}

export interface FlatmateFilters {
  query: string;
  city: string;
  workMode: WorkMode | 'all';
  sleepSchedule: SleepSchedule | 'all';
  maxBudget?: number;
  sort?: FlatmateSortOption;
  page?: number;
  pageSize?: number;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string | null;
  avatarUrl: string | null;
  bio: string | null;
  city: string | null;
  preferredLocalities: string[];
  occupation: string;
  institution: string | null;
  profileVisibility: string;
  accountStatus: string;
  role: UserRole;
  roles: string[];
  createdAt: string;
  updatedAt: string;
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
