import { ApiError, apiClient } from '@/services/api/client';
import type { UserProfile, UserRole } from '@/types/domain';

export interface BackendUserMeResponse {
  id: string;
  full_name: string;
  email: string | null;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  preferred_localities: string[];
  occupation: string;
  institution: string | null;
  profile_visibility: string;
  account_status: string;
  role: string;
  roles: string[];
  created_at: string;
  updated_at: string;
}

function normalizeUserRole(raw: string): UserRole {
  const lowered = raw.trim().toLowerCase();
  if (
    lowered === 'admin' ||
    lowered === 'moderator' ||
    lowered === 'owner' ||
    lowered === 'seeker'
  ) {
    return lowered;
  }
  return 'seeker';
}

export function mapBackendUserProfile(payload: BackendUserMeResponse): UserProfile {
  return {
    id: payload.id,
    fullName: payload.full_name,
    email: payload.email,
    avatarUrl: payload.avatar_url,
    bio: payload.bio,
    city: payload.city,
    preferredLocalities: Array.isArray(payload.preferred_localities)
      ? payload.preferred_localities
      : [],
    occupation: payload.occupation,
    institution: payload.institution,
    profileVisibility: payload.profile_visibility,
    accountStatus: payload.account_status,
    role: normalizeUserRole(payload.role),
    roles: Array.isArray(payload.roles) ? payload.roles : [payload.role],
    createdAt: payload.created_at,
    updatedAt: payload.updated_at,
  };
}

export async function fetchCurrentUser(): Promise<UserProfile> {
  const payload = await apiClient.get<BackendUserMeResponse>('/users/me');

  if (!payload || typeof payload.id !== 'string' || typeof payload.full_name !== 'string') {
    throw new ApiError({
      code: 'INVALID_API_PAYLOAD',
      endpoint: `${apiClient.getBaseUrl()}/users/me`,
      method: 'GET',
      message: 'FastAPI returned an unexpected response shape for GET /users/me.',
    });
  }

  return mapBackendUserProfile(payload);
}
