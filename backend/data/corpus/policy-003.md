---
id: policy-003
title: AI Answer Citation Policy
doc_type: policy
industry: all
spend_category: general
company_size: all
offer_type: general
eligibility: general
summary: Every factual sentence in an assistant answer must cite a retrieved doc id; uncited claims are removed.
---

# AI Answer Citation Policy

> Synthetic document for the Commercial RAG Assistant. Not a real offer or issuer term.

## Citation rule

Every factual sentence in an assistant answer must carry a citation in the form [doc-id] that maps to a retrieved chunk.

## Validation

The citation validator removes sentences that cite an unknown or non-retrieved document. An answerable response with no valid citation is replaced by a fallback refusal.

## Display

Citation chips must expand to the source chunk and show the document title and score. The user must be able to verify each claim in two interactions or fewer.
