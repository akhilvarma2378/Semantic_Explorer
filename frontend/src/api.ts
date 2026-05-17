import type {
  CompareRequest,
  CompareResponse,
  DatasetSummary,
  ExplainRequest,
  ExplanationResponse,
  MetricInfo,
  SearchRequest,
  SearchResponse,
} from './types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed with HTTP ${response.status}`;
    try {
      const body = (await response.json()) as { detail?: string };
      if (body.detail) message = body.detail;
    } catch {
      // Ignore non-JSON error body.
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export const api = {
  baseUrl: API_BASE_URL,
  health: () => requestJson<{ status: string }>('/health'),
  getMetrics: () => requestJson<MetricInfo[]>('/api/metrics'),
  getDatasets: () => requestJson<DatasetSummary[]>('/api/datasets'),
  search: (payload: SearchRequest) => requestJson<SearchResponse>('/api/search', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  compare: (payload: CompareRequest) => requestJson<CompareResponse>('/api/compare', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  explain: (payload: ExplainRequest) => requestJson<ExplanationResponse>('/api/explain', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
};
