export const API_BASE_PATH = '/api/v1';

const viteEnv: Partial<ImportMetaEnv> =
  typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

const rawApiBaseUrl = (viteEnv.VITE_API_BASE_URL ?? '').trim();

export type RuntimeEnvironmentKind =
  | 'local_vite'
  | 'ai_studio_preview'
  | 'deployed_hosting';

export interface RuntimeDiagnostics {
  runtimeEnvironment: RuntimeEnvironmentKind;
  runtimeLabel: string;
  browserOrigin: string;
  isLocalBrowser: boolean;
  rawApiBaseUrl: string;
  apiBaseUrl: string;
  isApiBaseUrlConfigured: boolean;
  isLocalhostApiTarget: boolean;
  isHttpsBrowserToHttpTarget: boolean;
  hasHostedLocalhostMismatch: boolean;
  hasMissingHostedApiUrl: boolean;
}

export function normalizeApiBaseUrl(base: string): string {
  if (!base.trim()) {
    return API_BASE_PATH;
  }
  let trimmed = base.trim().replace(/\/+$/, '');
  while (trimmed.endsWith(`${API_BASE_PATH}${API_BASE_PATH}`)) {
    trimmed = trimmed.slice(0, -API_BASE_PATH.length);
  }
  return trimmed.endsWith(API_BASE_PATH) ? trimmed : `${trimmed}${API_BASE_PATH}`;
}

export function isLocalHostname(hostname: string): boolean {
  const lowered = hostname.trim().toLowerCase();
  return (
    lowered === 'localhost' ||
    lowered === '127.0.0.1' ||
    lowered === '0.0.0.0' ||
    lowered === '::1' ||
    lowered === '[::1]'
  );
}

export function isLocalhostUrl(targetUrl: string): boolean {
  const trimmed = targetUrl.trim();
  if (!trimmed || trimmed.startsWith('/')) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return isLocalHostname(parsed.hostname);
  } catch {
    return false;
  }
}

export function detectRuntimeEnvironment(hostname?: string): RuntimeEnvironmentKind {
  const resolvedHost =
    hostname ??
    (typeof window !== 'undefined' && window.location ? window.location.hostname : 'localhost');

  if (isLocalHostname(resolvedHost)) {
    return 'local_vite';
  }

  const lowered = resolvedHost.toLowerCase();
  if (
    lowered.endsWith('.run.app') &&
    (lowered.startsWith('ais-dev-') || lowered.startsWith('ais-pre-'))
  ) {
    return 'ai_studio_preview';
  }

  return 'deployed_hosting';
}

export function getRuntimeDiagnostics(options?: {
  browserOrigin?: string;
  apiBaseUrl?: string;
  rawApiBaseUrl?: string;
}): RuntimeDiagnostics {
  const browserOrigin =
    options?.browserOrigin ??
    (typeof window !== 'undefined' && window.location ? window.location.origin : '');

  let hostname = 'localhost';
  let browserProtocol = 'http:';
  if (browserOrigin) {
    try {
      const parsedOrigin = new URL(browserOrigin);
      hostname = parsedOrigin.hostname;
      browserProtocol = parsedOrigin.protocol;
    } catch {
      hostname = 'localhost';
    }
  }

  const runtimeEnvironment = detectRuntimeEnvironment(hostname);
  const runtimeLabel =
    runtimeEnvironment === 'ai_studio_preview'
      ? 'Google AI Studio Preview'
      : runtimeEnvironment === 'local_vite'
        ? 'Local Vite Development'
        : 'Deployed Hosting';

  const isLocalBrowser = runtimeEnvironment === 'local_vite';
  const effectiveRaw = options?.rawApiBaseUrl ?? rawApiBaseUrl;
  const effectiveBase = options?.apiBaseUrl ?? normalizeApiBaseUrl(effectiveRaw);
  const isApiBaseUrlConfigured = Boolean(effectiveRaw.trim());
  const isLocalhostApiTarget = isLocalhostUrl(effectiveBase);

  let isHttpsBrowserToHttpTarget = false;
  if (browserProtocol === 'https:' && effectiveBase.startsWith('http://')) {
    isHttpsBrowserToHttpTarget = true;
  }

  return {
    runtimeEnvironment,
    runtimeLabel,
    browserOrigin,
    isLocalBrowser,
    rawApiBaseUrl: effectiveRaw,
    apiBaseUrl: effectiveBase,
    isApiBaseUrlConfigured,
    isLocalhostApiTarget,
    isHttpsBrowserToHttpTarget,
    hasHostedLocalhostMismatch: !isLocalBrowser && isLocalhostApiTarget,
    hasMissingHostedApiUrl: !isLocalBrowser && !isApiBaseUrlConfigured,
  };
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
