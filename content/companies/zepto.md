---
name: Zepto
group: product-india
summary: A fast loop for a fast-growing quick-commerce company, commonly reported as DSA, low-level and system design built around inventory and delivery, and a hiring manager round about speed and ownership.
updated: 2026-12
roles: SDE-1, SDE-2, SDE-3, Backend engineer, Android engineer, Data scientist
---
## Overview

Zepto is a quick-commerce company that delivers groceries and everyday items in minutes from a network of small "dark stores" placed close to customers. It started in Mumbai in 2021, grew very quickly, and now has large engineering teams in Bengaluru and Mumbai. It has also launched services such as Zepto Cafe for prepared food.

Quick commerce is an engineering problem as much as a retail one: predicting demand for each store, keeping inventory accurate to the minute, assigning orders to pickers and riders, and promising delivery times that the company can actually meet. Zepto's engineering culture is commonly described as fast-paced and intense, with very high ownership expected from engineers.

Candidates commonly report Zepto looks for:

- Good DSA at medium level, sometimes hard.
- Practical low-level design and clean code.
- For SDE-2 and above, design of real-time inventory and logistics systems.
- Speed of execution, ownership and comfort with rapid change.

## Hiring process

Zepto's process changes as the company grows; this is a commonly reported shape for SDE roles.

```flow
title: Zepto SDE hiring (as commonly reported)
Application -> Screening: online test or recruiter call
Screening -> DSA round: one or two problems
DSA round -> LLD round: class design or machine coding
LLD round -> System design: SDE-2 and above
System design -> Hiring manager round -> Offer
note: Some teams add a second DSA round or a conversation with a senior leader.
```

1. **Screening.** An online coding test for some drives, or a recruiter call for experienced candidates.
2. **DSA round.** One or two medium problems with discussion of complexity.
3. **Low-level design or machine coding.** Design classes for a domain problem, or build a small working module.
4. **System design (SDE-2+).** High-level design of a quick-commerce feature.
5. **Hiring manager round.** Ownership, speed, past impact and motivation.

### Freshers versus experienced candidates

Freshers are hired mainly through campus drives and internships, with loops focused on DSA and a lighter low-level design discussion. Experienced candidates, who make up most of Zepto's engineering hiring, usually skip the online test and go straight to DSA, low-level design and system design rounds. Senior candidates are commonly asked to design real Zepto problems end to end, and hiring managers probe how you have handled fast growth: scaling systems quickly, hiring and onboarding engineers, and keeping quality while shipping fast. Data scientists face questions on demand forecasting and experimentation in place of some design rounds.

## Timeline

Zepto is commonly reported to move quickly: one to three weeks from first contact to offer is typical, and some candidates finish all rounds within a week.

### A sample preparation plan

A common way to use the last four weeks before interviews, assuming you already know one language well:

- **Week 1:** Medium DSA on heaps, intervals, binary search and graphs.
- **Week 2:** LLD with concurrency: a cart with stock reservation and a delivery-slot booking system.
- **Week 3:** Quick-commerce system design: dark-store inventory, rider assignment and preventing oversell.
- **Week 4:** Mock rounds and stories about shipping fast under pressure.

Shift the balance towards your weakest area; most candidates who struggle do so because they skipped one round type.

## What they ask

**DSA.** LeetCode medium, occasionally hard. Topics reported: arrays and strings, hashing, heaps, intervals, binary search, trees, graphs and greedy problems.

**Low-level design.** Examples candidates mention: a cart with stock reservation, a coupon and offers engine, a delivery slot booking system, a store inventory manager. Interviewers look for clear models, extensible rules and attention to concurrency.

**System design (SDE-2+).** Design dark-store inventory with real-time stock updates, order assignment to pickers and riders, ETA prediction service, search and catalogue per store, or a flash-sale system. Expect questions on avoiding overselling, event-driven updates, caching per location and handling peak-hour load.

**Backend fundamentals.** Databases (locking, transactions), Redis, Kafka and API design are commonly discussed.

**Hiring manager.** Examples of shipping fast, handling ambiguity, owning outcomes and working long hours during crunch periods; be honest about your preferences.

**Languages.** Candidates report free choice in DSA rounds; Java, Kotlin, Go and Python are common.

## Commonly reported problems

These well-known problems reflect patterns candidates report from Zepto interviews.

- [Two Sum](https://leetcode.com/problems/two-sum/)
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/)
- [Car Pooling](https://leetcode.com/problems/car-pooling/)
- [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/)
- [K Closest Points to Origin](https://leetcode.com/problems/k-closest-points-to-origin/)
- [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/)
- [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/)
- [Network Delay Time](https://leetcode.com/problems/network-delay-time/)
- [Design Underground System](https://leetcode.com/problems/design-underground-system/)
- [LRU Cache](https://leetcode.com/problems/lru-cache/)
- [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/)
- [Minimum Number of Arrows to Burst Balloons](https://leetcode.com/problems/minimum-number-of-arrows-to-burst-balloons/)

## Tips

- **Learn the quick-commerce model.** Understand dark stores, picking and packing, rider assignment and delivery promises. Many design questions come straight from this domain.
- **Prevent overselling in every design.** Discuss stock reservation, optimistic or pessimistic locking, and what happens if a payment fails after reserving stock. The System design and Databases and SQL subjects cover the building blocks.
- **Practise concurrent LLD.** Two customers buying the last item is the classic edge case. The Low-level design subject covers thread-safe designs.
- **Show speed and ownership.** Prepare stories where you shipped something quickly under pressure and handled the consequences.
- **Ask about team and expectations.** Zepto is known for an intense pace. Ask the hiring manager about on-call, working hours and how the team plans work, so you can decide if it fits you.
- **Keep DSA sharp but practical.** Medium problems from the Data structures and algorithms subject, especially heaps, intervals and graphs, cover most reports.

## Further reading

- [Zepto (official website; open roles are linked from the careers section)](https://www.zeptonow.com/)
- [Tech Interview Handbook (free)](https://www.techinterviewhandbook.org/)
