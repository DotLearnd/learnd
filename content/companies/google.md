---
name: Google
group: big-tech
summary: Several algorithm-heavy rounds judged on problem solving and code quality, plus a Googleyness and Leadership round, with the final decision made by a hiring committee.
updated: 2026-12
roles: Software engineer (L3), Software engineer (L4), Senior software engineer, STEP intern, Site reliability engineer
---
## Overview

Google builds Search, YouTube, Android, Maps, Gmail, Google Cloud and its AI products, and has large engineering offices in Bengaluru and Hyderabad, with more teams in Gurugram and Pune. Indian teams own real parts of global products, including Pay (Google Pay in India), Cloud services, Android and ads infrastructure.

Engineering at Google leans on shared infrastructure, a single large codebase, careful code review and design documents. The interview reflects that: Google wants engineers who reason clearly about algorithms, write correct code without an IDE, and can communicate while they think. Candidates commonly report four things being scored:

- **General cognitive ability:** how you break down an unfamiliar problem.
- **Role-related knowledge:** data structures, algorithms and, for senior roles, system design.
- **Code quality:** correct, readable code with sensible names and edge cases handled.
- **Googleyness and leadership:** how you work with others, handle ambiguity and take initiative.

Google's own "How we hire" page describes the process in general terms and is worth reading before you apply.

## Hiring process

The path below is what candidates commonly report for software engineering roles in India. Google changes formats over time (for example virtual versus in-person rounds), so your recruiter's instructions always take priority.

```flow
title: Google SWE hiring pipeline (as commonly reported)
Application -> Online assessment: mostly campus and new-grad
note: Experienced candidates usually start with a recruiter call instead.
Online assessment -> Phone screen -> Onsite rounds: four or five interviews
note: Coding rounds plus a Googleyness and Leadership round; design for senior levels.
Onsite rounds -> Hiring committee: reviews written feedback
note: The committee did not interview you; it decides hire and level from the packet.
Hiring committee -> Team match -> Offer
note: Approved candidates talk to teams with openings before the offer is finalised.
```

1. **Recruiter call.** A short chat about your background, level and location preference.
2. **Online assessment (mostly campus and new-grad).** One or two coding problems in a timed window.
3. **Technical phone screen.** About 45 minutes in a shared document or editor, usually one medium-to-hard problem with follow-ups. There is typically no autocomplete and no way to run code.
4. **Onsite rounds (virtual or in person).** Commonly four or five 45-minute interviews: three or four coding rounds and one Googleyness and Leadership round. Senior candidates (L5 and above) get one or two system design rounds in place of some coding.
5. **Hiring committee.** Interviewers' written feedback goes to a group of senior Googlers who did not interview you. They decide whether to hire and at what level.
6. **Team match.** You speak with managers of teams that have openings. This can take a few days or several weeks.
7. **Offer.** Compensation is reviewed after team match, and then the offer is made.

## Timeline

Google is known for being slower than most companies. From application to offer, one to three months is commonly reported, and team matching alone can add weeks. Campus processes are usually faster and more scheduled. If a recruiter says "the packet is with the committee", expect one to three weeks for a decision.

### A sample preparation plan

A common way to use the last four weeks before interviews, assuming you already know one language well:

- **Week 1:** Graphs and trees in depth, solved in a plain editor without running code.
- **Week 2:** Dynamic programming, recursion and backtracking; practise explaining the brute force before optimising.
- **Week 3:** Harder mixed problems with follow-ups you invent yourself (bigger input, streaming input, many queries).
- **Week 4:** Two or three full mock onsites, plus Googleyness stories about ambiguity, conflict and helping others. Senior candidates add design mocks.

Shift the balance towards your weakest area; most candidates who struggle do so because they skipped one round type.

## What they ask

**Coding rounds.** Mostly LeetCode medium to hard, and the problem is often unfamiliar or disguised. Interviewers start simple and add follow-ups ("now the input does not fit in memory", "now there are many queries"). Topics candidates report most: graphs (BFS, DFS, shortest paths, union-find), trees, recursion and backtracking, dynamic programming, binary search, heaps, intervals and string processing. Interviewers expect you to state complexity and to test the code by hand.

**Googleyness and Leadership.** Behavioural questions about working in a team, handling disagreement, dealing with unclear requirements, helping others and learning from failure. It is not a "culture fit" chat; answers are scored with structured rubrics.

**System design (L5 and above).** Design problems such as a web crawler, a news feed, a rate limiter or a distributed cache. Expect depth on data partitioning, consistency, caching and how the system degrades under failure.

**Languages.** Candidates report using C++, Java, Python, Go or JavaScript. Use the language you know best; interviewers care about correctness and clarity, not language tricks.

## Commonly reported problems

These well-known problems reflect the patterns that come up in Google interviews. Expect variations rather than the exact problem.

- [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/)
- [Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/)
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/)
- [Word Ladder](https://leetcode.com/problems/word-ladder/)
- [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/)
- [Number of Islands](https://leetcode.com/problems/number-of-islands/)
- [Network Delay Time](https://leetcode.com/problems/network-delay-time/)
- [Accounts Merge](https://leetcode.com/problems/accounts-merge/)
- [Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/)
- [Edit Distance](https://leetcode.com/problems/edit-distance/)
- [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/)
- [Serialize and Deserialize Binary Tree](https://leetcode.com/problems/serialize-and-deserialize-binary-tree/)
- [Snapshot Array](https://leetcode.com/problems/snapshot-array/)
- [Time Based Key-Value Store](https://leetcode.com/problems/time-based-key-value-store/)

## Tips

- **Practise without an IDE.** Write solutions in a plain text editor or on paper, then run them afterwards. Syntax slips are forgiven; logic slips that you never noticed are not.
- **Clarify before you code.** Ask about input size, duplicates, empty input and expected output format. Google problems are often deliberately vague to see whether you ask.
- **Talk through options.** Mention the brute force and its complexity, then explain why your better approach works. Interviewers write down your reasoning for the hiring committee, so make it easy to record.
- **Expect follow-ups and plan for them.** Write code that is easy to extend: helper functions, clear names, no copy-paste. A clean first solution makes the follow-up faster.
- **Prepare for Googleyness with real stories.** Have stories about disagreement, ambiguity, helping a teammate and owning a failure. The Behavioural interviews subject helps you structure them.
- **Go wide on algorithms.** Google covers more topics than most companies. Work through every pattern in the Data structures and algorithms subject, especially graphs and dynamic programming.
- **Senior candidates: practise design end to end.** Use the System design subject and practise explaining trade-offs aloud in 35 to 40 minutes.
- **Be patient with team match.** Talk to several teams, ask about the work and on-call, and keep your recruiter informed if you have other offers.

## Further reading

- [Google Careers (official)](https://www.google.com/about/careers/applications/)
- [How we hire at Google (official)](https://www.google.com/about/careers/applications/how-we-hire/)
- [Tech Interview Handbook (free)](https://www.techinterviewhandbook.org/)
