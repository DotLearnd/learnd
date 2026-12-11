---
name: CRED
group: product-india
summary: A small, high-bar team with interviews built around strong problem solving, practical low-level and system design, and a culture conversation about craft, ownership and product taste.
updated: 2026-12
roles: Backend engineer, Senior backend engineer, Android engineer, iOS engineer, Frontend engineer, Data engineer
---
## Overview

CRED is a Bengaluru-based fintech app aimed at creditworthy users. It started with credit card bill payments and rewards and now offers UPI payments, CRED Pay for merchants, personal loans through partner lenders, CRED Garage for vehicle owners, and a shopping store. Engineering is concentrated in Bengaluru.

CRED keeps its engineering team relatively small for its scale and is known for a strong emphasis on craft: polished app experiences, clean code and thoughtful design. Engineers are expected to understand the product and contribute opinions, not just implement tickets. Candidates commonly describe the bar as high and the interviews as conversational but deep.

Candidates commonly report CRED looks for:

- Strong problem solving and clean code.
- Practical design: both class-level and system-level.
- Product sense: caring about the user experience and the business.
- High ownership and the ability to work with little supervision.

## Hiring process

CRED's process varies by team and level; this is a commonly reported shape for engineering roles.

```flow
title: CRED engineering hiring (as commonly reported)
Application -> Recruiter call: background and fit
Recruiter call -> Problem solving round: DSA
Problem solving round -> LLD or machine coding: practical design
LLD or machine coding -> System design: experienced roles
System design -> Culture and leadership round -> Offer
note: Mobile and frontend roles replace some rounds with platform-specific depth.
```

1. **Recruiter call.** Background, interest in CRED and logistics. Some campus or junior hiring starts with an online assessment instead.
2. **Problem solving round.** One or two DSA problems at medium to hard level.
3. **Low-level design or machine coding.** Design or build a working component.
4. **System design (experienced roles).** High-level design with deep follow-ups on trade-offs.
5. **Culture and leadership round.** A conversation with a senior leader about ownership, craft and why CRED.

### Freshers versus experienced candidates

CRED hires relatively few freshers, mainly through internships and selective campus hiring, and their loops focus on strong DSA and a low-level design or machine coding round. Most of CRED's hiring is for experienced engineers, for whom design rounds carry more weight. Senior candidates commonly describe system design rounds that go deep on one component, such as how a rewards ledger stays consistent, and a culture round with a senior leader that explores how they think about craft and product. Mobile and frontend engineers face platform-specific depth on performance, animation and architecture.

## Timeline

Commonly reported timelines are two to five weeks from first contact to offer. CRED is often selective about scheduling, and some candidates report longer gaps between rounds.

### A sample preparation plan

A common way to use the last four weeks before interviews, assuming you already know one language well:

- **Week 1:** Medium-to-hard DSA on sliding window, heaps and dynamic programming.
- **Week 2:** LLD: a rewards points system and a coupon engine with tests.
- **Week 3:** System design with ledgers and idempotency (experienced roles), or platform depth for mobile and frontend.
- **Week 4:** Use the app critically, write down product opinions, and rehearse ownership stories.

Shift the balance towards your weakest area; most candidates who struggle do so because they skipped one round type.

## What they ask

**Problem solving.** LeetCode medium to hard. Topics reported: arrays and strings, hashing, two pointers, heaps, trees, graphs and dynamic programming. Interviewers care about reasoning and edge cases as much as the final answer.

**Low-level design or machine coding.** Examples candidates mention: a rewards points system, a bill-payment reminder service, a coupon engine, a rate limiter, a simple splitwise. Interviewers look for clean abstractions, extensibility and testability.

**System design (experienced).** Design a rewards ledger, a credit card bill-fetch and payment pipeline, a notification and reminder system, a feature-flag service or a high-traffic shopping drop. Expect questions on consistency for money and points, idempotency, caching and observability.

**Platform depth (mobile and frontend).** Android: Kotlin, coroutines, Jetpack Compose, performance and animations. iOS: Swift, SwiftUI, concurrency. Frontend: JavaScript internals, React performance and accessibility.

**Culture.** Expect questions on what good craftsmanship means to you, a product you admire and why, and a time you took ownership beyond your role.

**Languages.** Kotlin and Java are common on CRED's backend; candidates report free choice in problem-solving rounds.

## Commonly reported problems

These well-known problems reflect the level and patterns candidates report from CRED's problem-solving rounds.

- [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/)
- [Minimum Window Substring](https://leetcode.com/problems/minimum-window-substring/)
- [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/)
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/)
- [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/)
- [LRU Cache](https://leetcode.com/problems/lru-cache/)
- [Insert Delete GetRandom O(1)](https://leetcode.com/problems/insert-delete-getrandom-o1/)
- [Word Break](https://leetcode.com/problems/word-break/)
- [Course Schedule](https://leetcode.com/problems/course-schedule/)
- [Number of Islands](https://leetcode.com/problems/number-of-islands/)
- [Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/)
- [Maximum Profit in Job Scheduling](https://leetcode.com/problems/maximum-profit-in-job-scheduling/)

## Tips

- **Use the app with a critical eye.** Note what feels polished and what you would change. CRED interviewers commonly ask for product opinions, and specific observations stand out.
- **Write code you would be proud to ship.** Meaningful names, small functions and tests matter in every round. The Low-level design subject covers how to keep designs clean and extensible.
- **Treat points like money.** In design rounds about rewards or payments, discuss ledgers, idempotency and reconciliation. The System design subject covers these patterns.
- **Show ownership with evidence.** Prepare stories where you improved something nobody asked you to, with a measurable result. The Behavioural interviews subject helps you shape them.
- **Go deep on your platform.** Mobile and frontend candidates should expect detailed questions on performance and architecture; use the Mobile development or Frontend engineering subjects as they become available.
- **Expect a high DSA bar.** Practise hard sliding-window and dynamic programming problems from the Data structures and algorithms subject.

## Further reading

- [CRED Careers (official)](https://careers.cred.club/)
- [Tech Interview Handbook (free)](https://www.techinterviewhandbook.org/)
