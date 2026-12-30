"""Shared pytest fixtures. Tests use the deterministic fallback embedder and no reranker so they run offline and fast."""
from __future__ import annotations

import sys
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[1]
if str(BACKEND) not in sys.path:
    sys.path.insert(0, str(BACKEND))

from src.api import create_app  # noqa: E402
from src.service import AppService  # noqa: E402


@pytest.fixture(scope="session")
def service() -> AppService:
    return AppService(prefer_model=False, load_reranker=False, export_artifacts=False)


@pytest.fixture(scope="session")
def client(service: AppService):
    from fastapi.testclient import TestClient
    app = create_app(service=service)
    with TestClient(app) as test_client:
        yield test_client
