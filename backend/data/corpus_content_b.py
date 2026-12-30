"""Synthetic benefits, industry briefs, spend briefs and eligibility rules."""

BENEFITS = [
    {"id": "benefit-001", "title": "Fuel Purchase Protection", "spend_category": "fuel", "industry": "all",
     "summary": "Reimburses contaminated fuel repairs when the card is used at a qualifying fuel station, up to $5,000 per claim.",
     "sections": [
         ("What is covered", "Fuel purchase protection reimburses the cost of draining, flushing and repairing a vehicle after contaminated fuel is bought at a qualifying fuel station with the covered card, up to $5,000 per claim and $25,000 per year."),
         ("How to claim", "The claim must be filed within 30 days of the incident and include the fuel receipt, a repair invoice and a written statement from the repairer. Claims are reviewed within 10 business days."),
         ("Exclusions", "The benefit does not cover fuel bought at non-qualifying merchants, damage caused by driver error, or repairs made without prior authorisation except in an emergency."),
     ]},
    {"id": "benefit-002", "title": "Travel Disruption Cover", "spend_category": "travel", "industry": "all",
     "summary": "Covers reasonable costs when a covered business trip is delayed by more than six hours, up to $500 per trip.",
     "sections": [
         ("What is covered", "Travel disruption cover pays for meals, local transport and one night of accommodation when a covered business trip is delayed by more than six hours, up to $500 per trip."),
         ("How to claim", "Submit the booking confirmation, carrier delay notice and itemised receipts within 45 days. Reimbursement is paid to the business card account."),
         ("Exclusions", "The benefit does not cover missed events, lost revenue, travel booked for personal reasons or delays caused by an unapproved itinerary change."),
     ]},
    {"id": "benefit-003", "title": "Software Subscription Protection", "spend_category": "software", "industry": "all",
     "summary": "Reimburses duplicate or post-cancellation software renewals up to $2,000 per subscription when the vendor refuses to refund.",
     "sections": [
         ("What is covered", "Software subscription protection reimburses a renewal charge that is billed after a documented cancellation, or a duplicate charge from the same vendor, up to $2,000 per subscription and $10,000 per year."),
         ("How to claim", "Provide the cancellation confirmation, the card statement showing the charge and proof that the vendor refused to refund. Claims must be filed within 60 days of the charge."),
         ("Exclusions", "The benefit does not cover planned renewals, usage-based overages, voluntary upgrades or charges from vendors that are not paid directly with the card."),
     ]},
    {"id": "benefit-004", "title": "Inventory Purchase Protection", "spend_category": "inventory", "industry": "all",
     "summary": "Covers damaged or short-shipped inventory up to $10,000 per shipment for 90 days after delivery.",
     "sections": [
         ("What is covered", "Inventory purchase protection reimburses the value of inventory that arrives damaged or short-shipped when the supplier does not replace or refund it, up to $10,000 per shipment and $50,000 per year."),
         ("How to claim", "Report the shortage or damage within 14 days of delivery, keep the packing list and photos, and file the claim within 90 days of delivery."),
         ("Exclusions", "The benefit does not cover normal spoilage, inventory held longer than 90 days, goods bought from non-approved suppliers or losses caused by improper storage."),
     ]},
    {"id": "benefit-005", "title": "Advertising Spend Protection", "spend_category": "advertising", "industry": "all",
     "summary": "Provides a statement credit for unused daily advertising spend when a platform outage pauses a live campaign, up to $1,500 per campaign.",
     "sections": [
         ("What is covered", "Advertising spend protection provides a statement credit for the unused portion of a prepaid daily budget when a platform outage stops delivery for more than four hours, up to $1,500 per campaign and $7,500 per year."),
         ("How to claim", "Attach the campaign report, the platform outage notice and the invoice paid with the covered card. Claims must be filed within 30 days of the outage."),
         ("Exclusions", "The benefit does not cover poor campaign performance, voluntary pauses, policy rejections or spend that was not paid directly with the card."),
     ]},
    {"id": "benefit-006", "title": "Fraud Alert and Spend Controls", "spend_category": "general", "industry": "all",
     "summary": "Real-time alerts, instant card freeze and category-level spend limits for every commercial account.",
     "sections": [
         ("What is covered", "Fraud alert and spend controls send a real-time alert for unusual purchases, let an administrator freeze any card instantly and allow monthly category limits for each cardholder."),
         ("How it works", "Alerts are delivered in the dashboard and by email. A card freeze takes effect within seconds, and category limits update within 15 minutes."),
         ("Exclusions", "Spend controls are a risk-reduction tool and do not replace the business's own approval policy. The issuer does not guarantee detection of every fraudulent transaction."),
     ]},
    {"id": "benefit-007", "title": "Employee Card Limits", "spend_category": "general", "industry": "all",
     "summary": "Issue up to 50 employee cards at no extra fee, each with its own monthly limit and merchant category controls.",
     "sections": [
         ("What is covered", "Employee card limits allow up to 50 employee cards on one commercial account at no extra fee. Each card can have its own monthly limit, single-purchase limit and allowed merchant categories."),
         ("How it works", "Administrators set or change limits from the spend controls panel. Changes apply within 15 minutes and are recorded in the account audit log."),
         ("Exclusions", "Employee cards share the account's cashback caps. A limit change does not raise the account credit line and does not override blocked merchant categories."),
     ]},
    {"id": "benefit-008", "title": "Receipt Capture and Expense Sync", "spend_category": "software", "industry": "all",
     "summary": "Mobile receipt capture, automatic matching and accounting sync for 24 months of receipt history.",
     "sections": [
         ("What is covered", "Receipt capture and expense sync lets employees photograph receipts, matches them to card transactions automatically and exports coded expenses to accounting software by CSV or API."),
         ("How it works", "Receipt images and transaction data are retained for 24 months. Matches are suggested within one business day and can be corrected by an administrator."),
         ("Exclusions", "The tool does not file taxes, and unmatched transactions remain the responsibility of the business. Data export availability depends on the accounting provider."),
     ]},
    {"id": "benefit-009", "title": "Vendor Dispute Support", "spend_category": "inventory", "industry": "all",
     "summary": "A dedicated disputes team helps resolve supplier and merchant charge disputes, with an initial review within 10 business days.",
     "sections": [
         ("What is covered", "Vendor dispute support gives commercial cardholders a dedicated team to raise and track disputes for undelivered goods, duplicate charges and billing errors."),
         ("How it works", "Submit the dispute from the transaction detail page with supporting documents. The team provides an initial review within 10 business days and gives temporary credit when the evidence supports it."),
         ("Exclusions", "Disputes about product quality, negotiated discounts or orders cancelled outside the merchant's policy may be declined. Temporary credit can be reversed if the merchant provides valid delivery evidence."),
     ]},
    {"id": "benefit-010", "title": "Inventory Payment Flexibility", "spend_category": "inventory", "industry": "all",
     "summary": "Moves eligible inventory purchases to a 55-day payment window for a 1.5% fee per purchase.",
     "sections": [
         ("What is covered", "Inventory payment flexibility lets eligible businesses move inventory purchases from the standard statement due date to a 55-day payment window from the transaction date."),
         ("How it works", "The option must be selected in the dashboard within 5 days of the transaction. A 1.5% fee applies to each purchase that uses the extended window."),
         ("Exclusions", "The option is not available for advertising, travel, cash-like transactions or accounts with a past-due balance. The fee is shown before confirmation."),
     ]},
]

