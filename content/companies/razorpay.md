---
name: Razorpay
group: product-india
summary: A fintech loop known for machine coding and design rounds where correctness, idempotency and clean structure matter, plus DSA, system design and a culture round.
updated: 2026-12
roles: SDE-1, SDE-2, Senior SDE, Frontend engineer, Data engineer, SDET
---
## Overview

Razorpay is one of India's largest payment companies. It offers payment gateway and UPI services for businesses, RazorpayX business banking, payroll, and lending products, and it has expanded to Malaysia and Singapore. Most engineering is in Bengaluru.

Payments systems must never lose or double-charge money, so Razorpay engineers think constantly about correctness, idempotency, reconciliation and availability. The culture is described as open and builder-focused, with engineers expected to understand the business impact of what they build. Candidates commonly report Razorpay looks for:

- Practical coding ability: working, modular code for real-world problems.
- Good DSA at medium level.
- For SDE-2 and above, design of reliable, consistent systems.
- Ownership, transparency and care for customers (merchants).

## Hiring process

The steps below are commonly reported for SDE roles at Razorpay. Teams vary, and some replace machine coding with a take-home assignment.

```flow
title: Razorpay SDE hiring (as commonly reported)
Application -> Online assessment: coding test
Online assessment -> Machine coding: build a working module
Machine coding -> DSA round: problem solving
DSA round -> System design: SDE-2 and above
System design -> Hiring manager and culture round -> Offer
note: Some teams merge DSA into the machine coding round or use a take-home assignment.
```

1. **Online assessment.** Commonly two or three coding problems.
2. **Machine coding.** Build a small working module, such as a wallet service, a payment splitter, a simple rate limiter or a subscription billing engine, in about 90 minutes, then walk through it.
3. **DSA round.** One or two medium problems.
4. **System design (SDE-2+).** A payments-flavoured design problem.
5. **Hiring manager and culture round.** Past work, ownership, and values.

### Freshers versus experienced candidates

Freshers mostly come through campus drives and internships. Their loops commonly have an online assessment, a DSA round and a machine coding or low-level design round, with a culture conversation at the end. Experienced candidates usually skip the online assessment and face machine coding, a DSA round and a system design round focused on payment reliability. Senior candidates are commonly asked about incidents they have handled, how they designed for failure, and how they communicated with merchants or support teams when something went wrong. Frontend and mobile engineers face platform-specific rounds on JavaScript or Android in place of some backend questions.

## Timeline

Commonly reported timelines are two to five weeks from application to offer. Some hiring drives run the full loop over a weekend.

### A sample preparation plan

A common way to use the last four weeks before interviews, assuming you already know one language well:

- **Week 1:** Machine coding: a wallet with transfers, storing money as integers.
- **Week 2:** Medium DSA plus database transactions and isolation levels.
- **Week 3:** Payments design: idempotency keys, webhooks with retries and a simple ledger.
- **Week 4:** Mock rounds and honest stories about mistakes and what you changed afterwards.

Shift the balance towards your weakest area; most candidates who struggle do so because they skipped one round type.

## What they ask

**Machine coding.** Interviewers commonly judge:

- Correct handling of money: no floating-point currency, clear rounding rules.
- Idempotency: the same request processed twice should not charge twice.
- Clean structure with services, models and storage separated.
- Error handling and validation.
- Tests or a clear demo of the main flows.

**DSA.** LeetCode medium. Topics reported: arrays and strings, hashing, stacks, heaps, intervals, trees and graphs.

**System design (SDE-2+).** Design a payment gateway, a UPI collect flow, a webhook delivery system with retries, a ledger, a settlement and reconciliation service, or a rate limiter for merchant APIs. Expect deep questions on idempotency keys, exactly-once versus at-least-once delivery, retries, distributed transactions and audit logs.

**Backend fundamentals.** Databases (transactions, isolation levels, locking), caching, message queues and API design are commonly discussed.

**Culture.** Questions about transparency, ownership of mistakes, and how you work with product and support teams.

**Languages.** Go, PHP and Java are used inside Razorpay; candidates report free choice in interviews.

## Commonly reported problems

These well-known problems reflect patterns candidates report from Razorpay's assessments and DSA rounds.

- [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/)
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/)
- [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/)
- [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/)
- [LRU Cache](https://leetcode.com/problems/lru-cache/)
- [Min Stack](https://leetcode.com/problems/min-stack/)
- [Asteroid Collision](https://leetcode.com/problems/asteroid-collision/)
- [Task Scheduler](https://leetcode.com/problems/task-scheduler/)
- [Accounts Merge](https://leetcode.com/problems/accounts-merge/)
- [Course Schedule](https://leetcode.com/problems/course-schedule/)
- [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/)
- [Time Based Key-Value Store](https://leetcode.com/problems/time-based-key-value-store/)

## Tips

- **Never use floating point for money.** Store amounts in the smallest unit (paise) as integers. Interviewers notice this immediately in machine coding.
- **Design for retries.** Mention idempotency keys, unique constraints and safe retries in both machine coding and system design. The System design subject covers these patterns.
- **Know database transactions well.** Isolation levels, row locking and what happens when two requests update the same balance are commonly discussed. Use the Databases and SQL subject.
- **Practise payments-style machine coding.** Build a wallet with transfers, a split-bill service and a webhook retrier in 90 minutes each. The Low-level design subject helps with structure.
- **Learn how UPI and card payments flow at a high level.** You do not need to be a payments expert, but knowing the parties involved (merchant, gateway, bank, NPCI) helps in design rounds.
- **Be transparent in the culture round.** Talk honestly about mistakes and what you changed afterwards; openness is commonly reported as valued.

## Further reading

- [Razorpay Careers (official)](https://razorpay.com/jobs/)
- [Razorpay Engineering Blog (official)](https://engineering.razorpay.com/)
- [Tech Interview Handbook (free)](https://www.techinterviewhandbook.org/)
