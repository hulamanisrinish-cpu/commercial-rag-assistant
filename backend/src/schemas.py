"""Pydantic request and response schemas for the public API."""
from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

Industry = Literal["logistics", "retail", "saas", "manufacturing", "healthcare", "hospitality"]
CompanySize = Literal["micro", "small", "mid", "enterprise"]
RetrievalMode = Literal["dense", "hybrid", "hybrid_rerank"]


class QueryFilters(BaseModel):
    industry: Industry | None = None
    spend_category: Literal["fuel", "travel", "software", "inventory", "advertising"] | None = None
    company_size: CompanySize | None = None
    offer_type: Literal["fuel", "travel", "software", "inventory", "advertising"] | None = None


class QueryRequest(BaseModel):
    question: str = Field(min_length=2, max_length=800, examples=["Which offer fits a logistics SME spending heavily on fuel?"])
    top_k: int = Field(default=5, ge=1, le=10)
    filters: QueryFilters = Field(default_factory=QueryFilters)
    mode: RetrievalMode = "hybrid_rerank"


class Citation(BaseModel):
    doc_id: str
    chunk_id: str
    title: str
    doc_type: str
    heading: str | None = None
    snippet: str
    score: float
    metadata: dict[str, str] = Field(default_factory=dict)


class GuardrailInfo(BaseModel):
    triggered: bool
    reason: str | None = None
    category: str | None = None


class QueryResponse(BaseModel):
    answer: str
    citations: list[Citation] = Field(default_factory=list)
    eligibility_checks: list[dict[str, Any]] = Field(default_factory=list)
    confidence: dict[str, Any] = Field(default_factory=dict)
    guardrail: GuardrailInfo
    retrieval: dict[str, Any] = Field(default_factory=dict)
    latency_ms: float
    provider: str
    provider_fallback: bool = False
    provider_error: str | None = None
    synthetic_data: bool = True
    disclaimer: str = "Synthetic data only. Not affiliated with American Express."


class MonthlySpend(BaseModel):
    fuel: float = Field(default=0, ge=0, le=10_000_000)
    travel: float = Field(default=0, ge=0, le=10_000_000)
    software: float = Field(default=0, ge=0, le=10_000_000)
    inventory: float = Field(default=0, ge=0, le=10_000_000)
    advertising: float = Field(default=0, ge=0, le=10_000_000)


class RecommendRequest(BaseModel):
    industry: Industry
    company_size: CompanySize
    monthly_spend: MonthlySpend = Field(default_factory=MonthlySpend)
    years_in_business: int = Field(default=3, ge=0, le=200)
    current_card_usage: Literal["none", "competitor", "own_partial", "own_primary"] = "competitor"
    digital_engagement_score: float = Field(default=55, ge=0, le=100)
    employees: int | None = Field(default=None, ge=0, le=1_000_000)
    annual_revenue_musd: float | None = Field(default=None, ge=0, le=1_000_000)

    @model_validator(mode="after")
    def at_least_some_spend(self) -> "RecommendRequest":
        if sum(getattr(self.monthly_spend, k) for k in ("fuel", "travel", "software", "inventory", "advertising")) <= 0:
            raise ValueError("monthly_spend must contain at least one positive category")
        return self


class Driver(BaseModel):
    feature: str
    impact: float
    raw_feature: str | None = None


class RecommendationEligibility(BaseModel):
    status: Literal["eligible", "review", "not_eligible"]
    reasons: list[str]


class Recommendation(BaseModel):
    rank: int
    doc_id: str
    title: str
    offer_type: str
    summary: str
    match_score: float
    spend_fit: float
    industry_fit: float
    size_fit: float
    retrieval_relevance: float
    eligibility: RecommendationEligibility
    pitch: str
    citations: list[dict[str, Any]]


class RecommendResponse(BaseModel):
    profile_summary: str
    propensity_score: float
    propensity_band: str
    propensity_drivers: list[Driver] = Field(default_factory=list)
    recommendations: list[Recommendation]
    provider: str
    synthetic_data: bool = True
    latency_ms: float


class ProspectRow(BaseModel):
    model_config = ConfigDict(extra="allow")
    prospect_id: str
    company_name: str
    industry: str
    company_size: str
    employees: int
    annual_revenue_musd: float
    years_in_business: int
    monthly_spend_total: int
    monthly_spend: dict[str, int]
    current_card_usage: str
    digital_engagement_score: int
    acquisition: int
    propensity_score: float
    propensity_band: str
    top_drivers: list[Driver]


class ProspectListResponse(BaseModel):
    total: int
    filtered: int
    limit: int
    offset: int
    rows: list[ProspectRow]
    facets: dict[str, list[str]]
    distribution: list[dict[str, Any]]
    model: dict[str, Any]


class HealthResponse(BaseModel):
    status: str
    offline: bool
    provider: str
    embedder: str
    embedder_fallback: bool
    reranker: str
    reranker_fallback: bool
    corpus_docs: int
    chunks: int
    prospects: int
    metrics_available: bool
    synthetic_data: bool = True
    disclaimer: str
    build_time: str


class CorpusListResponse(BaseModel):
    total: int
    filtered: int
    limit: int
    offset: int
    facets: dict[str, list[str]]
    documents: list[dict[str, Any]]


class CorpusDetailResponse(BaseModel):
    document: dict[str, Any]
    chunks_semantic: list[dict[str, Any]]
    chunks_fixed: list[dict[str, Any]]


class MetricsResponse(BaseModel):
    model_config = ConfigDict(extra="allow")
    available: bool
