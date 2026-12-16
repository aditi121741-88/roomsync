import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ENV_CONFIG, getRuntimeDiagnostics } from '@/constants/env';
import { ApiError } from '@/services/api/client';

interface ApiErrorCardProps {
  error: unknown;
  fallbackPath: string;
  fallbackTitle?: string;
  onRetry: () => void;
  secondaryAction?: ReactNode;
}

export function ApiErrorCard({
  error,
  fallbackPath,
  fallbackTitle = 'Unable to load live listings from FastAPI',
  onRetry,
  secondaryAction,
}: ApiErrorCardProps) {
  const diagnostics = getRuntimeDiagnostics();
  const isApiError = error instanceof ApiError;

  const title = isApiError ? error.diagnosticTitle : fallbackTitle;
  const message =
    error instanceof Error
      ? error.message
      : 'Unexpected error while querying FastAPI.';
  const hint = isApiError
    ? error.diagnosticHint
    : `Verify FastAPI is reachable at ${ENV_CONFIG.apiBaseUrl}.`;
  const endpoint =
    isApiError && error.endpoint
      ? `${error.method ?? 'GET'} ${error.endpoint}`
      : `GET ${ENV_CONFIG.apiBaseUrl}${fallbackPath}`;
  const statusText = isApiError
    ? error.status > 0
      ? `HTTP ${error.status} (${error.code} · ${error.diagnosticCategory})`
      : `${error.code} (${error.diagnosticCategory})`
    : 'UNKNOWN_ERROR';

  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-white p-8 text-center"
    >
      <AlertCircle className="mx-auto h-8 w-8 text-red-600" />
      <h2 className="mt-3 text-base font-semibold text-slate-900">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-2xl text-sm text-slate-700">{message}</p>
      <p className="mx-auto mt-2 max-w-2xl text-xs leading-relaxed text-slate-600">{hint}</p>

      <div className="mx-auto mt-4 max-w-2xl space-y-1 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-left font-mono text-xs text-slate-700">
        <div>
          <span className="font-semibold text-slate-900">Runtime:</span>{' '}
          {diagnostics.runtimeLabel}
          {diagnostics.browserOrigin ? ` (${diagnostics.browserOrigin})` : ''}
        </div>
        <div>
          <span className="font-semibold text-slate-900">Configured VITE_API_BASE_URL:</span>{' '}
          {diagnostics.rawApiBaseUrl || '(unset; defaulted to /api/v1)'}
        </div>
        <div className="break-all">
          <span className="font-semibold text-slate-900">Endpoint:</span> {endpoint}
        </div>
        <div>
          <span className="font-semibold text-slate-900">Status:</span> {statusText}
        </div>
        <div>
          <span className="font-semibold text-slate-900">Mock Mode:</span>{' '}
          {ENV_CONFIG.developmentMockMode ? 'Enabled' : 'Disabled (live mode)'}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={onRetry} variant="outline">
          Retry request
        </Button>
        {secondaryAction}
      </div>
    </div>
  );
}
