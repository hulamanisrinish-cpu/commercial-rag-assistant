---
id: policy-008
title: Offer Version Control
doc_type: policy
industry: all
spend_category: general
company_size: all
offer_type: general
eligibility: general
summary: Each offer has one canonical document id; changes create a new version and update the evaluation set.
---

# Offer Version Control

> Synthetic document for the Commercial RAG Assistant. Not a real offer or issuer term.

## Canonical id

Each synthetic offer has one canonical document id such as offer-001. The document id stays stable across minor wording fixes.

## Term changes

A change to a rate, fee, cap or eligibility rule creates a new version timestamp, updates the corpus and requires the evaluation suite to be re-run.

## Rollback

The previous version and metrics remain in git history. The dashboard shows the timestamp of the latest evaluation run.
