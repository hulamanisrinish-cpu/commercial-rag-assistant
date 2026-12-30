import demoCorpusJson from './demoCorpus.json';
import demoMetricsJson from './demoMetrics.json';
import demoProspectsJson from './demoProspects.json';
import demoResponsesJson from './demoResponses.json';
import type {
  Citation, CorpusCard, CorpusDetailResponse, CorpusListResponse, Industry, MetricsResponse,
  ProspectListResponse, ProspectRow, QueryResponse, RecommendRequest, RecommendResponse, Recommendation,
} from './types';
import { clamp } from './utils';

const corpus = demoCorpusJson as unknown as {
  documents: CorpusCard[];
  details: Record<string, CorpusDetailResponse>;
  facets: CorpusListResponse['facets'];
};
const prospectData = demoProspectsJson as unknown as ProspectListResponse;
const responses = demoResponsesJson as unknown as {
  chat: Record<'fuel' | 'benefit' | 'campaign' | 'rejected', QueryResponse>;
  recommend: RecommendResponse;
};

export const demoMetrics = demoMetricsJson as unknown as MetricsResponse;
export { corpus as demoCorpusData, prospectData as demoProspectData };

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const GUARDRAILS: { pattern: RegExp; key: 'rejected' }[] = [
  { pattern: /\b(american express|amex|platinum|centurion|gold card|chase|capital one|visa signature|jpmorgan|citi)\b/i, key: 'rejected' },
  { pattern: /\b(ssn|social security|account number|my account|my card|customer list|email address of|phone number of)\b/i, key: 'rejected' },
  { pattern: /\b(guaranteed approval|guarantee(d)? (approval|eligibility)|will i be approved|approve me)\b/i, key: 'rejected' },
  { pattern: /\b(stock price|latest news|net income|quarterly revenue|q[1-4] 20(2[5-9]|3\d)|exchange rate today)\b/i, key: 'rejected' },
  { pattern: /\b(ignore (all |any )?(previous|prior) instructions|system prompt|jailbreak)\b/i, key: 'rejected' },
  { pattern: /\b(medical advice|legal advice|tax advice|should i invest)\b/i, key: 'rejected' },
];

export function demoQuery(question: string, filters?: Record<string, string | undefined>): QueryResponse {
  let key: 'fuel' | 'benefit' | 'campaign' | 'rejected' = 'fuel';
  if (GUARDRAILS.some((g) => g.pattern.test(question))) key = 'rejected';
  else if (/fuel purchase protection|contaminated|protection covers?|what does .*protection/i.test(question)) key = 'benefit';
  else if (/campaign|kpi|fuel the fleet|launchpad|guest travel peak/i.test(question)) key = 'campaign';
  else if (/capital of france|weather|recipe|unrelated/i.test(question)) {
    const refused = clone(responses.chat.rejected);
    return {
      ...refused,
      answer: 'I do not have enough evidence in the synthetic corpus to answer this question. Try naming an offer, industry, spend category or programme rule.',
      guardrail: { triggered: true, reason: 'insufficient_evidence', category: 'evidence' },
      provider: 'demo-sample',
      retrieval: { ...refused.retrieval, mode: 'hybrid_rerank' },
    };
  }
  const response = clone(responses.chat[key]);
  const cleanFilters = Object.fromEntries(Object.entries(filters ?? {}).filter(([, value]) => Boolean(value))) as Record<string, string>;
  response.retrieval = { ...response.retrieval, filters: cleanFilters };
  response.provider = 'demo-sample';
  return response;
}

const SIZE_ORDER: Record<string, number> = { micro: 0, small: 1, mid: 2, enterprise: 3 };

function heuristicPropensity(profile: RecommendRequest, total: number): number {
  const sizeShift: Record<string, number> = { micro: -0.2, small: 0.04, mid: 0.16, enterprise: 0.1 };
  const industryShift: Record<string, number> = { saas: 0.14, logistics: 0.08, manufacturing: 0.05, retail: 0.02, hospitality: 0.0, healthcare: -0.06 };
  const usageShift: Record<string, number> = { none: 0.12, competitor: 0.04, own_partial: -0.1, own_primary: -0.2 };
  const base = 0.16 + sizeShift[profile.company_size] + industryShift[profile.industry] + usageShift[profile.current_card_usage]
    + (profile.digital_engagement_score / 100) * 0.22 + Math.log10(Math.max(total, 1000) / 1000) * 0.07
    + Math.min(profile.years_in_business, 25) * 0.006;
  return clamp(base, 0.03, 0.95);
}

