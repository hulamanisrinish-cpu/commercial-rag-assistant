export interface RecentQuery {
  id: string;
  question: string;
  topDoc: string | null;
  latencyMs: number;
  confidence: string;
  guardrail: boolean;
  citations: number;
  at: number;
}

const KEY = 'cra-recent-queries-v1';

const SEEDS: RecentQuery[] = [
  { id: 'seed-1', question: 'Which offer fits a small logistics company that spends heavily on fuel?', topDoc: 'offer-001', latencyMs: 612, confidence: 'high', guardrail: false, citations: 4, at: Date.now() - 1000 * 60 * 22 },
  { id: 'seed-2', question: 'What does fuel purchase protection cover and what is the maximum per claim?', topDoc: 'benefit-001', latencyMs: 488, confidence: 'high', guardrail: false, citations: 4, at: Date.now() - 1000 * 60 * 47 },
  { id: 'seed-3', question: 'What is the primary KPI for the Fuel the Fleet Q1 campaign?', topDoc: 'campaign-001', latencyMs: 534, confidence: 'high', guardrail: false, citations: 4, at: Date.now() - 1000 * 60 * 81 },
  { id: 'seed-4', question: 'What is the current annual fee for the American Express Platinum Card?', topDoc: null, latencyMs: 4.2, confidence: 'none', guardrail: true, citations: 0, at: Date.now() - 1000 * 60 * 96 },
];

export function getRecentQueries(): RecentQuery[] {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return SEEDS;
    const parsed = JSON.parse(raw) as RecentQuery[];
    return Array.isArray(parsed) && parsed.length ? parsed : SEEDS;
  } catch {
    return SEEDS;
  }
}

export function pushRecentQuery(entry: Omit<RecentQuery, 'id' | 'at'>): void {
  try {
    const next: RecentQuery = { ...entry, id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: Date.now() };
    const current = getRecentQueries();
    const deduped = current.filter((item) => item.question !== entry.question);
    window.sessionStorage.setItem(KEY, JSON.stringify([next, ...deduped].slice(0, 8)));
  } catch {
    // sessionStorage can be unavailable in private mode; recent queries are best-effort only.
  }
}
