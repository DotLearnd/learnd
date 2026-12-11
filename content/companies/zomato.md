---
name: Zomato
group: product-india
summary: Hiring for Zomato and its sister businesses under Eternal is commonly reported as DSA plus practical design rounds and a strong culture-fit conversation about ownership and speed.
updated: 2026-12
roles: SDE-1, SDE-2, SDE-3, Backend engineer, Android engineer, Data scientist
---
## Overview

Zomato is a food delivery and restaurant discovery platform. In 2025 its listed parent company renamed itself Eternal Ltd, which now groups Zomato, Blinkit (quick commerce), District (going-out and events) and Hyperpure (supplies for restaurants). Engineering hiring is often for a specific business within the group. Most engineering is in Gurugram, with some teams in Bengaluru.

Zomato is known for a lean, fast-moving engineering culture with high ownership: small teams own whole product areas and are expected to ship quickly, measure results and fix problems in production themselves. Candidates commonly report Zomato looks for:

- Practical problem solving rather than puzzle-style algorithms.
- Good DSA at medium level.
- Strong backend or mobile fundamentals depending on the role.
- For experienced roles, design of real-time consumer systems.
- High ownership, curiosity and a bias for action.

## Hiring process

Zomato's process varies more by team than at larger companies. This is a commonly reported shape for SDE roles.

```flow
title: Zomato and Eternal SDE hiring (as commonly reported)
Application -> Screening: online test or recruiter call
Screening -> DSA round: medium problems
DSA round -> Design round: LLD, HLD or machine coding
Design round -> Culture and HM round: ownership and motivation
Culture and HM round -> Offer
note: Senior roles may have more than one design round and a conversation with a leader of the business.
```

1. **Screening.** An online coding test for campus and some off-campus drives, or a recruiter call for experienced hires.
2. **DSA round.** One or two medium problems, often with practical framing.
3. **Design round.** Low-level design or machine coding for SDE-1 and SDE-2; high-level design for SDE-2 and above. Some teams use a take-home or a live build.
4. **Culture and hiring manager round.** Why Zomato, how you take ownership, and how you handle speed and ambiguity.
5. **Offer.**

### Freshers versus experienced candidates

Freshers mostly come through campus hiring and internships, with loops focused on DSA, a practical design round and a culture conversation. Experienced candidates usually skip the online test and face DSA, low-level or high-level design, and a longer hiring manager or leadership conversation. Senior candidates are commonly asked to design real problems from Zomato, Blinkit or District end to end and to explain decisions from their past systems in detail. Android engineers face Kotlin, app architecture and performance questions, and data scientists face statistics, experimentation and modelling.

## Timeline

Commonly reported timelines are two to four weeks from application to offer. Some candidates report the whole loop in a single week when a team is hiring urgently.

### A sample preparation plan

A common way to use the last four weeks before interviews, assuming you already know one language well:

- **Week 1:** Medium DSA on arrays, hashing, intervals and graphs.
- **Week 2:** LLD: a cart with coupons, a rating system and a table-booking system.
- **Week 3:** System design for search, live tracking and ticket rushes (SDE-2 and above); use the apps and note improvements.
- **Week 4:** Mock culture conversations: why Zomato, things you built on your own, and moving fast.

Shift the balance towards your weakest area; most candidates who struggle do so because they skipped one round type.

## What they ask

**DSA.** LeetCode medium. Topics reported: arrays, strings, hashing, heaps, intervals, trees, graphs and greedy problems. Problems are sometimes framed around restaurants, orders or delivery time windows.

**Low-level design or machine coding.** Examples candidates mention: a restaurant rating system, a food-ordering cart with coupons, a table-booking system, an event-ticketing system. Interviewers look for clean entities, extensible pricing or discount rules, and working code.

**High-level design (SDE-2+).** Design restaurant search with filters, live order tracking, a 10-minute delivery inventory system for Blinkit, an event-booking service that handles ticket rushes, or a review and rating system. Expect discussion of caching, search indexes, queues and consistency.

**Backend and mobile fundamentals.** Backend roles: databases, caching, queues and APIs. Android roles: activity and fragment lifecycle, Kotlin coroutines, app performance.

**Culture.** Expect direct questions about why you want to join, what you have built on your own, and examples of moving fast. Interviewers commonly probe for genuine product interest.

**Languages.** Go, Java, Python and PHP are used across the group; candidates report free choice in DSA rounds.

## Commonly reported problems

These well-known problems reflect patterns candidates report from Zomato and Eternal interviews.

- [Two Sum](https://leetcode.com/problems/two-sum/)
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/)
- [Insert Interval](https://leetcode.com/problems/insert-interval/)
- [Top K Frequent Words](https://leetcode.com/problems/top-k-frequent-words/)
- [Group Anagrams](https://leetcode.com/problems/group-anagrams/)
- [Search Suggestions System](https://leetcode.com/problems/search-suggestions-system/)
- [Number of Islands](https://leetcode.com/problems/number-of-islands/)
- [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/)
- [Minimum Number of Arrows to Burst Balloons](https://leetcode.com/problems/minimum-number-of-arrows-to-burst-balloons/)
- [Seat Reservation Manager](https://leetcode.com/problems/seat-reservation-manager/)
- [LRU Cache](https://leetcode.com/problems/lru-cache/)
- [Product of Array Except Self](https://leetcode.com/problems/product-of-array-except-self/)

## Tips

- **Use the product before the interview.** Order food, try Blinkit or District, and note what you would improve. Zomato interviewers commonly ask for product opinions.
- **Model real-world rules cleanly.** Coupons, ratings and booking limits change often. In design rounds, keep rules in separate classes so they can change without touching the core. The Low-level design subject covers strategy-style designs.
- **Practise ticket-rush and inventory designs.** These are natural problems for District and Blinkit. Use the System design subject and discuss locking, queues and overselling.
- **Show side projects.** Things you built on your own are a strong signal of ownership and curiosity in the culture round.
- **Be direct.** Zomato interviews are commonly described as conversational and blunt; give clear, honest answers rather than rehearsed ones.
- **Clarify which business you are interviewing for.** Ask your recruiter whether the role is in Zomato, Blinkit, District or Hyperpure, and prepare for that domain.

## Further reading

- [Zomato Careers (official)](https://www.zomato.com/careers)
- [Tech Interview Handbook (free)](https://www.techinterviewhandbook.org/)
