import { ENV_CONFIG } from '@/constants/env';
import type {
  ApiErrorPayload,
  AuthTokenProvider,
  FastApiErrorEnvelope,
  RequestConfig,
} from '@/types/api';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly endpoint?: string;
  public readonly method?: string;
  public readonly isNetworkError: boolean;
  public readonly isTimeout: boolean;

  constructor(options: {
    message: string;
    status?: number;
    code?: string;
    details?: unknown;
    endpoint?: string;
    method?: string;
    isNetworkError?: boolean;
    isTimeout?: boolean;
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
  // Never expose raw Python/Node stack traces or HTML error pages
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

  // Primary agreed FastAPI contract: { error: { code, message, details } }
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

  // String error fallback: { error: "Unauthorized..." }
  if (typeof payload.error === 'string') {
    return {
      code: defaultFallback.code,
      message: sanitizeErrorMessage(payload.error, defaultFallback.message),
    };
  }

  // Flat fallback: { code, message, details }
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

  // Standard FastAPI HTTPException fallback: { detail: string | [...] }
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

      throw new ApiError({
        code: 'NETWORK_ERROR',
        endpoint: requestUrl,
        method,
        message: `Unable to reach FastAPI at ${requestUrl} (${networkDetail}). Ensure the FastAPI backend is running at VITE_API_BASE_URL (${this.baseUrl}).`,
        isNetworkError: true,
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
