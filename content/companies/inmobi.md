---
name: InMobi
group: product-india
summary: An adtech and data company with a commonly reported loop of coding test, DSA, design rounds focused on high-throughput low-latency systems, and a hiring manager round.
updated: 2026-12
roles: SDE-1, SDE-2, SDE-3, Data engineer, Data scientist, SDET
---
## Overview

InMobi is a Bengaluru-based technology company best known for mobile advertising: its platforms help app developers earn money from ads and help advertisers reach users. It also builds marketing and commerce products, and it is related to Glance, the smart lock-screen content platform that began inside the InMobi group.

Adtech is a demanding engineering domain. An ad request must be auctioned and answered in a few tens of milliseconds, billions of events flow through data pipelines every day, and machine learning models decide which ad to show. InMobi engineers work on low-latency services, large-scale data processing and ML systems.

Candidates commonly report InMobi looks for:

- Good DSA at medium level.
- Strong fundamentals: concurrency, networking basics and databases.
- For SDE-2 and above, design of high-throughput, low-latency systems.
- Data engineering skills for data roles (Spark, Kafka, warehouses).

## Hiring process

The steps below are commonly reported for engineering roles at InMobi.

```flow
title: InMobi hiring pipeline (as commonly reported)
Application -> Online assessment: coding test
Online assessment -> DSA round: one or two problems
DSA round -> Design round: LLD or HLD
Design round -> Hiring manager round -> HR round -> Offer
note: Data roles replace one round with data engineering or ML depth.
```

1. **Online assessment.** Commonly two or three coding problems.
2. **DSA round.** One or two medium problems, with follow-ups on optimisation.
3. **Design round.** Low-level design for SDE-1; high-level design for SDE-2 and above.
4. **Hiring manager round.** Your past work, ownership and how you approach performance problems.
5. **HR round.** Motivation and offer details.

### Freshers versus experienced candidates

Freshers usually join through campus drives at engineering colleges, where the online assessment is followed by two or three interviews within a day or two. Their rounds stay close to DSA, OOP and fundamentals, with a short project discussion. Experienced candidates are mostly hired for specific teams such as ad serving, data platforms or ML infrastructure. Their loops add high-level design focused on latency and throughput, and hiring managers commonly ask for concrete numbers: requests per second you have handled, latency improvements you made, or data volumes your pipelines processed. Data engineers and data scientists follow loops with more SQL, Spark and modelling questions and fewer pure DSA rounds.

## Timeline

Commonly reported timelines are two to five weeks from application to offer. Campus hiring completes faster, often within days of the test.

### A sample preparation plan

A common way to use the last four weeks before interviews, assuming you already know one language well:

- **Week 1:** Medium DSA with a focus on heaps, sliding windows and streaming problems.
- **Week 2:** LLD: a rate limiter, an LRU cache with expiry and a pub-sub system.
- **Week 3:** Low-latency system design (ad serving, event counting), or pipeline design for data roles.
- **Week 4:** Mock rounds and a performance-fix story with before and after numbers.

Shift the balance towards your weakest area; most candidates who struggle do so because they skipped one round type.

## What they ask

**DSA.** LeetCode medium. Topics reported: arrays and strings, hashing, heaps, sliding window, trees, graphs and dynamic programming. Some problems involve streams of events (top-k over time, counting in windows).

**Low-level design.** Examples candidates mention: a rate limiter, an LRU cache with expiry, a pub-sub system, a frequency-capping service for ads.

**High-level design (SDE-2+).** Design an ad-serving system that responds within a strict latency budget, a real-time bidding pipeline, a click and impression counting system, a frequency-capping service, or a reporting dashboard over billions of events. Expect questions on caching, in-memory data stores, stream processing, approximate counting and data partitioning.

**Fundamentals.** Multithreading, how HTTP requests flow, database indexing, and JVM performance basics for Java roles.

**Data roles.** Spark, Kafka, data modelling, batch versus streaming, and SQL.

**Languages.** Java and Scala are common inside InMobi, with Python for data and ML; candidates report free choice in DSA rounds.

## Commonly reported problems

These well-known problems reflect patterns candidates report from InMobi rounds.

- [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/)
- [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/)
- [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/)
- [LRU Cache](https://leetcode.com/problems/lru-cache/)
- [LFU Cache](https://leetcode.com/problems/lfu-cache/)
- [Time Based Key-Value Store](https://leetcode.com/problems/time-based-key-value-store/)
- [Kth Largest Element in a Stream](https://leetcode.com/problems/kth-largest-element-in-a-stream/)
- [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/)
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/)
- [Number of Islands](https://leetcode.com/problems/number-of-islands/)
- [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/)
- [Coin Change](https://leetcode.com/problems/coin-change/)

## Tips

- **Learn the basics of how ads are served.** Know what an ad request, an auction, an impression and a click are. It makes design questions much easier to reason about.
- **Talk in latency budgets.** In design rounds, say how many milliseconds each step may take and where you would cache. The System design subject covers caching and data partitioning.
- **Practise streaming problems.** Top-k, sliding windows and running medians appear in both DSA and design. The heap and sliding-window sections of the Data structures and algorithms subject are directly relevant.
- **Revise concurrency.** Thread safety, locks and concurrent collections come up for backend roles. Use the Operating systems subject.
- **Data candidates: prepare pipeline designs.** Be ready to design a pipeline from raw events to daily reports, and to discuss late data and deduplication.
- **Prepare a performance story.** A story where you found and fixed a slow query or service, with numbers, works well in the hiring manager round.

## Further reading

- [InMobi Careers (official)](https://www.inmobi.com/careers)
- [Tech Interview Handbook (free)](https://www.techinterviewhandbook.org/)
