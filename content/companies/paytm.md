---
name: Paytm
group: product-india
summary: A comparatively straightforward loop of an online test, two or three technical rounds on DSA and backend fundamentals, and a hiring manager or HR round, with Java and Spring Boot depth valued for backend roles.
updated: 2026-12
roles: Software engineer, Senior software engineer, Backend developer (Java), Android developer, SDET, Data engineer
---
## Overview

Paytm, run by One97 Communications, is one of India's best-known digital payments companies. It offers UPI payments, merchant payment devices such as soundboxes and card machines, payment gateway services, financial products distributed with partner institutions, and ticketing. Engineering is mainly in Noida, with teams in Bengaluru and other cities.

Paytm's systems serve a very large merchant network across India, so engineers work on high-volume transaction processing, merchant onboarding, device management and reconciliation. The engineering stack is heavily Java and Spring Boot on the backend. Candidates commonly report that Paytm's interviews are more practical than puzzle-heavy, focusing on whether you can build and run backend services.

Candidates commonly report Paytm looks for:

- DSA at easy-to-medium level with working code.
- Strong backend fundamentals, especially Java, Spring Boot, databases and caching.
- For experienced roles, design of reliable transaction systems.
- Ownership and the ability to handle production issues.

## Hiring process

The steps below are commonly reported for software engineering roles at Paytm.

```flow
title: Paytm hiring pipeline (as commonly reported)
Application -> Online test: coding and MCQs
Online test -> Technical round 1: DSA
Technical round 1 -> Technical round 2: backend and projects
Technical round 2 -> Managerial or design round -> HR round -> Offer
note: Experienced candidates usually start with a recruiter call instead of the online test.
```

1. **Online test (campus and some off-campus).** Commonly two or three coding problems, sometimes with MCQs on CS fundamentals.
2. **Technical round 1.** DSA problems with discussion of complexity.
3. **Technical round 2.** Backend technologies, your projects, SQL and sometimes low-level design.
4. **Managerial or design round.** For experienced roles, system design and ownership questions with a senior engineer or manager.
5. **HR round.** Expectations, notice period and offer details.

### Freshers versus experienced candidates

Freshers commonly join through campus drives where an online test, one or two technical rounds and HR happen within a day or two. Their questions focus on DSA basics, OOP, SQL and the final-year project. Experienced candidates, especially Java backend developers, are commonly assessed on real backend work: Spring Boot internals, microservices, database performance and handling production incidents. For senior roles, a design round on payment or merchant systems is common, and hiring managers ask about leading small teams, reviewing code and planning releases. Android developers face Kotlin, app architecture and performance questions in place of some backend topics.

## Timeline

Commonly reported timelines are two to four weeks from application to offer. Some teams complete technical rounds in one day.

### A sample preparation plan

A common way to use the last four weeks before interviews, assuming you already know one language well:

- **Week 1:** Easy-to-medium DSA on arrays, strings, linked lists and trees.
- **Week 2:** Java internals and multithreading; trace a request through a Spring Boot service.
- **Week 3:** SQL by hand and payment basics (UPI, gateways, idempotency); experienced candidates add wallet and settlement design.
- **Week 4:** Mock rounds and a production-incident story with detection, fix and prevention.

Shift the balance towards your weakest area; most candidates who struggle do so because they skipped one round type.

## What they ask

**DSA.** LeetCode easy to medium. Topics reported: arrays and strings, hashing, linked lists, stacks, trees, sorting, binary search and basic dynamic programming.

**Java and Spring Boot.** Commonly reported questions:

- How HashMap works internally and what changed in Java 8.
- Multithreading: synchronized, volatile, thread pools.
- Spring Boot: dependency injection, bean scopes, REST controllers, exception handling, transactions.
- Microservices: service-to-service calls, retries and circuit breakers.

**Databases and caching.** SQL queries with joins and aggregations, indexes, transactions, and when to use Redis.

**Design (experienced roles).** Design a wallet, a payment transaction service, a merchant settlement system, a QR-code payment flow or a notification service. Expect questions on idempotency, consistency and failure handling.

**Behavioural.** Handling production incidents, working with tight deadlines and collaborating across teams.

**Languages.** Java is strongly preferred for backend roles; Kotlin for Android. DSA rounds commonly accept other languages.

## Commonly reported problems

These well-known problems reflect the level and patterns candidates report from Paytm rounds.

- [Two Sum](https://leetcode.com/problems/two-sum/)
- [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/)
- [Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/)
- [Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/)
- [Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/)
- [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/)
- [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/)
- [Move Zeroes](https://leetcode.com/problems/move-zeroes/)
- [Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/)
- [Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/)
- [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/)
- [LRU Cache](https://leetcode.com/problems/lru-cache/)

## Tips

- **Go deep on Java and Spring Boot.** For backend roles this is commonly the deciding area. Be ready to explain a request's path through a Spring Boot service, from controller to database. The Backend engineering subject covers APIs, transactions and caching.
- **Practise SQL by hand.** Write joins, group-by queries and "second highest salary"-style queries without a computer. The Databases and SQL subject has practice material.
- **Prepare a production story.** Interviewers often ask how you handled an outage or a bug in production. Describe detection, fix and prevention.
- **Know payment basics.** Understand what UPI is, what a payment gateway does and why idempotency matters for payments.
- **Cover easy-to-medium DSA thoroughly.** Paytm rounds rarely need very hard problems; accuracy and clean code on medium problems from the Data structures and algorithms subject matter more.
- **Clarify the team.** Paytm has many business units (payments, merchant devices, ticketing). Ask which one you are interviewing for and read up on it.

## Further reading

- [Paytm Careers (official)](https://paytm.com/careers/)
- [Tech Interview Handbook (free)](https://www.techinterviewhandbook.org/)
