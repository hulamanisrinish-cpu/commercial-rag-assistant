---
id: policy-005
title: Prospect Data Minimization
doc_type: policy
industry: all
spend_category: general
company_size: all
offer_type: general
eligibility: general
summary: Store only the fields needed for scoring and recommendation; no contact details or personal data.
---

# Prospect Data Minimization

> Synthetic document for the Commercial RAG Assistant. Not a real offer or issuer term.

## Fields

Prospect records store firmographic fields, category spend, card usage and an engagement score. They do not store personal names, email addresses, phone numbers or payment credentials.

## Retention

Synthetic prospect rows are regenerated from a seed and kept in the repository for reproducibility. The API does not persist user-submitted profile data.

## Access

In a production system, access would be role-based and logged. This demonstration has no authentication and must not hold real data.
