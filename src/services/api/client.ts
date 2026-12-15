import { ENV_CONFIG, getRuntimeDiagnostics } from '@/constants/env';
import type {
  ApiErrorPayload,
  AuthTokenProvider,
  FastApiErrorEnvelope,
  RequestConfig,
} from '@/types/api';

export type ApiDiagnosticCategory =
  | 'HOSTED_LOCALHOST_MISMATCH'
  | 'MISSING_API_URL'
  | 'CORS_OR_NETWORK_FAILURE'
  | 'BACKEND_UNAVAILABLE'
  | 'REQUEST_TIMEOUT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'SERVER_ERROR'
  | 'HTTP_ERROR'
  | 'INVALID_RESPONSE';

function defaultDiagnosticInfo(options: {
  status: number;
  code: string;
  endpoint?: string;
  isNetworkError: boolean;
  isTimeout: boolean;
  baseUrl: string;
}): {
  category: ApiDiagnosticCategory;
  title: string;
  hint: string;
} {
  const { status, code, endpoint, isNetworkError, isTimeout, baseUrl } = options;

  if (
    code === 'NON_JSON_RESPONSE' ||
    code === 'INVALID_JSON_RESPONSE' ||
    code === 'INVALID_API_PAYLOAD'
  ) {
    return {
      category: 'INVALID_RESPONSE',
      title: 'Invalid API Response',
      hint: `The server at ${endpoint ?? baseUrl} did not return valid FastAPI JSON. Confirm VITE_API_BASE_URL points to your Python FastAPI server (not the Vite frontend).`,
    };
  }

  if (isTimeout || code === 'REQUEST_TIMEOUT') {
    return {
      category: 'REQUEST_TIMEOUT',
      title: 'FastAPI Request Timed Out',
      hint: `FastAPI at ${endpoint ?? baseUrl} did not respond in time. Check backend health (/api/v1/health) and network reachability.`,
    };
  }

  if (status === 401) {
    return {
      category: 'UNAUTHORIZED',
      title: 'HTTP 401 Unauthorized',
      hint: 'Authentication failed or the target port is served by a protected proxy instead of FastAPI. Verify your Supabase session and that VITE_API_BASE_URL points to FastAPI.',
    };
  }

  if (status === 403) {
    return {
      category: 'FORBIDDEN',
      title: 'HTTP 403 Forbidden',
      hint: 'FastAPI rejected this request due to insufficient permissions or an inactive account status.',
    };
  }

  if (status === 404) {
    return {
      category: 'NOT_FOUND',
      title: 'HTTP 404 Endpoint Not Found',
      hint: `Endpoint ${endpoint ?? baseUrl} was not found. Confirm VITE_API_BASE_URL ends with /api/v1 and FastAPI routes are mounted.`,
    };
  }

  if (status >= 500) {
    return {
      category: 'SERVER_ERROR',
      title: `HTTP ${status} FastAPI Server Error`,
      hint: 'FastAPI encountered a server or database connectivity error. Inspect backend logs, GET /api/v1/health, and DATABASE_URL.',
    };
  }

  if (status >= 400) {
    return {
      category: 'HTTP_ERROR',
      title: `HTTP ${status} Request Error`,
      hint: 'Check request query parameters or payload against the FastAPI OpenAPI contract.',
    };
  }

  if (isNetworkError || code === 'NETWORK_ERROR' || code === 'CORS_OR_NETWORK_ERROR') {
    const diagnostics =
      typeof getRuntimeDiagnostics === 'function'
        ? getRuntimeDiagnostics({
            apiBaseUrl: baseUrl,
            rawApiBaseUrl: ENV_CONFIG.rawApiBaseUrl,
          })
        : null;

    if (diagnostics?.hasHostedLocalhostMismatch) {
      return {
        category: 'HOSTED_LOCALHOST_MISMATCH',
        title: 'Hosted Preview Targeting Localhost',
        hint: `This frontend is running on ${diagnostics.runtimeLabel} (${diagnostics.browserOrigin}), which cannot reach ${baseUrl}. Deploy FastAPI to a public HTTPS host and set VITE_API_BASE_URL to that HTTPS /api/v1 URL.`,
      };
    }

    if (diagnostics?.hasMissingHostedApiUrl) {
      return {
        category: 'MISSING_API_URL',
        title: 'Missing VITE_API_BASE_URL in Hosted Environment',
        hint: `VITE_API_BASE_URL is unset on ${diagnostics.runtimeLabel}, so requests default to ${baseUrl}. Set VITE_API_BASE_URL to your deployed HTTPS FastAPI URL.`,
      };
    }

    if (diagnostics && endpoint && diagnostics.browserOrigin) {
      try {
        const targetOrigin = new URL(endpoint, diagnostics.browserOrigin).origin;
        if (targetOrigin !== diagnostics.browserOrigin) {
          return {
            category: 'CORS_OR_NETWORK_FAILURE',
            title: 'CORS or Browser Network Failure',
            hint: `Cross-origin request from ${diagnostics.browserOrigin} to ${targetOrigin} failed. Confirm FastAPI is running and CORS_ORIGINS includes ${diagnostics.browserOrigin}.`,
          };
        }
      } catch {
        // Fall through to generic backend unavailable message.
      }
    }

    return {
      category: 'BACKEND_UNAVAILABLE',
      title: 'FastAPI Backend Unavailable',
      hint: `Ensure the Python FastAPI server is running and reachable at ${baseUrl} (test GET ${baseUrl}/health).`,
    };
  }

  return {
    category: 'HTTP_ERROR',
    title: 'API Error',
    hint: 'Inspect the endpoint and status details below.',
  };
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly endpoint?: string;
  public readonly method?: string;
  public readonly isNetworkError: boolean;
  public readonly isTimeout: boolean;
  public readonly diagnosticCategory: ApiDiagnosticCategory;
  public readonly diagnosticTitle: string;
  public readonly diagnosticHint: string;

  constructor(options: {
    message: string;
    status?: number;
    code?: string;
    details?: unknown;
    endpoint?: string;
    method?: string;
    isNetworkError?: boolean;
    isTimeout?: boolean;
    diagnosticCategory?: ApiDiagnosticCategory;
    diagnosticTitle?: string;
    diagnosticHint?: string;
  }) {
    super(options.message);
    this.name = 'ApiError';
    this.status = options.status ?? 0;
    this.code = options.code ?? 'API_ERROR';
    this.details = options.details;
    this.endpoint = options.endpoint;
    this.method = options.method;
    this.isNetworkError = options.isNetworkError ?? false;
    this.isTimeout = options.isTimeout ?? false;

    const defaults = defaultDiagnosticInfo({
      status: this.status,
      code: this.code,
      endpoint: this.endpoint,
      isNetworkError: this.isNetworkError,
      isTimeout: this.isTimeout,
      baseUrl: ENV_CONFIG.apiBaseUrl,
    });

    this.diagnosticCategory = options.diagnosticCategory ?? defaults.category;
    this.diagnosticTitle = options.diagnosticTitle ?? defaults.title;
    this.diagnosticHint = options.diagnosticHint ?? defaults.hint;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeErrorMessage(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') {
    return fallback;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return fallback;
  }
  const lower = trimmed.toLowerCase();
  if (
    lower.includes('traceback (most recent call last)') ||
    lower.includes('file "/') ||
    lower.includes('<!doctype html') ||
    lower.includes('<html')
  ) {
    return fallback;
  }
  return trimmed.length > 300 ? `${trimmed.slice(0, 297)}...` : trimmed;
}

function extractErrorPayload(
  payload: unknown,
  rawText: string,
  status: number,
  requestUrl: string,
): ApiErrorPayload {
  const defaultFallback: ApiErrorPayload = {
    code: `HTTP_${status}`,
    message: sanitizeErrorMessage(
      rawText,
      `Request to ${requestUrl} failed with HTTP status ${status}.`,
    ),
  };

  if (!isRecord(payload)) {
    return defaultFallback;
  }

  if (isRecord(payload.error)) {
    const nested = payload as Partial<FastApiErrorEnvelope>;
    const errObj = nested.error;
    if (errObj) {
      return {
        code: typeof errObj.code === 'string' && errObj.code.trim() ? errObj.code : defaultFallback.code,
        message: sanitizeErrorMessage(errObj.message, defaultFallback.message),
        details: errObj.details,
      };
    }
  }

  if (typeof payload.error === 'string') {
    return {
      code: defaultFallback.code,
      message: sanitizeErrorMessage(payload.error, defaultFallback.message),
    };
  }

  if (typeof payload.message === 'string' || typeof payload.code === 'string') {
    return {
      code:
        typeof payload.code === 'string' && payload.code.trim()
          ? payload.code
          : defaultFallback.code,
      message: sanitizeErrorMessage(payload.message, defaultFallback.message),
      details: payload.details,
    };
  }

  if (typeof payload.detail === 'string') {
    return {
      code: defaultFallback.code,
      message: sanitizeErrorMessage(payload.detail, defaultFallback.message),
    };
  }

  if (Array.isArray(payload.detail)) {
    return {
      code: status === 422 ? 'VALIDATION_ERROR' : defaultFallback.code,
      message: defaultFallback.message,
      details: payload.detail,
    };
  }

  return defaultFallback;
}

class RoomSyncApiClient {
  private readonly baseUrl: string;
  private readonly defaultTimeoutMs: number;
  private tokenProvider: AuthTokenProvider | null = null;

  constructor(baseUrl: string, defaultTimeoutMs: number) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.defaultTimeoutMs = defaultTimeoutMs;
  }

  public setTokenProvider(provider: AuthTokenProvider | null): void {
    this.tokenProvider = provider;
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  private buildUrl(path: string, params?: RequestConfig['params']): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const fullPath = `${this.baseUrl}${normalizedPath}`;

    if (!params) {
      return fullPath;
    }

    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') {
        searchParams.set(key, String(value));
      }
    }

    const query = searchParams.toString();
    return query ? `${fullPath}?${query}` : fullPath;
  }

  public async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    body?: unknown,
    config: RequestConfig = {},
  ): Promise<T> {
    const controller = new AbortController();
    const timeoutMs = config.timeoutMs ?? this.defaultTimeoutMs;
    const timeoutId = globalThis.setTimeout(() => controller.abort(), timeoutMs);
    const requestUrl = this.buildUrl(path, config.params);

    if (config.signal) {
      config.signal.addEventListener('abort', () => controller.abort(), { once: true });
    }

    try {
      const headers: Record<string, string> = {
        Accept: 'application/json',
        ...config.headers,
      };

      if (body !== undefined && !(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
      }

      if (!config.skipAuth && this.tokenProvider) {
        const token = await this.tokenProvider.getAccessToken();
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
      }

      const response = await fetch(requestUrl, {
        method,
        headers,
        body:
          body === undefined
            ? undefined
            : body instanceof FormData
              ? body
              : JSON.stringify(body),
        signal: controller.signal,
      });

      const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
      const isJson =
        contentType.includes('application/json') || contentType.includes('+json');

      if (!response.ok) {
        const rawText = !isJson ? await response.text().catch(() => '') : '';
        const payload: unknown = isJson ? await response.json().catch(() => null) : null;
        const parsedError = extractErrorPayload(payload, rawText, response.status, requestUrl);
        throw new ApiError({
          status: response.status,
          code: parsedError.code,
          message: parsedError.message,
          details: parsedError.details,
          endpoint: requestUrl,
          method,
        });
      }

      if (response.status === 204) {
        return undefined as T;
      }

      if (!isJson) {
        throw new ApiError({
          status: response.status,
          code: 'NON_JSON_RESPONSE',
          endpoint: requestUrl,
          method,
          message: `Expected JSON from ${method} ${requestUrl}, but received HTTP ${response.status} (${contentType || 'unknown content-type'}). FastAPI is not serving this endpoint.`,
        });
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new ApiError({
          status: response.status,
          code: 'INVALID_JSON_RESPONSE',
          endpoint: requestUrl,
          method,
          message: `Received invalid JSON payload from ${method} ${requestUrl} (HTTP ${response.status}).`,
        });
      }

      return payload as T;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiError({
          code: 'REQUEST_TIMEOUT',
          endpoint: requestUrl,
          method,
          message: `FastAPI request to ${method} ${requestUrl} timed out after ${timeoutMs}ms.`,
          isTimeout: true,
        });
      }

      const networkDetail =
        error instanceof Error && error.message.trim()
          ? error.message.trim()
          : 'Network connection failed';

      const info = defaultDiagnosticInfo({
        status: 0,
        code: 'NETWORK_ERROR',
        endpoint: requestUrl,
        isNetworkError: true,
        isTimeout: false,
        baseUrl: this.baseUrl,
      });

      const errorCode =
        info.category === 'CORS_OR_NETWORK_FAILURE'
          ? 'CORS_OR_NETWORK_ERROR'
          : info.category === 'HOSTED_LOCALHOST_MISMATCH'
            ? 'HOSTED_LOCALHOST_MISMATCH'
            : info.category === 'MISSING_API_URL'
              ? 'MISSING_API_URL'
              : 'NETWORK_ERROR';

      throw new ApiError({
        code: errorCode,
        endpoint: requestUrl,
        method,
        message: `Unable to reach FastAPI at ${requestUrl} (${networkDetail}).`,
        isNetworkError: true,
        diagnosticCategory: info.category,
        diagnosticTitle: info.title,
        diagnosticHint: info.hint,
      });
    } finally {
      globalThis.clearTimeout(timeoutId);
    }
  }

  public get<T>(path: string, config?: RequestConfig): Promise<T> {
    return this.request<T>('GET', path, undefined, config);
  }

  public post<T>(path: string, body?: unknown, config?: RequestConfig): Promise<T> {
    return this.request<T>('POST', path, body, config);
  }

  public patch<T>(path: string, body?: unknown, config?: RequestConfig): Promise<T> {
    return this.request<T>('PATCH', path, body, config);
  }

  public delete<T>(path: string, config?: RequestConfig): Promise<T> {
    return this.request<T>('DELETE', path, undefined, config);
  }
}

export const apiClient = new RoomSyncApiClient(
  ENV_CONFIG.apiBaseUrl,
  ENV_CONFIG.requestTimeoutMs,
);