for _b in BENEFITS:
    _b.update({"doc_type": "benefit", "company_size": "all", "offer_type": "general", "eligibility": "general"})

INDUSTRIES = [
    {"id": "industry-001", "name": "logistics", "title": "Logistics Industry Brief", "spend_category": "fuel",
     "summary": "Small logistics firms are fuel-intensive and price-sensitive; fleet travel and packaging inventory are the next largest spend pools.",
     "sections": [
         ("Spend profile", "Logistics companies typically split spend across fuel (about 45%), travel (about 18%), inventory and packaging (about 25%) and software (about 8%). Fuel price swings make cashback caps and monthly limits the first thing buyers compare."),
         ("Priorities", "Small logistics firms care about no annual fee, fast fuel cashback and flexible employee cards for drivers. Mid-size firms add travel and working capital needs as their account teams grow."),
         ("Recommended offers", "Offer-001 (Logistics Fuel Cashback Card) is the lead offer for small logistics firms. Offer-002 (Logistics Fleet Travel Card) fits mid-size firms, and offer-003 (Logistics Working Capital Inventory Card) serves relationship clients with inventory needs."),
         ("Campaign angle", "Lead with fuel savings in dollars per month, then show how employee cards with monthly limits simplify driver spend control. Avoid claims that savings are guaranteed."),
     ]},
    {"id": "industry-002", "name": "retail", "title": "Retail Industry Brief", "spend_category": "inventory",
     "summary": "Small retailers balance seasonal inventory with digital advertising; mid-size chains add supplier events and travel.",
     "sections": [
         ("Spend profile", "Retail spend is concentrated in inventory (about 55%) and advertising (about 22%), with travel and events at about 12% for mid-size chains. Inventory peaks ahead of seasonal sales."),
         ("Priorities", "Retailers want cashback on restocking, simple quarterly caps and a card that does not charge a fee in slower months. Digital advertising is the fastest-growing spend line."),
         ("Recommended offers", "Offer-004 (Retail Inventory Growth Card) leads for small retailers with stock. Offer-005 (Retail Digital Advertising Card) fits ad-heavy brands, and offer-006 (Retail Travel & Events Card) serves mid-size relationship clients."),
         ("Campaign angle", "Use seasonal timing: inventory offers before peak buying seasons and advertising offers when acquisition costs rise. Show the cap clearly in every creative."),
     ]},
    {"id": "industry-003", "name": "saas", "title": "SaaS Industry Brief", "spend_category": "software",
     "summary": "SaaS firms are software-heavy, with paid search and travel as the next largest categories; micro teams value broad eligibility.",
     "sections": [
         ("Spend profile", "SaaS companies spend about 40% on software and cloud, 25% on advertising, 20% on travel and 15% on other costs. Cloud commitments are recurring and predictable."),
         ("Priorities", "Micro SaaS teams want no annual fee and easy onboarding. Mid-size SaaS firms need separate caps for software and travel so both sales and engineering can use the card."),
         ("Recommended offers", "Offer-007 (SaaS Cloud Software Card) leads for micro teams. Offer-008 (SaaS Scale Travel Card) fits mid-size firms, and offer-009 (SaaS Paid Search Card) serves small growth-stage companies."),
         ("Campaign angle", "Show monthly software cashback in dollars and explain that hardware and domains do not earn the software rate. Use free-trial language only when a synthetic promotion says so."),
     ]},
    {"id": "industry-004", "name": "manufacturing", "title": "Manufacturing Industry Brief", "spend_category": "inventory",
     "summary": "Mid-size manufacturers concentrate spend in raw materials and fuel, with trade-show travel important for small firms.",
     "sections": [
         ("Spend profile", "Manufacturing spend runs about 50% on raw materials and inventory and 22% on fuel and freight, with travel and advertising at about 10% each for smaller firms."),
         ("Priorities", "Manufacturers prioritise high cashback caps and reliable supplier acceptance. Relationship clients value fuel and inventory rewards on one account. Small firms focus on trade-show season."),
         ("Recommended offers", "Offer-010 (Manufacturing Raw Materials Card) leads for mid-size manufacturers. Offer-011 (Manufacturing Freight Fuel Card) fits firms with a delivery fleet, and offer-012 (Manufacturing Trade Show Travel Card) fits small exhibitors."),
         ("Campaign angle", "Quantify cashback on the buyer's monthly raw-material spend and name the cap. For fuel, use gallons or litres per month as the qualifying question."),
     ]},
    {"id": "industry-005", "name": "healthcare", "title": "Healthcare Industry Brief", "spend_category": "inventory",
     "summary": "Licensed healthcare practices spend on clinical supplies and software; outreach advertising must follow privacy rules.",
     "sections": [
         ("Spend profile", "Healthcare practices spend about 45% on clinical supplies and pharmaceuticals, 20% on software and 15% on advertising, with the rest on travel and operations."),
         ("Priorities", "Practice managers want no annual fee, acceptance at approved clinical suppliers and simple expense coding. Privacy compliance is a precondition for any patient outreach campaign."),
         ("Recommended offers", "Offer-013 (Healthcare Clinical Supplies Card) leads for mid-size practices. Offer-014 (Healthcare Practice Software Card) fits small clinics, and offer-015 (Healthcare Patient Outreach Advertising Card) supports compliant outreach."),
         ("Campaign angle", "Use compliance-first messaging. Never imply clinical outcomes, and state that advertising cashback applies only to qualifying outreach spend up to the monthly cap."),
     ]},
    {"id": "industry-006", "name": "hospitality", "title": "Hospitality Industry Brief", "spend_category": "travel",
     "summary": "Small hospitality firms split spend across supplier inventory and delivery fuel; mid-size operators add guest travel services.",
     "sections": [
         ("Spend profile", "Hospitality spend is about 40% supplier inventory, 20% fuel for delivery and shuttles, and 25% travel and guest services for mid-size operators."),
         ("Priorities", "Small operators want no fee and cashback on food suppliers and fuel. Mid-size hotels and travel groups need higher caps on guest transport, tours and event bookings."),
         ("Recommended offers", "Offer-016 (Hospitality Fuel & Fleet Card) leads for small operators with fleets. Offer-017 (Hospitality Guest Experience Travel Card) fits mid-size groups, and offer-018 (Hospitality Supplier Inventory Card) fits small food-led businesses."),
         ("Campaign angle", "Use peak-season planning and show how guest services and supplier inventory can sit on separate cards with their own limits."),
     ]},
]

