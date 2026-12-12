---
title: Enrichment, scoring and routing pipelines
summary: How to build reliable GTM pipelines in Python - waterfall enrichment across data providers, fit and intent scoring, routing leads to the right rep, and making it all idempotent, observable and cheap.
level: intermediate
minutes: 15
---
The heart of GTM engineering is a pipeline: a new lead or account arrives, you fill in what's missing, decide how good it is, and get it to the right person quickly with the right context. Doing that once by hand is easy. Doing it thousands of times a day, cheaply and without breaking the CRM, is engineering. This article builds that pipeline step by step.

```flow
title: A lead pipeline
Form or list -> Normalise: raw lead
Normalise -> Enrich: clean keys
Enrich -> Score: company + person data
Score -> Route: fit and intent
Route -> Rep: assigned with brief
Route -> Nurture: low score
```

## Step 1: normalise

Before anything else, clean the keys: lower-case emails, normalise domains, trim whitespace, standardise country names. Then check whether the person and company already exist in the CRM, so you update rather than create duplicates. (The CRM data article covers keys and deduplication.)

## Step 2: waterfall enrichment

No single data provider has everything. **Waterfall enrichment** tries providers in order, cheapest or most accurate first, and stops as soon as a field is found:

```python
PROVIDERS = [provider_a, provider_b, provider_c]   # ordered by cost and quality

def enrich_company(domain: str, cache) -> dict:
    if (hit := cache.get(domain)) is not None:
        return hit                                   # never pay twice for the same domain
    result, sources = {}, {}
    for provider in PROVIDERS:
        missing = [f for f in ("industry", "employees", "country") if f not in result]
        if not missing:
            break
        try:
            data = call_with_retries(lambda: provider.lookup(domain, fields=missing))
        except ProviderError as err:
            log.warning("provider %s failed for %s: %s", provider.name, domain, err)
            continue
        for field in missing:
            if data.get(field) not in (None, ""):
                result[field] = data[field]
                sources[field] = provider.name
    result["_sources"] = sources
    cache.set(domain, result, ttl_days=30)
    return result
```

Key habits in that code:

- **Cache by key** so you never pay for the same lookup twice; data goes stale, so give the cache an expiry.
- **Record the source** of every field, so you can judge provider quality and explain values.
- **Ask only for missing fields.**
- **Keep going when one provider fails.**

### Using an LLM for research

An LLM can turn scattered facts into something useful, such as a short research brief, or classify a company's website text into your own industry categories. Treat it like any other provider:

- Give it the **facts you gathered** and ask it to use only those, rather than asking what it knows about the company from memory, which invites made-up details.
- Use **structured output** with fixed categories.
- **Check quality** on a sample against human judgement before trusting it at scale.
- Watch **cost per lead**, and use a small model for classification.

## Step 3: scoring

Scoring answers "who should we talk to first?". Most teams combine two kinds:

- **Fit**: how well the company and person match the ICP (industry, size, region, role, tech stack).
- **Intent**: signs they're interested now (pricing page visits, product sign-up, heavy usage, relevant hiring, replying to an email).

Start with a **transparent rules-based score** everyone can understand:

```python
def fit_score(c: dict, p: dict) -> int:
    score = 0
    if c.get("industry") in {"software", "fintech", "ecommerce"}: score += 25
    if 50 <= (c.get("employees") or 0) <= 2000:                    score += 25
    if c.get("country") in {"IN", "US", "GB", "SG"}:               score += 15
    if p.get("seniority") in {"manager", "director", "vp", "cxo"}: score += 20
    if "uses_competitor" in c.get("tags", []):                     score += 15
    return score                                                    # 0 to 100

def intent_score(events: list[dict]) -> int:
    weights = {"pricing_view": 20, "signup": 30, "demo_request": 50, "docs_view": 5}
    return min(100, sum(weights.get(e["type"], 0) for e in events))
```

Then **check it against outcomes**: take last quarter's leads and see whether high scores actually converted more often. Adjust weights based on that. Once you have enough history (often thousands of leads with outcomes), a simple model such as logistic regression can learn weights, but keep the reasons visible so reps trust it ("high score because: 300 employees, VP title, visited pricing twice").

## Step 4: routing

Routing sends each lead to the right owner, fast. Typical rules, in order:

1. **Existing owner**: if the account already has an owner or an open deal, route to them.
2. **Territory**: region, country or state.
3. **Segment**: company size bands go to different teams.
4. **Round robin** within the team, often weighted by capacity or skipping reps who are out.
5. **Low scores** go to nurture (marketing emails) instead of a rep.

Speed matters: responding to an inbound demo request in minutes rather than hours makes a meeting much more likely. Send the rep a **brief** with the context they need: who, company facts, what they did, why they scored high.

## Making it reliable

| Concern | Practice |
| --- | --- |
| Re-runs | Idempotent upserts keyed on email or domain |
| Provider outages | Retries, skip to next provider, alert on error rates |
| Cost | Cache, ask only for missing fields, daily spend caps |
| Bad data | Validate, quarantine, record sources |
| Silent failures | Alerts on volume drops ("zero leads routed in 2 hours") |
| Changes | Version the scoring rules; log which version scored each lead |
| Trust | Show reasons for scores; let reps flag bad leads |

## Measuring it

- **Speed to lead**: time from form to first contact.
- **Coverage**: share of leads with key fields filled.
- **Score quality**: conversion rate by score band. High bands should convert clearly better.
- **Routing accuracy**: share of leads reassigned by hand.
- **Cost per enriched lead** and per meeting booked.

## Interview questions

1. **What is waterfall enrichment and why use it?** Trying several data providers in order, stopping when fields are found, to maximise coverage at the lowest cost.
2. **How would you build a lead score from scratch?** Start with transparent fit and intent rules, check against past conversion by score band, adjust, and move to a simple model once there's enough data, keeping reasons visible.
3. **How do you stop enrichment costs from growing out of control?** Cache by key with expiry, request only missing fields, skip low-value leads, set daily caps and track cost per lead.
4. **Design routing for a team with three regions and two size segments.** Existing owner first, then territory, then segment, then weighted round robin, with low scores to nurture and a fallback queue.
5. **Leads stopped reaching reps yesterday and nobody noticed. What would you add?** Volume alerts, error-rate alerts per step, and a daily summary of leads in, routed and quarantined.

## Further reading

- [Clay University](https://www.clay.com/university) on enrichment waterfalls.
- [scikit-learn logistic regression guide](https://scikit-learn.org/stable/modules/linear_model.html#logistic-regression), for a first scoring model.
- [n8n documentation](https://docs.n8n.io/) for building workflows visually.
