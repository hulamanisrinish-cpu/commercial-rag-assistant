---
id: policy-013
title: Model Risk Review for Propensity Scores
doc_type: policy
industry: all
spend_category: general
company_size: all
offer_type: general
eligibility: general
summary: Propensity scores are decision support; performance, calibration and drift are reviewed before production use.
---

# Model Risk Review for Propensity Scores

> Synthetic document for the Commercial RAG Assistant. Not a real offer or issuer term.

## Use

Propensity scores rank synthetic prospects for analyst attention. They do not make credit decisions and do not determine eligibility.

## Review

Before any production use, the model needs holdout ROC-AUC, calibration, segment-level performance and a drift monitoring plan.

## Monitoring

The synthetic benchmark reports ROC-AUC, average precision, Brier score and calibration bins. A production model would add monthly drift alerts.