for _i in INDUSTRIES:
    _i.update({"doc_type": "industry", "industry": _i["name"], "company_size": "all", "offer_type": "general", "eligibility": "general"})

SPEND_CATEGORIES = [
    {"id": "spend-001", "title": "Fuel Spend Brief", "spend_category": "fuel",
     "summary": "Fuel is the most common first card use case for logistics, manufacturing and hospitality fleets.",
     "sections": [
         ("Market context", "Fuel purchases are frequent, easy to card and highly visible to finance teams. A 1% difference in cashback on $25,000 of monthly fuel spend equals $250 per month."),
         ("Qualifying purchases", "Qualifying fuel spend includes fuel stations and fleet fuel suppliers. Tolls, parking, repairs and non-fuel convenience items generally earn the base rate."),
         ("Offer design guidance", "Offer design uses a monthly fuel cap, a no-fee entry card and a higher-tier card that bundles fuel with travel or inventory. Caps are set so typical small fleets stay under the limit."),
         ("Risk controls", "Fuel fraud controls include per-card monthly limits, merchant category controls, receipt capture and alerts for unusually large fill-ups."),
     ]},
    {"id": "spend-002", "title": "Travel Spend Brief", "spend_category": "travel",
     "summary": "Travel spend spans airlines, hotels, rail and events; mid-size firms want separate caps and employee cards.",
     "sections": [
         ("Market context", "Business travel rebounds around trade shows, sales cycles and peak hospitality seasons. Firms often use one card for both employee travel and supplier events."),
         ("Qualifying purchases", "Qualifying travel includes airlines, hotels, rail and approved travel management companies. Events cashback can include venue, catering and registration when paid directly to the supplier."),
         ("Offer design guidance", "Travel cards pair a mid-tier annual fee with 3% to 4% cashback and a monthly or combined cap. Relationship eligibility is used for events-heavy retail and logistics offers."),
         ("Risk controls", "Travel controls include per-employee limits, out-of-policy alerts and optional card freezes. Travel disruption cover is a benefit, not a cashback term."),
     ]},
    {"id": "spend-003", "title": "Software Spend Brief", "spend_category": "software",
     "summary": "Software and cloud are recurring, high-margin spend pools for SaaS and healthcare; rates are high but capped.",
     "sections": [
         ("Market context", "Software costs are recurring and predictable, which makes them attractive for cashback cards. Micro SaaS teams often spend $2,000 to $10,000 per month on cloud and subscriptions."),
         ("Qualifying purchases", "Qualifying software includes cloud hosting, developer tools, business applications and practice management systems paid directly to the vendor. Hardware, domains and telecom services usually earn the base rate."),
         ("Offer design guidance", "Software offers carry the highest earn rates in the synthetic range (4% to 5%) with lower caps ($12,000 to $30,000 per month) and broad or standard eligibility."),
         ("Risk controls", "Controls include duplicate-charge alerts, subscription protection and category limits. The subscription protection benefit covers post-cancellation renewals, not planned renewals."),
     ]},
    {"id": "spend-004", "title": "Inventory Spend Brief", "spend_category": "inventory",
     "summary": "Inventory is the largest spend pool for retail, manufacturing and hospitality suppliers, with quarterly or monthly caps.",
     "sections": [
         ("Market context", "Inventory spend is lumpy and seasonal. Retailers restock ahead of peak seasons, manufacturers buy raw materials on contract schedules and hospitality firms buy food and supplies weekly."),
         ("Qualifying purchases", "Qualifying inventory includes approved wholesalers, raw-material suppliers, packaging suppliers and clinical or food suppliers. Cash-like purchases, alcohol and tobacco are excluded from some offers."),
         ("Offer design guidance", "Inventory offers range from 2.5% to 3% cashback with caps from $40,000 per month to $250,000 per month. Offer-004 uses a quarterly cap of $60,000 to match seasonal buying."),
         ("Risk controls", "Controls include supplier category limits, inventory purchase protection and vendor dispute support for damaged or short-shipped goods."),
     ]},
    {"id": "spend-005", "title": "Advertising Spend Brief", "spend_category": "advertising",
     "summary": "Digital advertising is a fast-growing card spend pool for retail and SaaS, with platform-direct payments required for the bonus rate.",
     "sections": [
         ("Market context", "Retail and SaaS companies buy search, social and marketplace ads every month. Ad budgets scale quickly, so a 3% to 3.5% cashback rate matters more than a welcome bonus."),
         ("Qualifying purchases", "Qualifying advertising includes search, social and affiliate platforms paid directly to the platform. Agency fees, sponsorships and printed materials generally earn the base rate."),
         ("Offer design guidance", "Advertising offers pair a no-fee card with 3% to 3.5% cashback and monthly caps from $15,000 to $40,000. Enterprise technology cards combine software and advertising under one cap."),
         ("Risk controls", "Controls include per-campaign limits and advertising spend protection for platform outages. Patient outreach in healthcare must follow marketing review policy."),
     ]},
]

