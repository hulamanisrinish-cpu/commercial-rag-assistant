---
id: policy-015
title: Retention of Evaluation Artifacts
doc_type: policy
industry: all
spend_category: general
company_size: all
offer_type: general
eligibility: general
summary: Evaluation scripts, labelled questions, metrics and plots are versioned so any README number can be reproduced.
---

# Retention of Evaluation Artifacts

> Synthetic document for the Commercial RAG Assistant. Not a real offer or issuer term.

## Artifacts

The evaluation script, 45 labelled questions, metrics JSON, ablation CSVs, model metrics and plots are kept in the repository.

## Reproducibility

Every metric in the README must be reproducible by running the documented evaluation command with the stated seeds and model versions.

## Changes

If the corpus, chunking or model changes, the evaluation is re-run and the README numbers are updated in the same commit.
