---
name: Meesho
group: product-india
summary: A product-company loop of an online test, DSA, low-level design or machine coding, system design for SDE-2 and above, and a hiring manager round that values ownership and frugal, scalable engineering.
updated: 2026-12
roles: SDE-1, SDE-2, SDE-3, Data scientist, Data engineer, Android engineer
---
## Overview

Meesho is a Bengaluru-based e-commerce marketplace focused on affordable products for value-conscious shoppers, especially in smaller Indian cities and towns. It works with a very large base of small sellers and runs its own logistics network, Valmo, for low-cost delivery. Meesho listed on Indian stock exchanges in late 2025.

Because Meesho operates on thin margins at very large scale, its engineers care a lot about cost efficiency: serving huge traffic cheaply, using machine learning for recommendations and fraud detection, and keeping infrastructure lean. Candidates commonly report Meesho looks for:

- Good DSA at medium level, sometimes hard.
- Clean, practical design and working code.
- For SDE-2 and above, design of high-scale, cost-aware systems.
- Ownership, speed and a focus on the end user.

## Hiring process

The steps below are commonly reported for SDE roles at Meesho.

```flow
title: Meesho SDE hiring (as commonly reported)
Application -> Online assessment: coding test
Online assessment -> DSA round: one or two problems
DSA round -> LLD or machine coding: practical design
LLD or machine coding -> System design: SDE-2 and above
System design -> Hiring manager round -> Offer
note: SDE-1 loops commonly have two DSA rounds and a lighter design round.
```

1. **Online assessment.** Commonly two or three coding problems in about 90 minutes.
2. **DSA round.** One or two medium problems, sometimes hard.
3. **Low-level design or machine coding.** Design or build a component such as a shopping cart with offers, an order tracking system or a seller catalogue service.
4. **System design (SDE-2+).** High-level design of an e-commerce feature.
5. **Hiring manager round.** Past work, ownership, and how you make trade-offs.

### Freshers versus experienced candidates

Freshers mostly come through campus drives and internships that convert to full-time offers. Their loops lean on DSA, commonly two rounds, with a lighter low-level design discussion and a short hiring manager chat. Experienced candidates, usually for SDE-2 and SDE-3, face one DSA round, a low-level design or machine coding round, and a system design round where cost and scale are discussed openly: how many servers a design needs, what can be cached, and what can run as a cheaper batch job. Senior candidates are also commonly asked how they have mentored others and how they decide when a simple solution is good enough. Data scientists follow a different loop with ML fundamentals, statistics, SQL and a case study.

## Timeline

Commonly reported timelines are two to four weeks from application to offer. Campus hiring follows college schedules and usually completes within days of the test.

### A sample preparation plan

A common way to use the last four weeks before interviews, assuming you already know one language well:

- **Week 1:** Medium DSA on arrays, two pointers and heaps.
- **Week 2:** LLD: a cart with offers and an order and returns system.
- **Week 3:** Cost-aware system design (SDE-2 and above), or ML basics for data roles.
- **Week 4:** Mock rounds and stories where you cut cost or improved a metric.

Shift the balance towards your weakest area; most candidates who struggle do so because they skipped one round type.

## What they ask

**DSA.** LeetCode medium, sometimes hard. Topics reported: arrays, strings, hashing, heaps, intervals, trees, graphs, binary search and dynamic programming.

**LLD or machine coding.** Interviewers commonly look for clean entities, extensible business rules (discounts, delivery charges), correct handling of edge cases, and working code where a build is asked for.

**System design (SDE-2+).** Design a product feed with recommendations, a catalogue that supports many sellers uploading products, an order and returns system, cash-on-delivery reconciliation, or a search service for low-bandwidth users. Expect questions on caching, cost, data partitioning and handling sale-day spikes.

**Fundamentals.** Databases, caching and queues for backend roles; ML basics for data science roles.

**Hiring manager.** Ownership, prioritisation, and examples of choosing a simple, cheap solution over a complex one.

**Languages.** Java and Go are common inside Meesho; candidates report free choice in DSA rounds.

## Commonly reported problems

These well-known problems reflect patterns candidates report from Meesho's assessments and rounds.

- [Two Sum](https://leetcode.com/problems/two-sum/)
- [3Sum](https://leetcode.com/problems/3sum/)
- [Container With Most Water](https://leetcode.com/problems/container-with-most-water/)
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/)
- [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/)
- [Search Suggestions System](https://leetcode.com/problems/search-suggestions-system/)
- [Number of Islands](https://leetcode.com/problems/number-of-islands/)
- [Course Schedule](https://leetcode.com/problems/course-schedule/)
- [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/)
- [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/)
- [Partition Equal Subset Sum](https://leetcode.com/problems/partition-equal-subset-sum/)
- [LRU Cache](https://leetcode.com/problems/lru-cache/)

## Tips

- **Think about cost in design rounds.** Meesho interviewers commonly appreciate designs that are simple and cheap to run. Mention caching, batch processing and when not to add a new service.
- **Design for Bharat users.** Low-end phones, slow networks and regional languages shape Meesho's product. Mention payload size, image compression and offline tolerance where relevant.
- **Practise e-commerce LLD.** Carts, offers, orders and returns are natural problems. The Low-level design subject covers how to model them.
- **Know your ML basics for data roles.** Recommendations and fraud detection are central; be ready to explain evaluation metrics and trade-offs.
- **Keep DSA practice broad.** Medium problems across arrays, heaps, graphs and dynamic programming in the Data structures and algorithms subject cover most reports.
- **Bring measurable ownership stories.** Hiring managers want examples where you improved a metric, reduced cost or shipped quickly.

## Further reading

- [Meesho Careers (official)](https://www.meesho.io/jobs)
- [Tech Interview Handbook (free)](https://www.techinterviewhandbook.org/)
