---
name: Amazon
group: big-tech
summary: A coding-heavy loop where every round also tests Amazon's Leadership Principles, with a bar raiser who can stop an offer on their own.
updated: 2026-12
roles: SDE-1, SDE-2, SDE intern, Data engineer, Support engineer
---
## Overview

Amazon runs retail, AWS, Prime Video, Alexa, advertising and a large logistics network, and India is one of its biggest engineering locations, with teams in Bengaluru, Hyderabad, Chennai and Delhi NCR. Engineers in India work on the same global systems as everyone else: payments, catalogue, search, fulfilment, AWS services and internal tooling.

The engineering culture is built around small "two-pizza" teams that own a service end to end, from design to on-call. Teams write narrative documents instead of slide decks, and decisions are argued with data. That shapes the interview: Amazon wants engineers who can write correct, readable code under time pressure, explain trade-offs, and show through real stories that they behave the way the 16 Leadership Principles describe.

What candidates commonly report Amazon looks for:

- Solid data structures and algorithms, with clean code and honest complexity analysis.
- Ownership and bias for action: you took a problem from start to finish, even outside your job description.
- Customer obsession: you can explain who used what you built and why it mattered to them.
- For SDE-2 and above, design judgement: services, data stores, failure handling and scale.

## Hiring process

Candidates commonly describe the following path for SDE-1 (campus or off-campus) and SDE-2 (experienced) roles in India. The details change between teams and years, so treat this as a typical shape, not a guarantee.

```flow
title: Amazon SDE hiring pipeline (as commonly reported)
Application -> Online assessment -> Phone screen -> Interview loop -> Debrief -> Offer
note: Campus SDE-1 candidates often skip the phone screen and go straight from the online assessment to the loop.
Interview loop -> Bar raiser: one round is led by a trained interviewer from outside the team
Bar raiser -> Debrief: every interviewer gives a written hire or no-hire
```

1. **Online assessment (OA).** Usually two coding problems in a timed window on a platform such as HackerRank, followed by a work-style survey that asks how you would act in workplace situations. Some versions add a short work-simulation section. The survey is mapped to the Leadership Principles, so answer it consistently and honestly.
2. **Phone or video screen (mainly experienced hires).** One or two coding problems with a few behavioural questions.
3. **The loop.** Typically three to four rounds of about an hour each, often on the same day or across a few days. SDE-1 loops are mostly coding with behavioural questions in every round. SDE-2 loops usually add one system design round, and sometimes a low-level design round.
4. **Bar raiser.** One loop interviewer is a bar raiser: an experienced Amazonian from a different team, trained to judge whether you raise the average of the people already in that role. The bar raiser often focuses on behavioural depth, and their view carries a lot of weight in the debrief.
5. **Debrief and offer.** Interviewers submit written feedback, then meet to decide. A recruiter shares the result and, for a hire, the team and offer details.

## Timeline

For campus hiring the OA to offer gap is commonly reported as two to six weeks, depending on how many candidates are in the pipeline. Off-campus and experienced hiring varies more: two to eight weeks from application to offer is common, and some candidates wait longer between the OA and the loop. If you have heard nothing for two weeks after a round, a polite email to your recruiter is normal.

### A sample preparation plan

A common way to use the last four weeks before interviews, assuming you already know one language well:

- **Week 1:** Arrays, strings, hashing and sliding window from the Data structures and algorithms subject; one timed OA-style set of two problems at the weekend.
- **Week 2:** Trees, graphs, heaps and intervals; write your first five Leadership Principle stories.
- **Week 3:** Dynamic programming and binary search on the answer; finish ten stories and practise telling them aloud in three minutes each.
- **Week 4:** Mock loops: three back-to-back one-hour sessions mixing a medium problem with two behavioural questions. SDE-2 candidates add two design mocks.

Shift the balance towards your weakest area; most candidates who struggle do so because they skipped one round type.

## What they ask

**Online assessment.** Medium-level problems on arrays, strings, hashing, sorting, greedy choices, heaps and basic graphs. Hidden test cases check edge cases and time limits, so an O(n²) answer to an O(n log n) problem often fails.

**Coding rounds.** One or two problems per round at LeetCode medium level, sometimes an easy warm-up or a hard follow-up. Topics candidates mention most: trees and graphs (BFS, DFS, topological sort), heaps and top-k, sliding window, intervals, binary search on the answer, and dynamic programming. Interviewers care about clarifying questions, a stated approach before code, a dry run, and complexity.

**Behavioural questions in every round.** Expect two questions per round mapped to Leadership Principles, such as "Tell me about a time you disagreed with your manager" (Have Backbone; Disagree and Commit) or "Tell me about a time you missed a deadline" (Ownership, Earn Trust). Follow-up questions dig into what *you* did, the data you used and the result.

**Design (SDE-2 and above).** High-level design of systems like a URL shortener, a notification service or an order-tracking system; low-level design of something like a parking lot or a library system. Expect questions on APIs, data models, caching, queues and how the system behaves when a component fails.

**Languages.** Candidates report using Java, C++, Python, C# or JavaScript freely. Pick the one you write fastest and most correctly.

## Commonly reported problems

These well-known problems match the patterns candidates report from Amazon interviews and OAs. Learn the pattern behind each, not the exact code.

- [Two Sum](https://leetcode.com/problems/two-sum/)
- [Number of Islands](https://leetcode.com/problems/number-of-islands/)
- [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/)
- [Course Schedule](https://leetcode.com/problems/course-schedule/)
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/)
- [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/)
- [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/)
- [LRU Cache](https://leetcode.com/problems/lru-cache/)
- [Lowest Common Ancestor of a Binary Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/)
- [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/)
- [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/)
- [Word Ladder](https://leetcode.com/problems/word-ladder/)
- [Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/)
- [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/)

## Tips

- **Prepare one story per Leadership Principle, then reuse.** Write 8 to 10 STAR stories (Situation, Task, Action, Result) from projects, internships or work, and map each to two or three principles. Customer Obsession, Ownership, Dive Deep, Deliver Results, Bias for Action, Earn Trust, and Have Backbone; Disagree and Commit come up most often. The Behavioural interviews subject walks through building these stories.
- **Say "I", give numbers.** Interviewers, and especially the bar raiser, will keep asking "what did you personally do?" and "how did you measure it?". Stories that say "we" throughout, or end without a measurable result, score poorly.
- **Expect the bar raiser to go deep, not to trick you.** The bar raiser may spend most of the round on one story, asking for the trade-offs you weighed and what you would do differently. Have stories with real conflict, a mistake, or a hard call; perfect stories sound rehearsed.
- **Think aloud in coding rounds.** State a brute force, then improve it, then code. Amazon interviewers often write down your reasoning, and a clear path to a correct answer matters more than speed.
- **Test your own code.** Walk through a small input and an edge case (empty input, one element, duplicates) before saying you are done.
- **Treat the work-style survey seriously.** It is not a formality. Answer as the engineer the principles describe, and stay consistent across similar questions.
- **For SDE-2, practise design out loud.** Use the System design subject for high-level rounds and the Low-level design subject for class-design rounds, and always end by discussing failure and scaling.
- **Practise patterns, not lists.** The Data structures and algorithms subject groups problems by pattern; finishing the graph, heap and sliding-window sections covers most of what candidates report.

## Further reading

- [Amazon Jobs (official careers site)](https://www.amazon.jobs/)
- [Amazon Leadership Principles (official)](https://www.amazon.jobs/content/en/our-workplace/leadership-principles)
- [Tech Interview Handbook (free guide to coding and behavioural interviews)](https://www.techinterviewhandbook.org/)