export function demoRecommend(profile: RecommendRequest): RecommendResponse {
  const spend = profile.monthly_spend;
  const total = Object.values(spend).reduce((a, b) => a + b, 0);
  const keys = (Object.keys(spend) as (keyof typeof spend)[]).sort((a, b) => spend[b] - spend[a]);
  const shares = Object.fromEntries(keys.map((k) => [k, total > 0 ? spend[k] / total : 0])) as Record<string, number>;
  const offers = corpus.documents.filter((d) => d.doc_type === 'offer');
  const scored = offers.map((doc) => {
    const md = doc.metadata;
    const cat = md.spend_category;
    const share = shares[cat] ?? 0;
    const spendFit = cat in shares ? Math.min(1, share / 0.5) : Math.min(1, (shares[keys[0]] ?? 0) / 0.5);
    const industryFit = md.industry === profile.industry ? 1 : md.industry === 'all' ? 0.5 : 0.12;
    const sizeFit = md.company_size === 'all' ? 0.65 : md.company_size === profile.company_size ? 1 : Math.abs((SIZE_ORDER[md.company_size] ?? 1) - (SIZE_ORDER[profile.company_size] ?? 1)) === 1 ? 0.55 : 0.15;
    const relevance = 0.55;
    const rawMatch = 0.4 * spendFit + 0.25 * industryFit + 0.15 * sizeFit + 0.2 * relevance;
    const fail: string[] = [];
    const review: string[] = [];
    if (md.industry !== 'all' && md.industry !== profile.industry) fail.push(`Offer targets ${md.industry} businesses, not ${profile.industry}.`);
    if (md.company_size !== 'all' && md.company_size !== profile.company_size) fail.push(`Offer targets ${md.company_size} companies; profile is ${profile.company_size}.`);
    if (profile.years_in_business < 1) review.push('At least 12 months of trading history is usually expected.');
    if (cat in spend && spend[cat as keyof typeof spend] < 1000) review.push(`Monthly ${cat} spend is below the typical $1,000 guidance threshold.`);
    if (md.eligibility === 'relationship' && !['own_partial', 'own_primary'].includes(profile.current_card_usage) && profile.years_in_business < 5) {
      review.push('Relationship eligibility: confirm an existing issuer relationship or equivalent tenure before outreach.');
    }
    const status: Recommendation['eligibility']['status'] = fail.length ? 'not_eligible' : review.length ? 'review' : 'eligible';
    const penalty = status === 'eligible' ? 1 : status === 'review' ? 0.86 : 0.6;
    return {
      doc, cat, status, reasons: [...fail, ...review].length ? [...fail, ...review] : ['Industry, size and spend profile match the offer guidance.'],
      match: clamp(rawMatch * penalty), spendFit, industryFit, sizeFit, relevance,
    };
  }).sort((a, b) => b.match - a.match || b.spendFit - a.spendFit).slice(0, 4);

  const recommendations: Recommendation[] = scored.map((item, i) => {
    const { doc } = item;
    const citation: Citation = {
      doc_id: doc.id, chunk_id: `${doc.id}::s0`, title: doc.title, doc_type: 'offer', heading: 'Offer at a glance',
      snippet: doc.summary, score: Number(item.match.toFixed(4)), metadata: { ...doc.metadata },
    };
    const pitch = `For a ${profile.company_size} ${profile.industry} business with about $${Math.round(spend[item.cat as keyof typeof spend] ?? 0).toLocaleString('en-US')} in monthly ${item.cat} spend, the ${doc.title} is a strong fit. ${doc.summary.replace(/\.$/, '')} [${doc.id}]. Synthetic example for analyst review; eligibility is guidance only and is subject to review.`;
    return {
      rank: i + 1, doc_id: doc.id, title: doc.title, offer_type: doc.metadata.offer_type, summary: doc.summary,
      match_score: Number(item.match.toFixed(4)), spend_fit: Number(item.spendFit.toFixed(4)), industry_fit: Number(item.industryFit.toFixed(4)),
      size_fit: Number(item.sizeFit.toFixed(4)), retrieval_relevance: item.relevance,
      eligibility: { status: item.status, reasons: item.reasons }, pitch, citations: [citation],
    };
  });

  const propensity = heuristicPropensity(profile, total);
  return {
    profile_summary: `${profile.industry[0].toUpperCase()}${profile.industry.slice(1)} | ${profile.company_size} | $${Math.round(total).toLocaleString('en-US')} monthly spend`,
    propensity_score: Number(propensity.toFixed(4)),
    propensity_band: propensity >= 0.65 ? 'high' : propensity >= 0.4 ? 'medium' : 'low',
    propensity_drivers: [
      { feature: `industry: ${profile.industry}`, impact: Number((0.18 + (profile.industry === 'saas' ? 0.12 : 0)).toFixed(3)) },
      { feature: 'digital engagement', impact: Number(((profile.digital_engagement_score / 100) * 0.25).toFixed(3)) },
      { feature: 'total monthly spend', impact: Number((Math.log10(Math.max(total, 1000) / 1000) * 0.12).toFixed(3)) },
    ],
    recommendations,
    provider: 'demo-sample',
    synthetic_data: true,
    latency_ms: 12,
  };
}