for _s in SPEND_CATEGORIES:
    _s.update({"doc_type": "spend_category", "industry": "all", "company_size": "all", "offer_type": "general", "eligibility": "general"})

ELIGIBILITY_RULES = [
    {"id": "elig-001", "title": "SME Trading History Rule", "spend_category": "general", "company_size": "small", "industry": "all", "eligibility": "standard",
     "summary": "Small businesses need at least 12 months of trading history for standard offers; mid-size firms need 24 months.",
     "sections": [
         ("Rule", "Standard commercial offers require at least 12 months of trading history for small businesses and at least 24 months for mid-size businesses, counted from the registration date."),
         ("Evidence", "Analysts should accept a certificate of incorporation, a recent bank statement or a filed annual return as proof of trading history."),
         ("Exceptions", "Broad-eligibility offers such as the SaaS Cloud Software Card reduce the requirement to 6 months. Relationship offers can use 12 months of issuer relationship instead of longer trading history."),
     ]},
    {"id": "elig-002", "title": "Micro-Enterprise Documentation Rule", "spend_category": "software", "company_size": "micro", "industry": "all", "eligibility": "broad",
     "summary": "Micro-enterprises need a proprietor identity document, 3 months of bank statements and a registered business number.",
     "sections": [
         ("Rule", "Micro-enterprises applying for a broad-eligibility offer must provide a proprietor identity document, 3 months of business bank statements and a registered business number."),
         ("Evidence", "The legal name on the application must match the bank statements. Sole traders can use a trading certificate instead of a separate business registration."),
         ("Exceptions", "There are no spend-history exceptions for micro-enterprises. The documentation rule applies even when the applicant is an existing deposit customer."),
     ]},
    {"id": "elig-003", "title": "Logistics Fuel Eligibility Rule", "spend_category": "fuel", "company_size": "small", "industry": "logistics", "eligibility": "standard",
     "summary": "Small logistics fuel offers require 12 months of trading and at least $5,000 in monthly fuel spend.",
     "sections": [
         ("Rule", "Logistics fuel offers for small firms require at least 12 months of trading history, a registered business entity and at least $5,000 in monthly fuel spend."),
         ("Evidence", "Use the last 3 months of fuel supplier statements or card statements. Annualise seasonal businesses from the most recent 12 months."),
         ("Review triggers", "A fuel spend drop below $5,000 for 2 consecutive months sends the account to review. Review does not automatically close the account."),
     ]},
    {"id": "elig-004", "title": "Healthcare Inventory Eligibility Rule", "spend_category": "inventory", "company_size": "mid", "industry": "healthcare", "eligibility": "standard",
     "summary": "Healthcare inventory offers require a current licence, 24 months of trading and $10,000 in monthly supply spend.",
     "sections": [
         ("Rule", "Healthcare clinical supply offers require a current practice licence, at least 24 months of trading history and at least $10,000 in monthly clinical supply spend."),
         ("Evidence", "Analysts verify the licence against the public register and ask for the last 3 months of supplier invoices or statements."),
         ("Review triggers", "An expired licence or a missed licence renewal is an automatic review trigger until a valid certificate is supplied."),
     ]},
    {"id": "elig-005", "title": "SaaS Software Eligibility Rule", "spend_category": "software", "company_size": "micro", "industry": "saas", "eligibility": "broad",
     "summary": "SaaS software offers require a registered software business, 6 months of trading and at least $1,500 in monthly software spend.",
     "sections": [
         ("Rule", "SaaS software offers require a registered software business, at least 6 months of trading history and at least $1,500 in monthly software spend."),
         ("Evidence", "Cloud provider invoices, app store business accounts or a bank statement showing software vendor debits are accepted."),
         ("Review triggers", "Software spend below $1,500 per month for 3 consecutive months moves the account to a standard review, not automatic closure."),
     ]},
    {"id": "elig-006", "title": "Enterprise Relationship Pricing Rule", "spend_category": "travel", "company_size": "enterprise", "industry": "all", "eligibility": "relationship",
     "summary": "Enterprise relationship pricing requires 36 months of trading, $2 million in annual revenue and an annual review.",
     "sections": [
         ("Rule", "Enterprise relationship pricing requires at least 36 months of trading history, at least $2 million in annual revenue and an existing issuer relationship. Pricing is reviewed every 12 months."),
         ("Evidence", "Use audited or filed financial statements, a relationship summary and the current procurement contact list."),
         ("Exceptions", "No revenue exception exists for new relationships. Relationship pricing can be withdrawn at the annual review with 60 days written notice."),
     ]},
    {"id": "elig-007", "title": "Hospitality Travel Eligibility Rule", "spend_category": "travel", "company_size": "mid", "industry": "hospitality", "eligibility": "standard",
     "summary": "Mid-size hospitality travel offers require 24 months of trading and at least $12,000 in monthly travel and guest-service spend.",
     "sections": [
         ("Rule", "Hospitality travel offers for mid-size operators require at least 24 months of trading history and at least $12,000 in monthly travel and guest-service spend."),
         ("Evidence", "Booking platform statements, hotel or tour supplier invoices and the last 3 months of card statements are accepted."),
         ("Review triggers", "Seasonal operators can average the last 12 months of spend. A single low season does not trigger review."),
     ]},
    {"id": "elig-008", "title": "Retail Inventory Eligibility Rule", "spend_category": "inventory", "company_size": "small", "industry": "retail", "eligibility": "standard",
     "summary": "Small retail inventory offers require 12 months of trading and at least $7,500 in monthly inventory spend.",
     "sections": [
         ("Rule", "Small retail inventory offers require at least 12 months of trading history and at least $7,500 in monthly inventory spend."),
         ("Evidence", "Wholesaler statements, supplier invoices or the last 3 months of card statements at inventory merchants are accepted."),
         ("Review triggers", "A quarterly average below $7,500 for 2 consecutive quarters sends the account to review."),
     ]},
    {"id": "elig-009", "title": "Manufacturing Fuel Eligibility Rule", "spend_category": "fuel", "company_size": "mid", "industry": "manufacturing", "eligibility": "relationship",
     "summary": "Manufacturing fuel offers require 24 months of trading or an existing relationship and $15,000 in monthly fuel spend.",
     "sections": [
         ("Rule", "Manufacturing fuel offers require at least 24 months of trading history or an existing issuer relationship, plus at least $15,000 in monthly fuel spend."),
         ("Evidence", "Fleet fuel statements, diesel supplier invoices and vehicle registration lists are accepted as evidence."),
         ("Review triggers", "A change in fleet size of more than 30% requires a spend re-check within 30 days."),
     ]},
    {"id": "elig-010", "title": "Prohibited Industries and Review Triggers", "spend_category": "general", "company_size": "all", "industry": "all", "eligibility": "general",
     "summary": "Gambling, cryptocurrency trading and cash-intensive businesses are excluded; adverse media and licence expiry trigger review.",
     "sections": [
         ("Prohibited industries", "The synthetic programme does not accept gambling operators, cryptocurrency trading platforms, unlicensed lenders or cash-intensive businesses with more than 40% cash withdrawals."),
         ("Review triggers", "Adverse media findings, licence expiry, a sudden spend increase above 200% of the 3-month average, or a change of beneficial owner trigger manual review."),
         ("Outcome", "Review can result in approval, a lower limit or decline. Analysts must record the reason and evidence in the review log. No offer is guaranteed until the review is complete."),
     ]},
]

for _e in ELIGIBILITY_RULES:
    _e.update({"doc_type": "eligibility_rule", "offer_type": "general"})
