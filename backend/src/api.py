"""FastAPI application for the Commercial RAG Assistant."""
from __future__ import annotations

from contextlib import asynccontextmanager
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response

from . import config
from .schemas import (
    CorpusDetailResponse, CorpusListResponse, HealthResponse, MetricsResponse,
    ProspectListResponse, QueryRequest, QueryResponse, RecommendRequest, RecommendResponse,
)
from .service import AppService


@asynccontextmanager
async def lifespan(app: FastAPI):
    if getattr(app.state, "service", None) is None:
        app.state.service = AppService()
    yield


def get_service(request: Request) -> AppService:
    service = getattr(request.app.state, "service", None)
    if service is None:  # pragma: no cover - lifespan always sets it
        raise HTTPException(status_code=503, detail="Service is not ready.")
    return service


def create_app(service: AppService | None = None) -> FastAPI:
    app = FastAPI(
        title="Commercial RAG Assistant API",
        description=(
            "Commercial offers and prospect intelligence with cited answers, hybrid retrieval, "
            "propensity scoring and reproducible evaluation. Synthetic data only. Not affiliated with American Express."
        ),
        version="1.0.0",
        lifespan=lifespan,
    )
    app.state.service = service

    @app.exception_handler(Exception)
    async def unhandled_error(_request: Request, _exc: Exception) -> JSONResponse:  # pragma: no cover - safety net
        # Do not leak stack traces, file paths or provider details to clients.
        return JSONResponse(status_code=500, content={"detail": "The server could not complete this request. Check the API logs."})

    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.CORS_ORIGINS or ["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/", include_in_schema=False)
    def root() -> dict:
        return {"name": "Commercial RAG Assistant API", "docs": "/docs", "health": "/api/health", "synthetic_data": True}

    @app.get("/api/health", response_model=HealthResponse)
    def health(svc: AppService = Depends(get_service)) -> dict:
        return svc.health()

    @app.post("/api/query", response_model=QueryResponse)
    def query(payload: QueryRequest, svc: AppService = Depends(get_service)) -> dict:
        try:
            return svc.query(payload.question, top_k=payload.top_k, filters=payload.filters.model_dump(), mode=payload.mode)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="The question could not be processed. Check the question, filters and retrieval mode.") from exc

    @app.post("/api/recommend", response_model=RecommendResponse)
    def recommend(payload: RecommendRequest, svc: AppService = Depends(get_service)) -> dict:
        return svc.recommend(payload.model_dump())

    @app.get("/api/prospects", response_model=ProspectListResponse)
    def prospects(
        industry: str | None = None,
        company_size: str | None = None,
        min_score: float = Query(default=0.0, ge=0.0, le=1.0),
        search: str | None = Query(default=None, max_length=100),
        sort: Literal["score", "company", "industry", "spend", "employees", "acquisition"] = "score",
        order: Literal["asc", "desc"] = "desc",
        limit: int = Query(default=25, ge=1, le=500),
        offset: int = Query(default=0, ge=0),
        format: Literal["json", "csv"] = "json",
        svc: AppService = Depends(get_service),
    ):
        result = svc.prospects(
            industry=industry, company_size=company_size, min_score=min_score, search=search,
            sort=sort, order=order, limit=limit, offset=offset, export_csv=(format == "csv"),
        )
        if format == "csv":
            return Response(
                content=result, media_type="text/csv",
                headers={"Content-Disposition": 'attachment; filename="synthetic_prospects.csv"'},
            )
        return result

    @app.get("/api/metrics", response_model=MetricsResponse)
    def metrics(svc: AppService = Depends(get_service)) -> dict:
        return svc.get_metrics()

    @app.get("/api/corpus")
    def corpus(
        q: str | None = Query(default=None, max_length=200),
        doc_id: str | None = None,
        doc_type: str | None = None,
        industry: str | None = None,
        spend_category: str | None = None,
        company_size: str | None = None,
        offer_type: str | None = None,
        limit: int = Query(default=24, ge=1, le=100),
        offset: int = Query(default=0, ge=0),
        svc: AppService = Depends(get_service),
    ):
        if doc_id:
            detail = svc.corpus_detail(doc_id)
            if detail is None:
                raise HTTPException(status_code=404, detail=f"Document '{doc_id}' was not found in the synthetic corpus.")
            return CorpusDetailResponse(**detail)
        return CorpusListResponse(**svc.corpus_list(q=q, doc_type=doc_type, industry=industry, spend_category=spend_category, company_size=company_size, offer_type=offer_type, limit=limit, offset=offset))

    return app


app = create_app()
