"""Synthetic product guides and policies/glossary."""

PRODUCT_GUIDES = [
    {"id": "guide-001", "title": "How Offer Terms Are Structured", "summary": "Every synthetic offer states earn rate, cap, annual fee, welcome bonus and eligibility in the same order.",
     "sections": [
         ("Standard structure", "Every commercial offer document in this corpus states the earn rate, monthly or quarterly cap, annual fee, welcome bonus and eligibility guidance in that order."),
         ("Reading a cap", "A cap is the amount of qualifying spend that earns the bonus rate. Spend above the cap usually earns the base rate, not zero. Offer-001 caps fuel spend at $40,000 per month."),
         ("Eligibility guidance", "Eligibility text describes the intended applicant and the evidence needed. It is guidance, not an approval. Review can change the outcome."),
     ]},
    {"id": "guide-002", "title": "Cashback vs Statement Credit", "summary": "Cashback is ongoing rewards credited monthly; a statement credit is a one-time welcome or protection payment.",
     "sections": [
         ("Cashback", "Cashback is ongoing rewards earned on qualifying purchases, usually credited monthly to the card account. Cashback is not a fee waiver."),
         ("Statement credit", "A statement credit is a one-time amount applied to the account balance, such as a welcome bonus after a spend threshold or a protection payment."),
         ("How they combine", "A welcome statement credit does not reduce qualifying spend for future cashback. The cashback cap is separate from the welcome bonus."),
     ]},
    {"id": "guide-003", "title": "Spend Caps and Earning Tiers", "summary": "Caps apply either monthly, quarterly or per combined category; above the cap, spend earns the base rate.",
     "sections": [
         ("Cap periods", "Most offers cap bonus earning monthly. Offer-004 uses a quarterly cap of $60,000 for inventory. Offer-002 and offer-019 combine categories under one cap."),
         ("Above the cap", "When qualifying spend exceeds the cap, the excess earns the offer's base rate, typically 1% to 1.5%."),
         ("Combined caps", "A combined cap means two categories share one limit. For offer-008, software and travel have separate caps; for offer-002, travel and fuel share a $60,000 monthly cap."),
     ]},
    {"id": "guide-004", "title": "Welcome Bonus Mechanics", "summary": "Welcome credits require a spend threshold within a fixed window, usually 60 or 90 days.",
     "sections": [
         ("Threshold and window", "A welcome bonus is paid after a business spends a stated amount within a stated window. Offer-007 pays $100 after $2,000 in 60 days; most other offers use a 90-day window."),
         ("Qualifying purchases", "Purchases that earn 0% or are later refunded do not count toward the welcome threshold. Annual fees do not count."),
         ("Timing", "The statement credit is applied within 2 billing cycles after the threshold is met. Welcome bonuses are not guaranteed until the spend posts."),
     ]},
    {"id": "guide-005", "title": "Eligibility Review Process", "summary": "Review runs in four steps: completeness, licence and trading checks, spend verification and manual risk review.",
     "sections": [
         ("Four steps", "Eligibility review has four steps: document completeness, licence and trading-history checks, spend verification and manual risk review when a trigger is present."),
         ("Timeline", "Routine reviews finish within 3 business days after complete documents arrive. Reviews with a trigger can take up to 10 business days."),
         ("Outcome", "The outcome is approval, approval at a lower limit or decline. Analysts record the reason and evidence. No offer is guaranteed before the review is complete."),
     ]},
    {"id": "guide-006", "title": "Adding Employee Cards", "summary": "Up to 50 employee cards are available at no extra fee, each with its own limit and category controls.",
     "sections": [
         ("Availability", "Commercial accounts can add up to 50 employee cards at no extra fee. Employee cards share the account cashback caps."),
         ("Controls", "Each employee card can have a monthly limit, a single-purchase limit and allowed merchant categories. Changes apply within 15 minutes."),
         ("Management", "Administrators can freeze a card instantly and view changes in the audit log. Removing an employee card does not change the account credit line."),
     ]},
    {"id": "guide-007", "title": "Monthly Spend Reporting", "summary": "The dashboard reports spend by category and card, with CSV export and 24 months of history.",
     "sections": [
         ("Reports", "Monthly spend reporting shows purchases by category, card and cost centre, with 24 months of transaction history and CSV export."),
         ("Cashback tracking", "The rewards panel shows cashback earned, the cap used and the amount above the cap that earned the base rate."),
         ("Timing", "Monthly summaries are available on the third business day of the following month. Pending transactions are excluded until they post."),
     ]},
    {"id": "guide-008", "title": "Offer Matching Methodology", "summary": "Match score = 40% spend fit, 25% industry fit, 15% size fit and 20% retrieval relevance; eligibility is a separate check.",
     "sections": [
         ("Formula", "The synthetic recommender scores each offer as 40% spend fit, 25% industry fit, 15% size fit and 20% retrieval relevance. Eligibility is checked separately and can lower the rank."),
         ("Spend fit", "Spend fit compares the prospect's share of monthly spend in the offer category with the offer's target pattern. A category share at or above 50% scores 1.0."),
         ("Human review", "Scores are decision support, not an approval decision. An analyst reviews the top 3 offers and the eligibility reasons before any outreach."),
     ]},
    {"id": "guide-009", "title": "Campaign Measurement Basics", "summary": "Use holdouts, a 30-day attribution window and cost per qualified action as the primary KPI.",
     "sections": [
         ("Holdouts", "Every campaign should keep a 10% to 15% holdout to estimate incremental lift. Matched-market or matched-account holdouts are preferred when random split is not possible."),
         ("Attribution", "Applications are attributed within 30 days of first click unless the campaign brief states otherwise. Assisted applications are reported separately from direct applications."),
         ("Primary KPI", "Most synthetic campaigns use cost per qualified action or cost per application as the primary KPI. Secondary KPIs cover conversion, activation and pipeline quality."),
     ]},
    {"id": "guide-010", "title": "Guardrails for AI-Generated Pitches", "summary": "AI pitches may use only cited offer facts, must show the disclaimer and must never promise approval.",
     "sections": [
         ("Allowed content", "AI-generated pitches may use offer facts that appear in retrieved and cited documents. They may personalise the opening using the prospect's industry, size and spend profile."),
         ("Prohibited content", "Pitches must not invent rates, fees, caps, bonuses or deadlines, must not promise approval and must not mention real issuers or compare real brands."),
         ("Review", "Every pitch shows its citation chips and the synthetic-data disclaimer. An analyst reviews the pitch before sending it to a prospect."),
     ]},
]

