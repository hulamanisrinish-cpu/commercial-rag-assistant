"""Synthetic prospect data helpers and the acquisition propensity model."""
from __future__ import annotations

from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, average_precision_score, brier_score_loss, confusion_matrix, f1_score, precision_score, recall_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

SEED = 2026
SPEND_COLS = ["monthly_spend_fuel", "monthly_spend_travel", "monthly_spend_software", "monthly_spend_inventory", "monthly_spend_advertising"]
SPEND_KEYS = ["fuel", "travel", "software", "inventory", "advertising"]
NUMERIC_FEATURES = [
    "employees", "annual_revenue_musd", "years_in_business", *SPEND_COLS, "total_spend", "digital_engagement_score",
    "fuel_share", "travel_share", "software_share", "inventory_share", "advertising_share",
]
CATEGORICAL_FEATURES = ["industry", "company_size", "current_card_usage"]
FEATURE_LABELS = {
    "total_spend": "total monthly spend", "digital_engagement_score": "digital engagement",
    "employees": "employee count", "annual_revenue_musd": "annual revenue", "years_in_business": "years in business",
    "monthly_spend_fuel": "fuel spend", "monthly_spend_travel": "travel spend", "monthly_spend_software": "software spend",
    "monthly_spend_inventory": "inventory spend", "monthly_spend_advertising": "advertising spend",
    "fuel_share": "fuel spend share", "travel_share": "travel spend share", "software_share": "software spend share",
    "inventory_share": "inventory spend share", "advertising_share": "advertising spend share",
}


def enrich_prospects(df: pd.DataFrame) -> pd.DataFrame:
    """Add total spend and spend shares without mutating the input."""
    out = df.copy()
    for col in SPEND_COLS:
        if col not in out.columns:
            out[col] = 0.0
        out[col] = pd.to_numeric(out[col], errors="coerce").fillna(0.0)
    out["total_spend"] = out[SPEND_COLS].sum(axis=1)
    denom = out["total_spend"].replace(0, 1.0)
    out["fuel_share"] = out["monthly_spend_fuel"] / denom
    out["travel_share"] = out["monthly_spend_travel"] / denom
    out["software_share"] = out["monthly_spend_software"] / denom
    out["inventory_share"] = out["monthly_spend_inventory"] / denom
    out["advertising_share"] = out["monthly_spend_advertising"] / denom
    return out


def profile_to_frame(profile: dict) -> pd.DataFrame:
    """Convert a recommender profile request into a one-row model frame."""
    spend = profile.get("monthly_spend") or {}
    row = {
        "industry": profile.get("industry", "retail"),
        "company_size": profile.get("company_size", "small"),
        "employees": profile.get("employees", 0) or 0,
        "annual_revenue_musd": profile.get("annual_revenue_musd", 0.0) or 0.0,
        "years_in_business": profile.get("years_in_business", 0) or 0,
        "current_card_usage": profile.get("current_card_usage", "competitor"),
        "digital_engagement_score": profile.get("digital_engagement_score", 50) or 0,
    }
    for key, col in zip(SPEND_KEYS, SPEND_COLS):
        row[col] = float(spend.get(key, 0) or 0)
    return enrich_prospects(pd.DataFrame([row]))


def _make_pipeline() -> Pipeline:
    numeric = Pipeline([("imputer", SimpleImputer(strategy="median")), ("scaler", StandardScaler())])
    categorical = Pipeline([("imputer", SimpleImputer(strategy="most_frequent")), ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False))])
    prep = ColumnTransformer([("num", numeric, NUMERIC_FEATURES), ("cat", categorical, CATEGORICAL_FEATURES)])
    return Pipeline([("prep", prep), ("clf", LogisticRegression(max_iter=3000, C=0.8, random_state=SEED))])


