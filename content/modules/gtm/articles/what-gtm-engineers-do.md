---
title: What GTM engineers do
summary: The go-to-market engineer role explained - the sales and marketing funnel, ideal customer profiles, the tool stack, the systems GTM engineers build and how the role differs from sales ops and growth marketing.
level: beginner
minutes: 12
---
A **GTM (go-to-market) engineer** builds the systems that help a company find, reach and win customers. Where a software engineer builds the product, a GTM engineer builds the machinery around selling it: data pipelines that find good-fit companies, enrichment that fills in missing details, scoring that decides who sales should talk to first, automation that routes leads in seconds, and AI-assisted outreach that is personal at scale. The role took off around 2024 as AI tools and data APIs made it possible for one engineer to replace a lot of manual research and spreadsheet work.

## The funnel in plain words

Everything a GTM engineer builds serves some part of the funnel:

```flow
title: A typical B2B funnel
Market -> Target accounts: ideal customer profile
Target accounts -> Leads: people at those companies
Leads -> Qualified: fit and interest checked
Qualified -> Meetings: outreach or inbound
Meetings -> Pipeline: real opportunities
Pipeline -> Customers: closed deals
```

- **Ideal customer profile (ICP)**: the kind of company that gets the most value from the product, described by things like industry, size, location, tools they use and signs of need.
- **Lead**: a person who might buy or influence buying.
- **Inbound**: people who come to you (sign-ups, demo requests). **Outbound**: people you reach out to first.
- **Qualified lead**: a lead that fits the ICP and shows interest. Teams often split marketing qualified (MQL) and sales qualified (SQL).
- **Pipeline**: open sales opportunities with an estimated value.
- **Conversion rate**: the share of items that move from one stage to the next.

## What a GTM engineer builds

1. **Account and lead lists**: pulling companies that match the ICP from data providers, the company's own product data and public sources.
2. **Enrichment**: adding missing details such as company size, industry, tech stack, funding or a contact's role, often by trying several providers in order.
3. **Signals**: detecting moments when a company is likely to buy, such as hiring for a relevant role, a new funding round, a spike in product usage, or visiting the pricing page.
4. **Scoring and routing**: ranking leads and sending each to the right sales rep instantly, with the context they need.
5. **Outreach automation**: personalised emails and messages, drafted with AI, sent through sequencing tools, with the right limits and consent rules.
6. **CRM hygiene**: deduplicating records, keeping fields accurate, syncing data between tools.
7. **Reporting**: dashboards showing what's working, from first touch to closed deal.

## The tool stack

GTM engineers glue together many tools, usually through APIs:

| Kind | Examples | What it's for |
| --- | --- | --- |
| CRM | Salesforce, HubSpot, Attio | The record of accounts, contacts and deals |
| Data and enrichment | Apollo, Clearbit, ZoomInfo, People Data Labs | Company and contact details |
| Workflow builders | Clay, n8n, Zapier, Make | Chaining enrichment, AI and actions |
| Sequencing | Outreach, Salesloft, Apollo, Instantly | Sending multi-step outreach |
| Warehouse and SQL | Snowflake, BigQuery, Postgres | Joining product, CRM and marketing data |
| Product analytics | Segment, Amplitude, PostHog | Signals from how people use the product |
| AI | LLM APIs | Research, personalisation, classification |

Tools change quickly; the skills underneath do not. Interviewers care more that you understand APIs, data modelling, SQL and automation than which tool you've used.

## How it differs from nearby roles

| Role | Focus |
| --- | --- |
| Sales operations (sales ops / revops) | Processes, CRM administration, territories, reporting. Often less code. |
| Growth marketer | Campaigns, messaging, channels, experiments. |
| Data engineer | General data pipelines and warehouse, not specifically sales. |
| GTM engineer | Writes code and automations that turn data into pipeline; sits between sales, marketing, data and engineering. |

## Skills companies look for

- **Python and SQL** for data work and glue scripts.
- **APIs**: authentication, pagination, rate limits, webhooks.
- **Data modelling**: how accounts, contacts, leads and deals relate, and how to deduplicate them.
- **Automation thinking**: making processes reliable, idempotent and observable.
- **LLM skills**: prompting for research and personalisation, structured output, evaluation of quality.
- **Business sense**: understanding why a sales rep cares about a field, and what makes a lead actually good.
- **Responsibility with data**: privacy, consent and email deliverability rules (covered in the outreach article).

## A typical project

**Goal**: sales reps spend hours researching each inbound demo request.

**Build**: when a demo form is submitted, a webhook triggers a workflow that enriches the company and person, checks product usage for that domain, asks an LLM to write a short research brief from that data, scores the lead, routes it to the right rep by territory and size, and posts the brief in the rep's channel, all within a couple of minutes.

**Result to measure**: time from form to first contact, meeting rate on inbound, and rep time saved.

## Interview questions

1. **What is an ICP and how would you build one from data?** The profile of companies that succeed with the product; find it by analysing current best customers (retention, expansion, deal size) for shared traits such as size, industry and tech stack.
2. **What's the difference between inbound and outbound?** Inbound leads come to you; outbound is reaching out first.
3. **How would you speed up response to demo requests?** Webhook-triggered enrichment, scoring and instant routing with a research brief, and measure time to first contact.
4. **What signals suggest a company might buy now?** Relevant hiring, funding, product usage spikes, pricing page visits, using a complementary or competing tool.
5. **How is a GTM engineer different from sales ops?** Sales ops focuses on process and CRM administration; GTM engineers build code and automation that generate and route pipeline.

## Further reading

- [HubSpot developer documentation](https://developers.hubspot.com/docs/api/overview), to see a CRM API.
- [Clay University](https://www.clay.com/university), for enrichment and workflow ideas.
- [n8n documentation](https://docs.n8n.io/), an open-source workflow builder.
