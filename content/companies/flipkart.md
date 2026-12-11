---
name: Flipkart
group: product-india
summary: Known for its machine coding round, Flipkart's loop pairs that with problem-solving and data structures rounds, system design for SDE-2 and above, and a hiring manager round.
updated: 2026-12
roles: SDE-1, SDE-2, SDE-3, UI engineer, Data engineer, SDE intern
---
## Overview

Flipkart is one of India's largest e-commerce companies, and it also runs Myntra, Cleartrip, Shopsy, Flipkart Minutes (quick commerce) and the super.money payments app. Walmart is its majority owner, but Flipkart hires independently. Most engineering is in Bengaluru.

Flipkart's systems handle huge traffic spikes during sale events such as The Big Billion Days, so engineers think a lot about scale, availability and graceful degradation. The engineering culture values ownership and practical problem solving, and its interview process is well known in India for one round in particular: **machine coding**, where you build a small working application in a fixed time.

Candidates commonly report Flipkart looks for:

- Clean, modular, working code written quickly.
- Strong problem solving on data structures and algorithms.
- For SDE-2 and above, design of high-scale systems.
- Ownership and clear communication with the hiring manager.

## Hiring process

The steps below are commonly reported for SDE roles. The order sometimes changes, and campus hiring may be shorter. Flipkart also runs Flipkart GRiD, an engineering challenge for students that can lead to interviews and internships.

```flow
title: Flipkart SDE hiring (as commonly reported)
Application -> Online assessment: coding test
Online assessment -> Machine coding: build a working app in about 90 minutes
Machine coding -> PSDS round: problem solving and data structures
PSDS round -> System design: SDE-2 and above
System design -> Hiring manager round -> Offer
note: SDE-1 candidates often have a second PSDS round instead of system design.
```

1. **Online assessment.** Commonly two or three coding problems in about 90 minutes.
2. **Machine coding round.** You receive a problem statement, such as a parking lot, a cab booking system, a splitwise-style expense sharer, an in-memory key-value store or a library management system, and build it in your own IDE in about 90 minutes. You then explain and demo it. Good structure, correct behaviour and extensibility matter more than a fancy UI (there usually is no UI).
3. **Problem solving and data structures (PSDS).** One or two rounds of DSA, usually two problems per round at LeetCode medium to hard.
4. **System design (SDE-2 and above).** Design a part of an e-commerce system.
5. **Hiring manager round.** Past work, ownership, conflict and career goals.

## Timeline

Commonly reported timelines are two to five weeks from application to offer. Rounds are sometimes scheduled on consecutive days, and some hiring drives complete the full loop in one day. Campus hiring follows the college's schedule.

### A sample preparation plan

A common way to use the last four weeks before interviews, assuming you already know one language well:

- **Week 1:** Machine coding: build a parking lot and a splitwise-style app in 90 minutes each.
- **Week 2:** Hard DSA: heaps, graphs and sliding window, two problems per session.
- **Week 3:** Two more machine coding builds and dynamic programming practice; SDE-2 and above add e-commerce design.
- **Week 4:** Mock loops in Flipkart's order: machine coding, PSDS, design and a hiring manager conversation.

Shift the balance towards your weakest area; most candidates who struggle do so because they skipped one round type.

## What they ask

**Machine coding.** Interviewers commonly evaluate:

- Correct, working code that runs on the sample inputs.
- Good separation of concerns: models, services and storage.
- Use of interfaces and design patterns where they fit naturally.
- Handling edge cases and invalid input.
- Extensibility: a new requirement should not need a rewrite.

**PSDS.** Medium to hard DSA. Topics reported: arrays and strings, hashing, heaps, trees, graphs, binary search, sliding window and dynamic programming. Interviewers expect optimal or near-optimal solutions with clear complexity.

**System design (SDE-2+).** Design a flash-sale system, an inventory service, a product search, a cart, an order management system or a notification service. Expect discussion of caching, consistency for inventory counts and handling sale-day spikes.

**Hiring manager.** Ownership, prioritisation, handling production issues and working across teams.

**Languages.** Java is most common inside Flipkart, but candidates use C++, Python, Go or JavaScript in DSA and machine coding rounds. For machine coding, use the language in which you can build structured code fastest.

## Commonly reported problems

These well-known problems reflect patterns candidates report from Flipkart's assessments and PSDS rounds.

- [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/)
- [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/)
- [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/)
- [Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/)
- [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/)
- [Word Ladder](https://leetcode.com/problems/word-ladder/)
- [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/)
- [Capacity To Ship Packages Within D Days](https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/)
- [Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/)
- [Edit Distance](https://leetcode.com/problems/edit-distance/)
- [Largest Rectangle in Histogram](https://leetcode.com/problems/largest-rectangle-in-histogram/)
- [LRU Cache](https://leetcode.com/problems/lru-cache/)
- [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/)

## Tips

- **Practise machine coding under a timer.** Build three or four classic problems (parking lot, splitwise, snake and ladder, a key-value store with transactions) in 90 minutes each. The Low-level design subject walks through how to structure them.
- **Get something working early.** Aim for a running core flow by the 60-minute mark, then improve structure and add features. A beautiful design that does not run is a common reason for rejection.
- **Keep storage behind an interface.** Use in-memory storage, but hide it behind a repository interface so the interviewer can see the design would extend to a database.
- **Prepare for hard DSA.** PSDS rounds can include hard problems. The Data structures and algorithms subject's heap, graph and dynamic programming sections are especially relevant.
- **Think about sale-day scale.** For design rounds, discuss hot products, inventory oversell, caching and queueing. The System design subject covers these patterns.
- **Demo confidently.** In machine coding, run your code with a few scenarios and explain how you would add the next feature.
- **Students: look at Flipkart GRiD.** It is one of the more common routes to internships and interviews for college students.

## Further reading

- [Flipkart Careers (official)](https://www.flipkartcareers.com/)
- [Tech Interview Handbook (free)](https://www.techinterviewhandbook.org/)