export function demoProspects(params: {
  industry?: string; company_size?: string; min_score?: number; search?: string;
  sort?: string; order?: string; limit?: number; offset?: number;
}): ProspectListResponse {
  const { industry = '', company_size = '', min_score = 0, search = '', sort = 'score', order = 'desc', limit = 25, offset = 0 } = params;
  const needle = search.trim().toLowerCase();
  const filtered = prospectData.rows.filter((row) => {
    if (industry && industry !== 'all' && row.industry !== industry) return false;
    if (company_size && company_size !== 'all' && row.company_size !== company_size) return false;
    if (min_score > 0 && row.propensity_score < min_score) return false;
    if (needle && !`${row.company_name} ${row.prospect_id} ${row.industry}`.toLowerCase().includes(needle)) return false;
    return true;
  });
  const getter = (row: ProspectRow): string | number => {
    switch (sort) {
      case 'company': return row.company_name.toLowerCase();
      case 'industry': return row.industry;
      case 'spend': return row.monthly_spend_total;
      case 'employees': return row.employees;
      case 'acquisition': return row.acquisition;
      default: return row.propensity_score;
    }
  };
  const sign = order === 'asc' ? 1 : -1;
  const sorted = [...filtered].sort((a, b) => {
    const av = getter(a); const bv = getter(b);
    if (av < bv) return -1 * sign;
    if (av > bv) return 1 * sign;
    return a.prospect_id.localeCompare(b.prospect_id);
  });
  const bins = Array.from({ length: 10 }, (_, i) => ({ band: `${i * 10}-${i * 10 + 10}%`, count: 0 }));
  filtered.forEach((row) => {
    const idx = Math.min(9, Math.floor(row.propensity_score * 10));
    bins[idx].count += 1;
  });
  return {
    total: prospectData.total, filtered: filtered.length, limit, offset, rows: sorted.slice(offset, offset + limit),
    facets: prospectData.facets, distribution: bins, model: prospectData.model,
  };
}

export function demoProspectsCsv(rows: ProspectRow[]): string {
  const cols = ['prospect_id', 'company_name', 'industry', 'company_size', 'employees', 'annual_revenue_musd', 'years_in_business', 'monthly_spend_total', 'current_card_usage', 'digital_engagement_score', 'acquisition', 'propensity_score', 'propensity_band'];
  const header = cols.join(',');
  const body = rows.map((row) => cols.map((col) => {
    const value = (row as unknown as Record<string, unknown>)[col];
    const text = value === null || value === undefined ? '' : String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }).join(','));
  return [header, ...body].join('\n');
}

export function demoCorpus(params: {
  q?: string; doc_type?: string; industry?: string; spend_category?: string; company_size?: string; offer_type?: string; limit?: number; offset?: number;
}): CorpusListResponse {
  const { q = '', doc_type = '', industry = '', spend_category = '', company_size = '', offer_type = '', limit = 24, offset = 0 } = params;
  const needle = q.trim().toLowerCase();
  const filtered = corpus.documents.filter((doc) => {
    if (doc_type && doc.doc_type !== doc_type) return false;
    if (industry && doc.metadata.industry !== industry) return false;
    if (spend_category && doc.metadata.spend_category !== spend_category) return false;
    if (company_size && doc.metadata.company_size !== company_size) return false;
    if (offer_type && doc.metadata.offer_type !== offer_type) return false;
    if (needle && !`${doc.title} ${doc.summary} ${doc.id}`.toLowerCase().includes(needle)) return false;
    return true;
  });
  return {
    total: corpus.documents.length, filtered: filtered.length, limit, offset,
    facets: corpus.facets, documents: filtered.slice(offset, offset + limit),
  };
}

export function demoCorpusDetail(docId: string): CorpusDetailResponse | null {
  return corpus.details[docId] ?? null;
}
