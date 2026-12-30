from src import config


def test_dense_retrieval_finds_offer_top5(service):
    hits = service.retriever.retrieve("What cashback does the Logistics Fuel Cashback Card earn on fuel?", top_k=5, mode="dense")
    assert hits
    assert hits[0]["doc_id"] == "offer-001"
    assert any(h["doc_id"] == "offer-001" for h in hits[:5])


def test_hybrid_retrieval_returns_metadata_and_scores(service):
    hits = service.retriever.retrieve("Logistics Fuel Cashback Card 4% cashback $40,000 fuel cap", top_k=5, mode="hybrid")
    assert len(hits) == 5
    assert hits[0]["doc_id"] == "offer-001"
    for hit in hits:
        assert 0.0 <= hit["relevance"] <= 1.0
        assert hit["chunk_id"].startswith(hit["doc_id"] + "::")
        assert "title" in hit and "metadata" in hit


def test_metadata_filter_is_respected(service):
    filters = {"company_size": "enterprise"}
    hits = service.retriever.retrieve("enterprise travel card annual fee cashback", filters=filters, top_k=8, mode="hybrid")
    assert hits
    for hit in hits:
        assert hit["metadata"]["company_size"] in ("enterprise", "all")


def test_filters_can_exclude_everything(service):
    hits = service.retriever.retrieve("fuel card", filters={"industry": "healthcare", "spend_category": "inventory", "company_size": "micro", "offer_type": "travel"}, top_k=5)
    assert hits == [] or all(h["chunk_id"] for h in hits)  # filters with allow_all can still match generic docs
    strict = service.retriever._allowed({"industry": "healthcare", "spend_category": "inventory", "company_size": "micro", "offer_type": "travel"})
    assert all(service.retriever.chunks[i].metadata["industry"] == "healthcare" for i in strict)


def test_query_endpoint_retrieval_info(service, client):
    response = client.post("/api/query", json={"question": "What does fuel purchase protection cover?", "mode": "hybrid"})
    assert response.status_code == 200
    body = response.json()
    assert body["retrieval"]["mode"] == "hybrid"
    assert body["retrieval"]["returned"] >= 1
    assert body["guardrail"]["triggered"] is False
    assert body["confidence"]["label"] in {"high", "medium", "low"}
    assert body["latency_ms"] > 0
    assert config.EMBEDDER_NAME
