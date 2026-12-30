export type Industry = 'logistics' | 'retail' | 'saas' | 'manufacturing' | 'healthcare' | 'hospitality';
export type CompanySize = 'micro' | 'small' | 'mid' | 'enterprise';
export type SpendCategory = 'fuel' | 'travel' | 'software' | 'inventory' | 'advertising';
export type RetrievalMode = 'dense' | 'hybrid' | 'hybrid_rerank';
export type CardUsage = 'none' | 'competitor' | 'own_partial' | 'own_primary';

export interface QueryFilters {
  industry?: Industry | '';
  spend_category?: SpendCategory | '';
  company_size?: CompanySize | '';
  offer_type?: SpendCategory | '';
}

export interface Citation {
  doc_id: string;
  chunk_id: string;
  title: string;
  doc_type: string;
  heading?: string | null;
  snippet: string;
  score: number;
  metadata: Record<string, string>;
}

export interface EligibilityCheck {
  doc_id: string;
  title: string;
  status: 'meets_guidance' | 'review' | string;
  notes: string[];
}

export interface GuardrailInfo {
  triggered: boolean;
  reason: string | null;
  category: string | null;
}

export interface QueryResponse {
  answer: string;
  citations: Citation[];
  eligibility_checks: EligibilityCheck[];
  confidence: { label: 'high' | 'medium' | 'low' | 'none' | string; score: number; reason: string };
  guardrail: GuardrailInfo;
  retrieval: {
    mode: string | null;
    candidates: number;
    reranked: boolean;
    returned: number;
    embedder?: string;
    filters?: Record<string, string>;
  };
  latency_ms: number;
  provider: string;
  provider_fallback?: boolean;
  provider_error?: string;
  synthetic_data: boolean;
  disclaimer?: string;
}

export interface Health {
  status: string;
  offline: boolean;
  provider: string;
  embedder: string;
  embedder_fallback: boolean;
  reranker: string;
  reranker_fallback: boolean;
  corpus_docs: number;
  chunks: number;
  prospects: number;
  metrics_available: boolean;
  synthetic_data: boolean;
  disclaimer: string;
  build_time: string;
}

export interface RetrievalRow {
  config: string;
  chunking: string;
  mode: string;
  chunks: number;
  reranker_used: boolean;
  'recall@1': number;
  'recall@5': number;
  'recall@10': number;
  mrr: number;
  p50_ms: number;
  p95_ms: number;
}

export interface ChunkingRow {
  chunking: string;
  chunks: number;
  avg_tokens: number;
  min_tokens: number;
  max_tokens: number;
  avg_chars: number;
  'recall@1': number;
  'recall@5': number;
  'recall@10': number;
  mrr: number;
  p50_ms: number;
}

export interface GenerationMetrics {
  mode: string;
  judge_available: boolean;
  ragas_installed?: boolean;
  limitation: string;
  faithfulness: number;
  answer_relevancy: number;
  context_precision: number;
  context_recall: number;
  citation_coverage: number;
  sentence_citation_coverage: number;
  guardrail_accuracy: number;
  refusal_recall: number;
  false_refusal_rate: number;
  scored_answerable: number;
  refused_answerable: number;
  method?: Record<string, string>;
}

export interface LatencyMetrics {
  p50_ms: number;
  p95_ms: number;
  mean_ms: number;
  min_ms: number;
  max_ms: number;
  n: number;
  cost_per_query_usd: number | null;
  cost_note: string;
  machine?: string;
}

export interface CalibrationBin {
  bin: string;
  count: number;
  mean_predicted: number | null;
  observed_rate: number | null;
}

export interface ModelMetrics {
  model?: string;
  seed?: number;
  train_rows?: number;
  test_rows?: number;
  positives_total?: number;
  positive_rate?: number;
  roc_auc: number;
  average_precision: number;
  brier: number;
  accuracy: number;
  precision?: number;
  recall?: number;
  f1?: number;
  confusion_matrix?: { tn: number; fp: number; fn: number; tp: number };
  calibration?: CalibrationBin[];
  top_coefficients?: { feature: string; coefficient: number }[];
  test_score_distribution?: Record<string, number>;
}

