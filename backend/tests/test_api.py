def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["corpus_docs"] == 100
    assert body["prospects"] == 500
    assert body["synthetic_data"] is True
    assert "American Express" in body["disclaimer"]


def test_corpus_list_search_filters_and_detail(client):
    listing = client.get("/api/corpus", params={"limit": 100}).json()
    assert listing["total"] == 100
    assert len(listing["documents"]) == 100
    assert "offer" in listing["facets"]["doc_types"]
    fuel = client.get("/api/corpus", params={"q": "cashback", "doc_type": "offer", "limit": 50}).json()
    assert fuel["filtered"] == len(fuel["documents"]) >= 15
    filtered = client.get("/api/corpus", params={"industry": "logistics", "spend_category": "fuel", "limit": 50}).json()
    assert filtered["filtered"] >= 2
    for doc in filtered["documents"]:
        assert doc["metadata"]["industry"] == "logistics"
        assert doc["metadata"]["spend_category"] == "fuel"
    detail = client.get("/api/corpus", params={"doc_id": "offer-001"}).json()
    assert detail["document"]["id"] == "offer-001"
    assert len(detail["chunks_semantic"]) == 4
    assert len(detail["chunks_fixed"]) >= 1
    assert detail["chunks_semantic"][0]["chunk_id"] == "offer-001::s0"
    missing = client.get("/api/corpus", params={"doc_id": "nope-999"})
    assert missing.status_code == 404


def test_query_validation_and_answer(client):
    bad = client.post("/api/query", json={"question": "", "top_k": 5})
    assert bad.status_code == 422
    too_many = client.post("/api/query", json={"question": "fuel card", "top_k": 50})
    assert too_many.status_code == 422
    bad_mode = client.post("/api/query", json={"question": "fuel card", "mode": "magic"})
    assert bad_mode.status_code == 422
    ok = client.post("/api/query", json={"question": "What cashback does the Logistics Fuel Cashback Card earn?", "top_k": 5})
    assert ok.status_code == 200
    body = ok.json()
    assert body["guardrail"]["triggered"] is False
    assert body["citations"][0]["doc_id"] == "offer-001"
    assert "offer-001" in body["answer"]
    assert body["synthetic_data"] is True
    assert body["disclaimer"]


def test_recommend_endpoint_returns_ranked_eligible_offer(client):
    payload = {
        "industry": "logistics", "company_size": "small",
        "monthly_spend": {"fuel": 28000, "travel": 6000, "software": 3000, "inventory": 12000, "advertising": 2000},
        "years_in_business": 6, "current_card_usage": "competitor", "digital_engagement_score": 72,
    }
    response = client.post("/api/recommend", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["recommendations"][0]["doc_id"] == "offer-001"
    top = body["recommendations"][0]
    assert top["eligibility"]["status"] == "eligible"
    assert 0.5 < top["match_score"] <= 1.0
    assert "[offer-001]" in top["pitch"]
    assert top["citations"]
    assert body["profile_summary"].startswith("Logistics")
    assert 0.0 <= body["propensity_score"] <= 1.0
    assert body["propensity_band"] in {"low", "medium", "high"}
    assert body["propensity_drivers"]
    scores = [r["match_score"] for r in body["recommendations"]]
    assert scores == sorted(scores, reverse=True)
    for rec in body["recommendations"]:
        assert rec["eligibility"]["status"] in {"eligible", "review", "not_eligible"}


def test_recommend_validation(client):
    no_spend = client.post("/api/recommend", json={"industry": "logistics", "company_size": "small", "monthly_spend": {}})
    assert no_spend.status_code == 422
    negative = client.post("/api/recommend", json={"industry": "logistics", "company_size": "small", "monthly_spend": {"fuel": -5}})
    assert negative.status_code == 422
    bad_industry = client.post("/api/recommend", json={"industry": "banking", "company_size": "small", "monthly_spend": {"fuel": 1000}})
    assert bad_industry.status_code == 422


def test_metrics_endpoint_shape(client):
    response = client.get("/api/metrics")
    assert response.status_code == 200
    body = response.json()
    assert "available" in body
    if body["available"]:
        assert "retrieval" in body and "generation" in body and "latency" in body
        assert body["generation"]["mode"] == "offline_proxy"
        assert body["metadata"]["n_questions"] == 45
