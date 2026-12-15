export const API_BASE_PATH = '/api/v1';

const viteEnv: Partial<ImportMetaEnv> =
  typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

const rawApiBaseUrl = (viteEnv.VITE_API_BASE_URL ?? '').trim();

function normalizeApiBaseUrl(base: string): string {
  if (!base) {
    return API_BASE_PATH;
  }
  const trimmed = base.replace(/\/+$/, '');
  return trimmed.endsWith(API_BASE_PATH) ? trimmed : `${trimmed}${API_BASE_PATH}`;
}

export const ENV_CONFIG = {
  apiBaseUrl: normalizeApiBaseUrl(rawApiBaseUrl),
  rawApiBaseUrl,
  supabaseUrl: (viteEnv.VITE_SUPABASE_URL ?? '').trim(),
  supabasePublishableKey: (viteEnv.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim(),
  developmentMockMode:
    (viteEnv.VITE_DEVELOPMENT_MOCK_MODE ?? '').trim().toLowerCase() === 'true',
  requestTimeoutMs: 15_000,
} as const;

export function isSupabaseConfigured(): boolean {
  return Boolean(ENV_CONFIG.supabaseUrl && ENV_CONFIG.supabasePublishableKey);
}
