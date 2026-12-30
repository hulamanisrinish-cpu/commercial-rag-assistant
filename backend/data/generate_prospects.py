"""Generate 500 synthetic commercial prospects with a seeded acquisition label.

Run from backend/:  python data/generate_prospects.py
Output: data/prospects.csv
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
OUT = HERE / "prospects.csv"
SEED = 7
N = 500

INDUSTRIES = ["logistics", "retail", "saas", "manufacturing", "healthcare", "hospitality"]
SIZES = ["micro", "small", "mid", "enterprise"]
SIZE_P = [0.20, 0.38, 0.30, 0.12]

INDUSTRY_BASE = {"logistics": 0.30, "retail": 0.12, "saas": 0.48, "manufacturing": 0.20, "healthcare": 0.08, "hospitality": 0.02}
SIZE_SHIFT = {"micro": -0.55, "small": 0.10, "mid": 0.38, "enterprise": 0.22}
SPEND_WEIGHTS = {
    "logistics": {"fuel": 0.45, "travel": 0.18, "software": 0.08, "inventory": 0.25, "advertising": 0.04},
    "retail": {"fuel": 0.03, "travel": 0.10, "software": 0.06, "inventory": 0.55, "advertising": 0.26},
    "saas": {"fuel": 0.02, "travel": 0.18, "software": 0.42, "inventory": 0.03, "advertising": 0.35},
    "manufacturing": {"fuel": 0.20, "travel": 0.08, "software": 0.07, "inventory": 0.58, "advertising": 0.07},
    "healthcare": {"fuel": 0.04, "travel": 0.08, "software": 0.22, "inventory": 0.54, "advertising": 0.12},
    "hospitality": {"fuel": 0.20, "travel": 0.26, "software": 0.06, "inventory": 0.44, "advertising": 0.04},
}
SIZE_SPEND = {"micro": 2800, "small": 12000, "mid": 42000, "enterprise": 160000}
SIZE_EMPLOYEES = {"micro": (1, 9), "small": (10, 75), "mid": (76, 400), "enterprise": (401, 3500)}

ADJ = ["Northstar", "Blue Harbor", "Cedar", "Summit", "Ironwood", "Brightline", "Atlas", "Harborview", "Maple", "Redwood",
       "Silverbrook", "Copper", "Granite", "Juniper", "Lakeshore", "Oakline", "Pinecrest", "Riverstone", "Clearwater", "Halcyon"]
NOUN = ["Freight", "Supply", "Logistics", "Foods", "Clinics", "Labs", "Cloud", "Systems", "Retail", "Works",
        "Manufacturing", "Partners", "Hospitality", "Health", "Commerce", "Ventures", "Industries", "Group", "Collective", "Dynamics"]
SUFFIX = ["Inc.", "LLC", "Co.", "Group", "Holdings"]
CAMPAIGN = ["None", "Spring Growth", "Fleet Refresh", "Digital Push", "Supplier Spotlight", "Q4 Readiness"]


def sigmoid(x: np.ndarray) -> np.ndarray:
    return 1.0 / (1.0 + np.exp(-x))


def main() -> None:
    rng = np.random.default_rng(SEED)
    rows = []
    for i in range(N):
        industry = str(rng.choice(INDUSTRIES))
        size = str(rng.choice(SIZES, p=SIZE_P))
        lo, hi = SIZE_EMPLOYEES[size]
        employees = int(rng.integers(lo, hi + 1))
        years = int(np.clip(rng.normal({"micro": 3, "small": 7, "mid": 14, "enterprise": 24}[size], 5), 0.5, 60))
        revenue = float(np.round(employees * rng.uniform(0.16, 0.42) * rng.uniform(0.8, 1.3), 2))

        base_total = SIZE_SPEND[size] * float(rng.lognormal(0.0, 0.42))
        weights = np.array([SPEND_WEIGHTS[industry][c] for c in ("fuel", "travel", "software", "inventory", "advertising")])
        weights = weights * rng.lognormal(0.0, 0.35, size=5)
        weights = weights / weights.sum()
        spends = base_total * weights
        spends = np.round(spends / 100.0) * 100.0
        fuel, travel, software, inventory, advertising = [int(max(0, s)) for s in spends]
        total = fuel + travel + software + inventory + advertising

        usage = str(rng.choice(["none", "competitor", "own_partial", "own_primary"], p=[0.16, 0.42, 0.24, 0.18]))
        engagement = int(np.clip(rng.normal(55 + {"none": 0, "competitor": 4, "own_partial": -6, "own_primary": -12}[usage], 18), 5, 99))
        campaign = str(rng.choice(CAMPAIGN, p=[0.55, 0.09, 0.09, 0.09, 0.09, 0.09]))
        campaign_flag = 0.22 if campaign != "None" else 0.0

        fuel_share = fuel / max(total, 1)
        software_share = software / max(total, 1)
        advertising_share = advertising / max(total, 1)
        inventory_share = inventory / max(total, 1)
        log_spend = np.log1p(total)
        z = (
            -2.05
            + INDUSTRY_BASE[industry]
            + SIZE_SHIFT[size]
            + 0.34 * (log_spend - 9.2)
            + 0.80 * (engagement / 100.0 - 0.5) * 2
            + {"none": 0.55, "competitor": 0.18, "own_partial": -0.45, "own_primary": -1.05}[usage]
            + 0.035 * min(years, 25)
            + (revenue / 100.0) * 0.05
            + 0.45 * fuel_share
            + 0.35 * software_share
            + 0.25 * advertising_share
            - 0.10 * inventory_share
            + campaign_flag
        )
        p = float(sigmoid(z))
        acquisition = int(rng.random() < p)
        rows.append({
            "prospect_id": f"P-{i + 1:04d}",
            "company_name": f"{ADJ[i % len(ADJ)]} {NOUN[(i // len(ADJ)) % len(NOUN)]} {SUFFIX[i % len(SUFFIX)]}",
            "industry": industry,
            "company_size": size,
            "employees": employees,
            "annual_revenue_musd": revenue,
            "years_in_business": years,
            "monthly_spend_fuel": fuel,
            "monthly_spend_travel": travel,
            "monthly_spend_software": software,
            "monthly_spend_inventory": inventory,
            "monthly_spend_advertising": advertising,
            "current_card_usage": usage,
            "digital_engagement_score": engagement,
            "active_campaign": campaign,
            "latent_acquisition_probability": round(p, 4),
            "acquisition": acquisition,
        })

    df = pd.DataFrame(rows)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(OUT, index=False)
    print(f"Wrote {len(df)} synthetic prospects to {OUT}")
    print(f"Acquisition rate: {df['acquisition'].mean():.3f} ({df['acquisition'].sum()} positives)")
    print(df.groupby("industry")["acquisition"].agg(["count", "mean"]).round(3).to_string())


if __name__ == "__main__":
    main()