export interface PerQuestionRow {
  id: string;
  answerable: boolean;
  category?: string;
  refused: boolean;
  guardrail_reason?: string | null;
  latency_ms: number;
  n_citations: number;
  top_doc?: string | null;
  top_relevance: number;
  'hit@5'?: number;
  rr?: number;
  context_precision?: number;
  context_recall?: number;
  faithfulness?: number;
  answer_relevancy?: number | null;
  sentence_citation_coverage?: number;
  has_valid_citation?: boolean;
}

export interface MetricsResponse {
  available: boolean;
  message?: string;
  generated_at?: string;
  run_seconds?: number;
  metadata?: {
    embedder: string;
    embedder_fallback: boolean;
    reranker: string;
    reranker_active: boolean;
    judge_available: boolean;
    ragas_mode: string;
    ragas_installed?: boolean;
    n_questions: number;
    n_answerable: number;
    n_unanswerable: number;
    seed: number;
    main_config: string;
    provider: string;
    python?: string;
  };
  overview?: {
    corpus_docs: number;
    chunks_semantic: number;
    chunks_fixed: number;
    prospects: number;
    mean_latency_ms: number;
    retrieval_configs: number;
  };
  retrieval?: RetrievalRow[];
  chunking?: ChunkingRow[];
  generation?: GenerationMetrics;
  latency?: LatencyMetrics;
  prospect_model?: ModelMetrics;
  model_metrics?: ModelMetrics;
  failures?: { unanswerable_missed: string[]; answerable_refused: string[] };
  per_question?: PerQuestionRow[];
  plots?: string[];
}

export interface Driver {
  feature: string;
  impact: number;
  raw_feature?: string;
}

export interface ProspectRow {
  prospect_id: string;
  company_name: string;
  industry: string;
  company_size: string;
  employees: number;
  annual_revenue_musd: number;
  years_in_business: number;
  monthly_spend_total: number;
  monthly_spend: Record<string, number>;
  current_card_usage: string;
  digital_engagement_score: number;
  active_campaign?: string;
  acquisition: number;
  propensity_score: number;
  propensity_band: string;
  top_drivers: Driver[];
}

export interface ProspectListResponse {
  total: number;
  filtered: number;
  limit: number;
  offset: number;
  rows: ProspectRow[];
  facets: { industries: string[]; company_sizes: string[] };
  distribution: { band: string; count: number }[];
  model: Partial<ModelMetrics>;
}

export interface CorpusMetadata {
  industry: string;
  spend_category: string;
  company_size: string;
  offer_type: string;
  eligibility: string;
}

export interface CorpusCard {
  id: string;
  title: string;
  doc_type: string;
  summary: string;
  metadata: CorpusMetadata;
  word_count: number;
  chunk_count: number;
  chunks: unknown[];
}

export interface CorpusListResponse {
  total: number;
  filtered: number;
  limit: number;
  offset: number;
  facets: {
    doc_types: string[];
    industries: string[];
    spend_categories: string[];
    offer_types: string[];
    company_sizes: string[];
  };
  documents: CorpusCard[];
}

export interface ChunkPreview {
  chunk_id: string;
  heading?: string | null;
  text: string;
  tokens: number;
}

export interface CorpusDetailResponse {
  document: {
    id: string;
    title: string;
    doc_type: string;
    metadata: CorpusMetadata;
    summary: string;
    body: string;
    word_count: number;
    sections: { heading: string; body: string }[];
  };
  chunks_semantic: ChunkPreview[];
  chunks_fixed: ChunkPreview[];
}

export interface MonthlySpend {
  fuel: number;
  travel: number;
  software: number;
  inventory: number;
  advertising: number;
}

export interface RecommendRequest {
  industry: Industry;
  company_size: CompanySize;
  monthly_spend: MonthlySpend;
  years_in_business: number;
  current_card_usage: CardUsage;
  digital_engagement_score: number;
}

export interface Recommendation {
  rank: number;
  doc_id: string;
  title: string;
  offer_type: string;
  summary: string;
  match_score: number;
  spend_fit: number;
  industry_fit: number;
  size_fit: number;
  retrieval_relevance: number;
  eligibility: { status: 'eligible' | 'review' | 'not_eligible'; reasons: string[] };
  pitch: string;
  citations: Citation[];
}

export interface RecommendResponse {
  profile_summary: string;
  propensity_score: number;
  propensity_band: string;
  propensity_drivers: Driver[];
  recommendations: Recommendation[];
  provider: string;
  synthetic_data: boolean;
  latency_ms: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  response?: QueryResponse;
  pending?: boolean;
  demo?: boolean;
}
