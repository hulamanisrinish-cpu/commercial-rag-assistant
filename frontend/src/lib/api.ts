import type {
  CorpusDetailResponse, CorpusListResponse, Health, MetricsResponse, ProspectListResponse,
  QueryFilters, QueryResponse, RecommendRequest, RecommendResponse, RetrievalMode,
} from './types';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}, timeoutMs = 20000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, { ...options, signal: controller.signal });
    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const data = await res.json();
        if (typeof data.detail === 'string') detail = data.detail;
        else if (Array.isArray(data.detail)) detail = data.detail.map((d: { msg?: string }) => d.msg ?? 'Invalid value').join('; ');
      } catch {
        // keep default detail
      }
      throw new ApiError(detail, res.status);
    }
    return (await res.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if ((error as Error).name === 'AbortError') throw new ApiError('The backend did not respond in time.', 0);
    throw new ApiError('The backend is unreachable.', 0);
  } finally {
    window.clearTimeout(timer);
  }
}

function qs(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const out = search.toString();
  return out ? `?${out}` : '';
}

export const api = {
  health: () => request<Health>('/api/health', {}, 7000),
  query: (payload: { question: string; top_k?: number; filters?: QueryFilters; mode?: RetrievalMode }) =>
    request<QueryResponse>('/api/query', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }, 45000),
  recommend: (payload: RecommendRequest) =>
    request<RecommendResponse>('/api/recommend', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }, 30000),
  metrics: () => request<MetricsResponse>('/api/metrics'),
  prospects: (params: Record<string, string | number | undefined | null>) => request<ProspectListResponse>(`/api/prospects${qs(params)}`),
  corpus: (params: Record<string, string | number | undefined | null>) => request<CorpusListResponse>(`/api/corpus${qs(params)}`),
  corpusDetail: (docId: string) => request<CorpusDetailResponse>(`/api/corpus${qs({ doc_id: docId })}`),
  async prospectsCsv(params: Record<string, string | number | undefined | null>): Promise<string> {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch(`${API_BASE}/api/prospects${qs({ ...params, format: 'csv' })}`, { signal: controller.signal });
      if (!res.ok) throw new ApiError(`CSV export failed (${res.status})`, res.status);
      return await res.text();
    } finally {
      window.clearTimeout(timer);
    }
  },
};
