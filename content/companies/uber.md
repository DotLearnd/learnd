---
name: Uber
group: big-tech
summary: A demanding loop of algorithm rounds, a practical depth or machine-coding round, system design for experienced engineers, and a collaboration and leadership interview.
updated: 2026-12
roles: Software engineer I (L3), Software engineer II (L4), Senior software engineer (L5a), Data engineer
---
## Overview

Uber runs ride-hailing, Uber Eats, freight and advertising across many countries, built on real-time systems for dispatch, pricing, maps and payments. In India, Uber has large engineering centres in Bengaluru and Hyderabad, and Indian teams own global platform pieces such as payments, maps data, marketplace systems and developer infrastructure.

Uber's engineering works at high scale with strict latency needs: matching riders and drivers, computing ETAs and processing payments in real time. Candidates commonly report Uber looks for:

- Strong algorithm skills, often at medium-to-hard level.
- Practical coding ability: building a small working system with clean structure.
- For experienced roles, design of real-time, high-throughput systems.
- Collaboration, ownership and clear communication.

## Hiring process

The steps below are commonly reported for software engineering roles in India. The exact mix depends on level and team.

```flow
title: Uber SWE hiring pipeline (as commonly reported)
Application -> Online assessment: timed coding test
Online assessment -> Phone screen: one or two coding problems
Phone screen -> Onsite rounds: four or five interviews
note: Coding, a depth or machine-coding round, design for L4 and above, and a collaboration round.
Onsite rounds -> Hiring decision -> Offer
```

1. **Online assessment.** Commonly on CodeSignal or HackerRank, with three or four problems of increasing difficulty in a fixed time.
2. **Phone screen.** About an hour with an engineer, usually one or two coding problems.
3. **Onsite rounds (usually virtual).** Commonly reported:
   - One or two algorithms and data structures rounds.
   - A depth-in-specialisation or machine-coding round, where you build a working component, such as a parking lot, a rate limiter or a food-ordering flow, often in 60 to 90 minutes.
   - System design for L4 and above.
   - A collaboration and leadership round with a hiring manager.
4. **Hiring decision.** Feedback is reviewed and the level decided.

### Freshers versus experienced candidates

Freshers join through campus hiring and internships, usually at L3 (Software Engineer I). Their loops focus on algorithm rounds and the machine coding or depth round, with a lighter behavioural discussion. Experienced candidates at L4 and above add system design, and at L5a the design rounds carry significant weight, with follow-ups on how the system handles regional outages, data growth and changing business rules. Senior candidates also discuss mentoring, technical leadership across teams, and stories where they drove a large project to completion.

## Timeline

Commonly reported timelines are three to six weeks from application to offer. The online assessment is often followed by a phone screen within one or two weeks, and the onsite rounds are frequently scheduled within a week of each other.

### A sample preparation plan

A common way to use the last four weeks before interviews, assuming you already know one language well:

- **Week 1:** Graph problems: BFS, Dijkstra, topological sort and union-find.
- **Week 2:** Heaps, intervals, tries and sliding window; one timed online-assessment set at the weekend.
- **Week 3:** Machine coding: build two small systems in 90 minutes each and extend them.
- **Week 4:** Mock onsites; L4 and above add dispatch and location-based design practice, plus incident stories for the leadership round.

Shift the balance towards your weakest area; most candidates who struggle do so because they skipped one round type.

## What they ask

**Online assessment.** Problems range from easy to hard. Common topics: arrays, strings, hashing, simulation, graphs, binary search and dynamic programming. Speed matters because there are several problems.

**Algorithm rounds.** LeetCode medium to hard. Topics candidates report: graphs (BFS, Dijkstra, topological sort, union-find), heaps, intervals, tries, sliding window and dynamic programming. Some problems are framed around maps and routes.

**Machine coding or depth round.** You write a working, modular program. Interviewers look for:

- Sensible classes and separation of concerns.
- Correct handling of the main flow and edge cases.
- Code that can be extended when the interviewer adds requirements.

**System design (L4+).** Design a ride-matching service, surge pricing, a trip-tracking system, a food delivery dispatch system, or a payments ledger. Expect discussion of geospatial indexing, queues, idempotency and consistency.

**Collaboration and leadership.** Conflict, ownership of an incident, mentoring, and working across teams.

**Languages.** Go and Java are widely used inside Uber; candidates report using Java, Go, Python, C++ or JavaScript in interviews.

## Commonly reported problems

These well-known problems reflect patterns candidates report from Uber's assessments and rounds.

- [Bus Routes](https://leetcode.com/problems/bus-routes/)
- [Cheapest Flights Within K Stops](https://leetcode.com/problems/cheapest-flights-within-k-stops/)
- [Network Delay Time](https://leetcode.com/problems/network-delay-time/)
- [Word Search II](https://leetcode.com/problems/word-search-ii/)
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/)
- [Meeting Rooms III](https://leetcode.com/problems/meeting-rooms-iii/)
- [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/)
- [Number of Islands](https://leetcode.com/problems/number-of-islands/)
- [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/)
- [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/)
- [Design Underground System](https://leetcode.com/problems/design-underground-system/)
- [Time Based Key-Value Store](https://leetcode.com/problems/time-based-key-value-store/)
- [Evaluate Division](https://leetcode.com/problems/evaluate-division/)

## Tips

- **Get fast at graph problems.** Shortest paths, BFS on grids and topological sorting come up often. The graph sections of the Data structures and algorithms subject are a good focus.
- **Practise timed machine coding.** Build a small system end to end in 90 minutes, then extend it. The Low-level design subject covers how to lay out classes so extensions are easy.
- **Use the online assessment wisely.** Read all problems first, bank the easy ones, then spend remaining time on the hardest. Partial scores usually count.
- **Design with real-time constraints in mind.** For L4 and above, practise location-based and dispatch systems using the System design subject, and talk about latency budgets and failure handling.
- **Bring incident stories.** Uber values ownership in production. A story about debugging and fixing an outage, and what you changed afterwards, works well in the leadership round.
- **Clarify scale and constraints.** Ask about the number of users, requests per second and acceptable delays before designing; interviewers expect it.

## Further reading

- [Uber Careers (official)](https://www.uber.com/us/en/careers/)
- [Uber Engineering Blog (official)](https://www.uber.com/blog/engineering/)
- [Tech Interview Handbook (free)](https://www.techinterviewhandbook.org/)