class PropensityModel:
    def __init__(self) -> None:
        self.pipeline = _make_pipeline()
        self._feature_names: list[str] | None = None

    def fit(self, df: pd.DataFrame) -> "PropensityModel":
        data = enrich_prospects(df)
        self.pipeline.fit(data, data["acquisition"].astype(int))
        self._feature_names = None
        return self

    def predict_proba(self, df: pd.DataFrame) -> np.ndarray:
        data = enrich_prospects(df)
        return self.pipeline.predict_proba(data)[:, 1]

    def _names(self) -> list[str]:
        if self._feature_names is not None:
            return self._feature_names
        prep = self.pipeline.named_steps["prep"]
        names: list[str] = list(NUMERIC_FEATURES)
        enc = prep.named_transformers_["cat"].named_steps["onehot"]
        for col, cats in zip(CATEGORICAL_FEATURES, enc.categories_):
            names.extend(f"{col}={cat}" for cat in cats)
        self._feature_names = names
        return names

    def explain(self, row: pd.DataFrame, top_n: int = 3) -> list[dict]:
        data = enrich_prospects(row)
        prep = self.pipeline.named_steps["prep"]
        clf = self.pipeline.named_steps["clf"]
        transformed = prep.transform(data)
        coef = clf.coef_[0]
        contributions = np.asarray(transformed[0]) * coef
        names = self._names()
        pairs = sorted(zip(names, contributions), key=lambda kv: (-kv[1], kv[0]))
        out = []
        for name, value in pairs[:top_n]:
            out.append({"feature": _label(name), "impact": round(float(value), 4), "raw_feature": name})
        return out

    def global_coefficients(self, top_n: int = 12) -> list[dict]:
        coef = self.pipeline.named_steps["clf"].coef_[0]
        names = self._names()
        pairs = sorted(zip(names, coef), key=lambda kv: (-abs(kv[1]), kv[0]))
        return [{"feature": _label(n), "coefficient": round(float(c), 4)} for n, c in pairs[:top_n]]

    def save(self, path: Path | str) -> None:
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        joblib.dump(self, path)

    @classmethod
    def load(cls, path: Path | str) -> "PropensityModel":
        obj = joblib.load(path)
        if not isinstance(obj, cls):
            raise TypeError("artifact is not a PropensityModel")
        return obj


def _label(name: str) -> str:
    if name in FEATURE_LABELS:
        return FEATURE_LABELS[name]
    if "=" in name:
        key, value = name.split("=", 1)
        prefix = {"current_card_usage": "card usage", "company_size": "company size", "industry": "industry"}.get(key, key)
        return f"{prefix}: {value}"
    return name.replace("_", " ")


def band_for(score: float) -> str:
    if score >= 0.65:
        return "high"
    if score >= 0.40:
        return "medium"
    return "low"


def evaluate_propensity(df: pd.DataFrame, seed: int = SEED) -> tuple[PropensityModel, dict]:
    """Fit on a stratified 80/20 split, report holdout metrics, then refit on all rows."""
    data = enrich_prospects(df)
    train, test = train_test_split(data, test_size=0.2, random_state=seed, stratify=data["acquisition"].astype(int))
    model = PropensityModel().fit(train)
    proba = model.predict_proba(test)
    y = test["acquisition"].astype(int).to_numpy()
    pred = (proba >= 0.5).astype(int)

    bins = [0.0, 0.2, 0.4, 0.6, 0.8, 1.0]
    calibration = []
    for lo, hi in zip(bins[:-1], bins[1:]):
        mask = (proba >= lo) & (proba < hi if hi < 1.0 else proba <= hi)
        calibration.append({
            "bin": f"{int(lo * 100)}-{int(hi * 100)}%",
            "count": int(mask.sum()),
            "mean_predicted": round(float(proba[mask].mean()), 4) if mask.any() else None,
            "observed_rate": round(float(y[mask].mean()), 4) if mask.any() else None,
        })

    tm = confusion_matrix(y, pred, labels=[0, 1])
    metrics = {
        "model": "LogisticRegression (scaled numeric + one-hot categorical, C=0.8)",
        "seed": seed,
        "train_rows": int(len(train)),
        "test_rows": int(len(test)),
        "positives_total": int(data["acquisition"].sum()),
        "positive_rate": round(float(data["acquisition"].mean()), 4),
        "roc_auc": round(float(roc_auc_score(y, proba)), 4),
        "average_precision": round(float(average_precision_score(y, proba)), 4),
        "brier": round(float(brier_score_loss(y, proba)), 4),
        "accuracy": round(float(accuracy_score(y, pred)), 4),
        "precision": round(float(precision_score(y, pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y, pred, zero_division=0)), 4),
        "f1": round(float(f1_score(y, pred, zero_division=0)), 4),
        "confusion_matrix": {"tn": int(tm[0, 0]), "fp": int(tm[0, 1]), "fn": int(tm[1, 0]), "tp": int(tm[1, 1])},
        "calibration": calibration,
        "top_coefficients": model.global_coefficients(10),
        "test_score_distribution": {
            "min": round(float(proba.min()), 4), "p25": round(float(np.percentile(proba, 25)), 4),
            "median": round(float(np.median(proba)), 4), "p75": round(float(np.percentile(proba, 75)), 4),
            "max": round(float(proba.max()), 4),
        },
    }
    # Refit on all available rows for serving, after reporting honest holdout metrics.
    final_model = PropensityModel().fit(data)
    metrics["top_coefficients"] = final_model.global_coefficients(10)
    return final_model, metrics