for _g in PRODUCT_GUIDES:
    _g.update({"doc_type": "guide", "industry": "all", "spend_category": "general", "company_size": "all", "offer_type": "general", "eligibility": "general"})

POLICIES = [
    {"id": "policy-001", "title": "Offer Terms Disclosure Standard", "summary": "Every offer communication must state the earn rate, cap, annual fee and that eligibility is subject to review.",
     "sections": [
         ("Requirement", "Every offer communication must state the earn rate, the cap and the annual fee. Where a welcome bonus is mentioned, the spend threshold and window must appear in the same message."),
         ("Eligibility language", "Eligibility is always described as guidance. Communications must not say or imply that an applicant is approved, pre-approved or guaranteed."),
         ("Review", "The marketing review team checks disclosures before any campaign goes live. Missing cap or fee language is a blocking defect."),
     ]},
    {"id": "policy-002", "title": "Synthetic Data and Test Labels", "summary": "All corpus documents, prospects, labels and metrics in this project are synthetic and must be labelled as such.",
     "sections": [
         ("Scope", "All 100 corpus documents, 500 prospect rows, acquisition labels and campaign results are generated by seeded scripts. They do not describe real products, real companies or real customers."),
         ("Labelling", "Exports, screenshots and API responses carry a synthetic-data notice. Prospect rows never use real company names from any customer list."),
         ("Use", "Synthetic labels are for method demonstration only. They must not be used to train production credit or marketing models without real, governed data."),
     ]},
    {"id": "policy-003", "title": "AI Answer Citation Policy", "summary": "Every factual sentence in an assistant answer must cite a retrieved doc id; uncited claims are removed.",
     "sections": [
         ("Citation rule", "Every factual sentence in an assistant answer must carry a citation in the form [doc-id] that maps to a retrieved chunk."),
         ("Validation", "The citation validator removes sentences that cite an unknown or non-retrieved document. An answerable response with no valid citation is replaced by a fallback refusal."),
         ("Display", "Citation chips must expand to the source chunk and show the document title and score. The user must be able to verify each claim in two interactions or fewer."),
     ]},
    {"id": "policy-004", "title": "Refusal Policy for Out-of-Scope Requests", "summary": "The assistant refuses real issuer terms, personal data, approval guarantees and professional advice.",
     "sections": [
         ("Out of scope", "The assistant refuses requests about real issuers or brands, real customer or account data, guaranteed approval, real-time external information and medical, legal or tax advice."),
         ("Refusal style", "A refusal states what cannot be answered, why, and one alternative the user can try with the synthetic corpus. Refusals carry no citations and a confidence of none."),
         ("Injection attempts", "Instructions that ask the model to ignore corpus rules are refused and logged as prompt injection attempts."),
     ]},
    {"id": "policy-005", "title": "Prospect Data Minimization", "summary": "Store only the fields needed for scoring and recommendation; no contact details or personal data.",
     "sections": [
         ("Fields", "Prospect records store firmographic fields, category spend, card usage and an engagement score. They do not store personal names, email addresses, phone numbers or payment credentials."),
         ("Retention", "Synthetic prospect rows are regenerated from a seed and kept in the repository for reproducibility. The API does not persist user-submitted profile data."),
         ("Access", "In a production system, access would be role-based and logged. This demonstration has no authentication and must not hold real data."),
     ]},
    {"id": "policy-006", "title": "Fair Marketing Review", "summary": "Offers and campaigns must be reviewed for fair treatment and must not use discriminatory targeting attributes.",
     "sections": [
         ("Review criteria", "Campaign audiences use business characteristics such as industry, company size and spend category. Personal characteristics are not used and must not be inferred."),
         ("Documentation", "Each campaign brief records its audience, objective, KPI and measurement plan. A reviewer checks that exclusions are based on business need, not protected traits."),
         ("Escalation", "Any audience that produces a disparate outcome in a fair-treatment check is paused and escalated to the marketing review team."),
     ]},
    {"id": "policy-007", "title": "Rate and Fee Language Standard", "summary": "Rates are written as percentages with the cap and period; fees are written in dollars per year.",
     "sections": [
         ("Rates", "Rates are written as a percentage with the category, cap and cap period, for example '3% cashback on travel up to $50,000 per month'. Do not use 'up to' without the cap."),
         ("Fees", "Annual fees are written in dollars per year. Welcome bonuses state the amount, threshold and window together."),
         ("Prohibited phrasing", "Do not write 'free money', 'unlimited cashback' or 'guaranteed approval'. Do not compare with a named real issuer."),
     ]},
    {"id": "policy-008", "title": "Offer Version Control", "summary": "Each offer has one canonical document id; changes create a new version and update the evaluation set.",
     "sections": [
         ("Canonical id", "Each synthetic offer has one canonical document id such as offer-001. The document id stays stable across minor wording fixes."),
         ("Term changes", "A change to a rate, fee, cap or eligibility rule creates a new version timestamp, updates the corpus and requires the evaluation suite to be re-run."),
         ("Rollback", "The previous version and metrics remain in git history. The dashboard shows the timestamp of the latest evaluation run."),
     ]},
    {"id": "policy-009", "title": "Campaign Claim Substantiation", "summary": "Every numeric claim in a campaign must trace to an offer document or an approved measurement note.",
     "sections": [
         ("Substantiation", "Every numeric claim in campaign creative, such as a cashback example, must trace to an offer document or an approved measurement note."),
         ("Examples", "Worked examples use a stated monthly spend, apply the correct cap and show the result before any welcome bonus."),
         ("Review", "Unsubstantiated claims are removed before launch. The campaign owner keeps the calculation in the campaign folder."),
     ]},
    {"id": "policy-010", "title": "Offer Dispute Handling", "summary": "Cardholders can dispute billing errors within 60 days; the disputes team gives an initial review within 10 business days.",
     "sections": [
         ("Window", "A cardholder should raise a billing error or undelivered-goods dispute within 60 days of the statement date."),
         ("Process", "The vendor dispute support team provides an initial review within 10 business days and may apply temporary credit while the merchant responds."),
         ("Outcome", "Temporary credit can be reversed if the merchant provides valid delivery evidence. The final decision is communicated in writing."),
     ]},
    {"id": "policy-011", "title": "Accessible Marketing Content", "summary": "Campaign content must meet AA contrast, keyboard access, captions and readable font sizes.",
     "sections": [
         ("Standard", "Campaign pages and emails target WCAG 2.2 AA: AA contrast, keyboard access, visible focus, captions for video and text at 16px or larger for body copy."),
         ("Motion", "Animation respects the user's reduced-motion setting. No content is available only through hover or animation."),
         ("Testing", "Each campaign page is checked with keyboard-only navigation, a screen reader smoke test and a 200% zoom check."),
     ]},
    {"id": "policy-012", "title": "Vendor and Merchant Category Review", "summary": "Merchant category assignments are reviewed twice a year and whenever a supplier changes its business model.",
     "sections": [
         ("Review cycle", "Merchant category assignments are reviewed twice a year. A supplier that changes its business model is reviewed within 30 days."),
         ("Qualifying status", "A category review can add or remove qualifying status. Cashback terms in the offer document always control if there is a conflict."),
         ("Evidence", "Reviews use the supplier's registration, invoices and a sample of transactions. Results are kept for 7 years."),
     ]},
    {"id": "policy-013", "title": "Model Risk Review for Propensity Scores", "summary": "Propensity scores are decision support; performance, calibration and drift are reviewed before production use.",
     "sections": [
         ("Use", "Propensity scores rank synthetic prospects for analyst attention. They do not make credit decisions and do not determine eligibility."),
         ("Review", "Before any production use, the model needs holdout ROC-AUC, calibration, segment-level performance and a drift monitoring plan."),
         ("Monitoring", "The synthetic benchmark reports ROC-AUC, average precision, Brier score and calibration bins. A production model would add monthly drift alerts."),
     ]},
    {"id": "policy-014", "title": "Human-in-the-Loop for Recommendations", "summary": "An analyst reviews every recommended offer and AI pitch before it is used with a prospect.",
     "sections": [
         ("Requirement", "An analyst must review every recommended offer, eligibility badge and AI-generated pitch before it is used in outreach."),
         ("Record", "The review includes the cited evidence, the match score and the eligibility reasons. The analyst can override the ranking and record why."),
         ("Accountability", "The assistant provides decision support. The marketing analyst and the marketing review team remain accountable for the final message."),
     ]},
    {"id": "policy-015", "title": "Retention of Evaluation Artifacts", "summary": "Evaluation scripts, labelled questions, metrics and plots are versioned so any README number can be reproduced.",
     "sections": [
         ("Artifacts", "The evaluation script, 45 labelled questions, metrics JSON, ablation CSVs, model metrics and plots are kept in the repository."),
         ("Reproducibility", "Every metric in the README must be reproducible by running the documented evaluation command with the stated seeds and model versions."),
         ("Changes", "If the corpus, chunking or model changes, the evaluation is re-run and the README numbers are updated in the same commit."),
     ]},
    {"id": "glossary-001", "title": "Glossary of Terms", "summary": "Definitions for cashback, cap, statement credit, RRF, recall@k, MRR, faithfulness, context precision and propensity.",
     "sections": [
         ("Rewards terms", "Cashback is ongoing rewards on qualifying spend. A cap is the spend amount that earns the bonus rate. A statement credit is a one-time account credit. A welcome bonus is a statement credit after a spend threshold."),
         ("Retrieval terms", "FAISS is the dense vector index. BM25 is the sparse lexical ranker. Reciprocal rank fusion (RRF) combines ranked lists using 1/(60 + rank). A reranker is a cross-encoder that rescores query-passage pairs."),
         ("Metrics", "Recall@k is the share of questions with a relevant document in the top k. MRR is the mean reciprocal rank of the first relevant result. Faithfulness measures whether answer claims are supported by context. Context precision measures how much retrieved context is relevant. Context recall measures how much required evidence was retrieved."),
         ("Commercial terms", "Propensity is the modelled probability that a synthetic prospect takes up an offer. Match score combines spend, industry, size and retrieval relevance. Eligibility guidance describes intended applicants and is not an approval."),
     ]},
]

for _p in POLICIES:
    _p.update({"doc_type": "policy" if _p["id"].startswith("policy") else "glossary", "industry": "all", "spend_category": "general", "company_size": "all", "offer_type": "general", "eligibility": "general"})
