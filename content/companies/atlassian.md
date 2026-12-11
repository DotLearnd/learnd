---
name: Atlassian
group: big-tech
summary: A practical loop with a coding round, a "code design" round where you build extensible working code, system design for senior roles, and a values interview that carries real weight.
updated: 2026-12
roles: Software engineer (P30), Software engineer (P40), Senior software engineer (P50), Principal engineer, Graduate engineer
---
## Overview

Atlassian builds Jira, Confluence, Trello, Bitbucket, Loom and Jira Service Management, along with the Rovo AI features across them. Its Bengaluru office is one of its main engineering centres, and many Indian engineers also work remotely under Atlassian's "Team Anywhere" policy, so where you live in India matters less than at most companies.

Atlassian's culture is built around five company values: Open company, no bullshit; Build with heart and balance; Don't #@!% the customer; Play, as a team; and Be the change you seek. These are not posters on a wall. Candidates consistently report a dedicated values interview, and a poor values round can sink an otherwise strong loop.

Engineering levels are written as P30 (early career), P40 (mid-level), P50 (senior) and above. Candidates commonly report Atlassian looks for:

- Working, well-structured code more than clever tricks.
- The ability to design code that is easy to extend when requirements change.
- For senior roles, sound system design for multi-tenant cloud products.
- Behaviour that matches the values: openness, teamwork and customer focus.

## Hiring process

The steps below are commonly reported for software engineering roles in India. Senior levels add more design and leadership rounds.

```flow
title: Atlassian SWE hiring (as commonly reported)
Application -> Online assessment: timed coding test
Online assessment -> Data structures round -> Code design round
note: The code design round asks you to build working, extensible code for a small real-world problem.
Code design round -> System design round: P40 and above
System design round -> Values interview -> Manager interview -> Offer
note: The values and manager interviews focus on behaviour, collaboration and career goals.
```

1. **Online assessment.** Commonly two or three coding problems on a platform such as HackerRank or CodeSignal.
2. **Data structures round.** One or two algorithm problems at LeetCode medium level.
3. **Code design round.** You build a small working program in about an hour, and the interviewer adds requirements as you go. Candidates often mention problems like a rate limiter, a snake game, a file-size aggregator or a voting system.
4. **System design round (mid and senior).** Design a feature or service, with discussion of APIs, storage, scaling and multi-tenancy.
5. **Values interview.** Behavioural questions mapped to the five values.
6. **Manager interview.** Leadership, collaboration and career goals; for senior roles, influence across teams.
7. **Offer.**

## Timeline

Commonly reported timelines are three to six weeks from application to offer. Rounds are often spread over one or two weeks after the online assessment. Graduate hiring follows campus schedules.

### A sample preparation plan

A common way to use the last four weeks before interviews, assuming you already know one language well:

- **Week 1:** Medium DSA on hash maps, heaps and intervals, with runnable code and tests.
- **Week 2:** Code design practice: build a rate limiter and a small game in 60 minutes each, then add one new requirement.
- **Week 3:** Two more code design builds; P40 and above add multi-tenant system design practice.
- **Week 4:** Two stories for each of the five values, rehearsed aloud, plus a mock values interview.

Shift the balance towards your weakest area; most candidates who struggle do so because they skipped one round type.

## What they ask

**Data structures.** Medium problems on hash maps, heaps, sorting, intervals, graphs and trees. Interviewers expect runnable code and test cases.

**Code design.** This is the round candidates find most distinctive. You are judged on:

- Clear classes and interfaces that separate responsibilities.
- Handling new requirements without rewriting everything.
- Working code, often actually executed, with tests.

**System design.** Design a collaborative editing feature, a notification system, a tagging service or a rate limiter for a multi-tenant API. Expect questions on data isolation between customers, consistency and reliability.

**Values.** Questions like "Tell me about a time you gave difficult feedback", "a time you put the customer first even when it was inconvenient", or "a time you changed a process that wasn't working".

**Languages.** Java and Kotlin are common inside Atlassian, but candidates report freely using Python, JavaScript/TypeScript, Go or C++ in interviews.

## Commonly reported problems

These well-known problems reflect the coding and code-design patterns candidates report.

- [Time Based Key-Value Store](https://leetcode.com/problems/time-based-key-value-store/)
- [LRU Cache](https://leetcode.com/problems/lru-cache/)
- [LFU Cache](https://leetcode.com/problems/lfu-cache/)
- [Insert Delete GetRandom O(1)](https://leetcode.com/problems/insert-delete-getrandom-o1/)
- [Top K Frequent Words](https://leetcode.com/problems/top-k-frequent-words/)
- [Rank Teams by Votes](https://leetcode.com/problems/rank-teams-by-votes/)
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/)
- [Meeting Rooms III](https://leetcode.com/problems/meeting-rooms-iii/)
- [Design Underground System](https://leetcode.com/problems/design-underground-system/)
- [Design Browser History](https://leetcode.com/problems/design-browser-history/)
- [Snakes and Ladders](https://leetcode.com/problems/snakes-and-ladders/)
- [Course Schedule](https://leetcode.com/problems/course-schedule/)

## Tips

- **Practise building, not just solving.** For the code design round, set a 60-minute timer and build a rate limiter or a small game with classes, tests and one extension. The Low-level design subject covers how to structure such code.
- **Keep code extensible from the start.** Use interfaces or strategy-style classes where rules might change. When the interviewer adds a requirement, a small change should be enough.
- **Read the five values and prepare stories for each.** Have two stories per value with clear actions and outcomes. The Behavioural interviews subject explains the STAR method.
- **Be candid.** "Open company, no bullshit" means interviewers value honest answers about mistakes and disagreements more than polished success stories.
- **For P40 and above, practise multi-tenant design.** Use the System design subject, and add discussion of per-customer limits, data isolation and noisy neighbours.
- **Run your code.** Where the editor allows execution, test early and often. Working code is a strong signal in Atlassian rounds.
- **Ask about the team and remote setup.** Atlassian is open about distributed work; asking how the team collaborates is a natural, valued question.

## Further reading

- [Atlassian Careers (official)](https://www.atlassian.com/company/careers)
- [Atlassian company values (official)](https://www.atlassian.com/company/values)
- [Tech Interview Handbook (free)](https://www.techinterviewhandbook.org/)
