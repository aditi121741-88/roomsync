import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiErrorCard } from '@/components/common/ApiErrorCard';
import { detectRuntimeEnvironment, getRuntimeDiagnostics } from '@/constants/env';
import { ApiError, apiClient } from '@/services/api/client';

describe('Runtime detection and API diagnostic classification', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('detects Google AI Studio preview, local Vite, and deployed hosting runtimes', () => {
    expect(
      detectRuntimeEnvironment(
        'ais-dev-xgxpv73n24zgw4x2x6mqll-1031690843950.asia-southeast1.run.app',
      ),
    ).toBe('ai_studio_preview');
    expect(detectRuntimeEnvironment('localhost')).toBe('local_vite');
    expect(detectRuntimeEnvironment('127.0.0.1')).toBe('local_vite');
    expect(detectRuntimeEnvironment('roomsync.example.com')).toBe('deployed_hosting');
  });

  it('flags hosted preview targeting localhost and missing hosted VITE_API_BASE_URL', () => {
    const mismatch = getRuntimeDiagnostics({
      browserOrigin:
        'https://ais-dev-xgxpv73n24zgw4x2x6mqll-1031690843950.asia-southeast1.run.app',
      rawApiBaseUrl: 'http://localhost:8000/api/v1',
      apiBaseUrl: 'http://localhost:8000/api/v1',
    });
    expect(mismatch.hasHostedLocalhostMismatch).toBe(true);
    expect(mismatch.isHttpsBrowserToHttpTarget).toBe(true);
    expect(mismatch.hasMissingHostedApiUrl).toBe(false);

    const missing = getRuntimeDiagnostics({
      browserOrigin:
        'https://ais-pre-xgxpv73n24zgw4x2x6mqll-1031690843950.asia-southeast1.run.app',
      rawApiBaseUrl: '',
      apiBaseUrl: '/api/v1',
    });
    expect(missing.hasHostedLocalhostMismatch).toBe(false);
    expect(missing.hasMissingHostedApiUrl).toBe(true);
  });

  it('differentiates 401, 403, 404, 500, invalid non-JSON, and network/CORS errors', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: 'Missing token' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: 'Forbidden' }), {
          status: 403,
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: 'Not found' }), {
          status: 404,
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { code: 'DB_ERR', message: 'Server error' } }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response('<!doctype html><html><body>Vite SPA</body></html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      )
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));

    vi.stubGlobal('fetch', fetchMock);

    await expect(apiClient.get('/properties')).rejects.toMatchObject({
      status: 401,
      diagnosticCategory: 'UNAUTHORIZED',
      diagnosticTitle: 'HTTP 401 Unauthorized',
    });

    await expect(apiClient.get('/properties')).rejects.toMatchObject({
      status: 403,
      diagnosticCategory: 'FORBIDDEN',
      diagnosticTitle: 'HTTP 403 Forbidden',
    });

    await expect(apiClient.get('/properties')).rejects.toMatchObject({
      status: 404,
      diagnosticCategory: 'NOT_FOUND',
      diagnosticTitle: 'HTTP 404 Endpoint Not Found',
    });

    await expect(apiClient.get('/properties')).rejects.toMatchObject({
      status: 500,
      diagnosticCategory: 'SERVER_ERROR',
      diagnosticTitle: 'HTTP 500 FastAPI Server Error',
    });

    await expect(apiClient.get('/properties')).rejects.toMatchObject({
      code: 'NON_JSON_RESPONSE',
      diagnosticCategory: 'INVALID_RESPONSE',
      diagnosticTitle: 'Invalid API Response',
    });

    await expect(apiClient.get('/properties')).rejects.toMatchObject({
      isNetworkError: true,
      diagnosticCategory: 'BACKEND_UNAVAILABLE',
    });
  });

  it('renders diagnostic details and live mode status inside ApiErrorCard', () => {
    const err = new ApiError({
      code: 'CORS_OR_NETWORK_ERROR',
      endpoint: 'https://api.example.com/api/v1/properties',
      method: 'GET',
      message: 'Unable to reach FastAPI at https://api.example.com/api/v1/properties (Failed to fetch).',
      isNetworkError: true,
      diagnosticCategory: 'CORS_OR_NETWORK_FAILURE',
      diagnosticTitle: 'CORS or Browser Connectivity Failure',
      diagnosticHint: 'Confirm FastAPI CORS_ORIGINS includes your frontend origin.',
    });

    render(<ApiErrorCard error={err} fallbackPath="/properties" onRetry={vi.fn()} />);

    expect(screen.getByText('CORS or Browser Connectivity Failure')).toBeInTheDocument();
    expect(
      screen.getByText(/Confirm FastAPI CORS_ORIGINS includes your frontend origin\./),
    ).toBeInTheDocument();
    expect(screen.getByText('GET https://api.example.com/api/v1/properties')).toBeInTheDocument();
    expect(screen.getByText('Disabled (live mode)')).toBeInTheDocument();
  });
});
