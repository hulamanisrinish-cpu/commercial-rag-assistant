import pandas as pd

from src import config
from src.prospects import (
    PropensityModel, band_for, enrich_prospects, evaluate_propensity, profile_to_frame,
)


def test_enrich_prospects_computes_total_and_shares():
    df = pd.DataFrame([{
        "industry": "logistics", "company_size": "small", "employees": 40, "annual_revenue_musd": 9.0,
        "years_in_business": 6, "monthly_spend_fuel": 28000, "monthly_spend_travel": 6000,
        "monthly_spend_software": 3000, "monthly_spend_inventory": 12000, "monthly_spend_advertising": 1000,
        "current_card_usage": "competitor", "digital_engagement_score": 72, "acquisition": 1,
    }])
    out = enrich_prospects(df)
    assert out.loc[0, "total_spend"] == 50000
    assert abs(out.loc[0, "fuel_share"] - 0.56) < 1e-9
    assert abs(out[["fuel_share", "travel_share", "software_share", "inventory_share", "advertising_share"]].sum(axis=1).iloc[0] - 1.0) < 1e-9


def test_propensity_model_holdout_metrics_are_real():
    df = pd.read_csv(config.PROSPECTS_CSV)
    model, metrics = evaluate_propensity(df)
    assert metrics["roc_auc"] > 0.65
    assert metrics["roc_auc"] < 1.0
    assert 0.0 <= metrics["brier"] <= 1.0
    assert metrics["train_rows"] == 400 and metrics["test_rows"] == 100
    assert sum(b["count"] for b in metrics["calibration"]) == 100
    probs = model.predict_proba(df)
    assert len(probs) == 500
    assert ((probs >= 0) & (probs <= 1)).all()


def test_profile_scoring_explanations_and_banding():
    df = pd.read_csv(config.PROSPECTS_CSV)
    model = PropensityModel().fit(df)
    frame = profile_to_frame({
        "industry": "logistics", "company_size": "small", "years_in_business": 6,
        "current_card_usage": "competitor", "digital_engagement_score": 72,
        "monthly_spend": {"fuel": 28000, "travel": 6000, "software": 3000, "inventory": 12000, "advertising": 1000},
    })
    score = float(model.predict_proba(frame)[0])
    assert 0.0 < score < 1.0
    drivers = model.explain(frame, top_n=3)
    assert len(drivers) == 3
    assert all("feature" in d and "impact" in d for d in drivers)
    assert set(band_for(s) for s in (0.1, 0.5, 0.8)) == {"low", "medium", "high"}


def test_propensity_model_save_load_roundtrip(tmp_path):
    df = pd.read_csv(config.PROSPECTS_CSV).head(120)
    model = PropensityModel().fit(df)
    path = tmp_path / "model.pkl"
    model.save(path)
    loaded = PropensityModel.load(path)
    assert abs(float(model.predict_proba(df)[0]) - float(loaded.predict_proba(df)[0])) < 1e-9


def test_service_prospects_filters_and_csv_export(client):
    all_rows = client.get("/api/prospects", params={"limit": 5}).json()
    assert all_rows["total"] == 500
    assert len(all_rows["rows"]) == 5
    assert sum(x["count"] for x in all_rows["distribution"]) == 500
    filtered = client.get("/api/prospects", params={"industry": "logistics", "min_score": 0.5, "limit": 100}).json()
    assert filtered["filtered"] <= filtered["total"]
    for row in filtered["rows"]:
        assert row["industry"] == "logistics"
        assert row["propensity_score"] >= 0.5
    response = client.get("/api/prospects", params={"format": "csv", "limit": 10})
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/csv")
    assert response.text.splitlines()[0].startswith("prospect_id,company_name")
    assert len(response.text.strip().splitlines()) == 501
