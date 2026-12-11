---
title: Building your story bank
summary: Pick eight to ten real stories that together cover the questions you will be asked, map them to themes and Amazon's Leadership Principles, and learn to tell one story from different angles, including how freshers can use projects and internships.
level: beginner
minutes: 11
---
In a typical interview process you will be asked somewhere between five and twenty behavioural questions. You cannot improvise good answers to that many under pressure. You can, however, walk in with a small set of prepared stories and pick the right one for each question.

That set is your **story bank**. By the end of this article you will have a method to choose eight to ten stories, write each one in a reusable format, and map them so that every common question, and every Amazon Leadership Principle, has at least one story ready.

## Why eight to ten stories is enough

Behavioural questions repeat a few themes: success, failure, conflict, deadlines, learning, leadership, customers, quality and initiative. A single good story usually covers two or three of them. A story about finding and fixing a production bug under time pressure, for example, can answer "a difficult technical problem", "a tight deadline" and "a time you went deep into details".

Fewer than six stories and you start forcing a story onto a question it does not fit. More than twelve and you cannot remember them well enough to tell them naturally.

```flow
title: From raw memories to an interview-ready bank
Brainstorm -> Shortlist: 20 raw experiences
Shortlist -> Write in STAR: keep 8 to 10
Write in STAR -> Map to themes: tag each story
Map to themes -> Fill the gaps: find missing themes
Fill the gaps -> Practise aloud: time each story
Practise aloud -> Refresh: after every interview
```

## Step 1: brainstorm widely

Spend twenty minutes listing every experience from the last two or three years where something was at stake. Do not judge yet. Prompts that help:

- Projects you built, at college or work. Which part was hardest?
- Bugs or outages you fixed. Which one took longest to find?
- Deadlines you met, or missed.
- Times you disagreed with someone, or someone was unhappy with you.
- Times you taught, mentored or helped someone.
- Things you started without being asked: a tool, a club event, a process fix.
- Mistakes you made, and what happened next.
- Anything you learned quickly because you had to.

## Step 2: shortlist with five tests

Keep a story only if it passes most of these:

1. **Recent:** ideally within the last two or three years. Older stories invite "anything more recent?".
2. **Yours:** you made real decisions, not just followed instructions.
3. **Stakes:** something could go wrong: a deadline, a user, a grade, a relationship.
4. **Result:** you can say what happened, ideally with a number.
5. **Depth:** you can answer five follow-up "why?" questions about it.

Then check variety. You want a mix of technical and people stories, and at least one genuine failure. A bank of nine success stories looks rehearsed.

## Step 3: write each story in one reusable format

Use the same template for every story so you can scan your notes quickly before an interview.

```text
Title:        Loan page from 6 s to 1.2 s (internship, 2025)
Situation:    Page slow for long-history users; support tickets doubled
Task:         Owned the fix; target < 2 s before release in 3 weeks
Actions:      1. Added timing logs, found 1 query per loan (N+1)
              2. Rewrote as one join → 2.5 s
              3. Proposed 24 h cache for credit score; wrote trade-off; got approval
              4. Added a 50-loan test so it cannot regress
Result:       p95 1.2 s; tickets back to normal in 2 weeks; shipped on time
Reflection:   Measure before optimising; first guess (front end) was wrong
Themes:       Technical problem, deadline, details
Amazon LPs:   Dive Deep, Deliver Results, Insist on the Highest Standards
Follow-ups:   Why cache and not precompute? Who approved staleness? What if the score changed mid-day?
```

Writing the likely follow-ups is the step most people skip, and the one that helps most.

## Step 4: map the bank

Put your stories in a grid against the themes you expect. Here is an example bank for someone with one internship and a final-year project:

| # | Story | Themes it covers | Amazon LPs |
|---|---|---|---|
| 1 | Speeding up the slow loan page (internship) | Technical problem, deadline | Dive Deep, Deliver Results |
| 2 | Teammate behind on the final-year API | Conflict, helping others | Earn Trust, Ownership |
| 3 | Pushed back on storing extra user data | Disagreement, ethics | Have Backbone; Disagree and Commit, Success and Scale Bring Broad Responsibility |
| 4 | Hackathon pivot after the first idea failed | Failure, quick decisions | Bias for Action, Learn and Be Curious |
| 5 | Script that replaced a weekly manual report | Initiative, simplification | Invent and Simplify, Frugality |
| 6 | Weekly coding sessions for juniors in the club | Leadership, mentoring | Hire and Develop the Best |
| 7 | Redesigned the fest registration form after user complaints | Customer focus | Customer Obsession, Think Big |
| 8 | Broke a shared build and owned the fix | Mistake, accountability | Earn Trust, Insist on the Highest Standards |
| 9 | Learned Docker in a week to unblock deployment | Learning, ambiguity | Learn and Be Curious, Ownership |
| 10 | Wrote an onboarding guide for new interns | Making the team better | Strive to be Earth's Best Employer |

Scan each column. If a common theme, such as failure, has no story, go back to your brainstorm list. If one story appears under six themes, it is probably being stretched; pick a second story for some of them.

## One story, several angles

The same story can answer different questions if you shift the emphasis. You do not change the facts; you change which actions you spend time on.

| Question | Angle on story 1 (slow loan page) |
|---|---|
| "A difficult technical problem" | The investigation: timing logs, finding the N+1 query |
| "A tight deadline" | The three-week window, what you prioritised, what you left out |
| "A time you made a trade-off" | The caching decision and accepting a day-old score |
| "A time you raised the quality bar" | The regression test so the problem could not return |

> **Tip:** In a single interview loop, avoid telling the same story to two interviewers in very different ways. Interviewers compare notes in the debrief. Using one story twice is fine; contradicting yourself is not.

## Freshers: finding stories in college life

Freshers often say "I have no experience". Interviewers hiring freshers know that, and they expect stories from:

- **Final-year and mini projects:** technical decisions, team problems, demo-day pressure.
- **Internships:** even a short one usually has a bug, a deadline or a piece of feedback.
- **Hackathons and coding contests:** fast decisions, pivots, failures.
- **Clubs, fests and societies:** organising, persuading, handling volunteers who do not show up.
- **Teaching and tutoring:** explaining, patience, measuring progress.
- **Part-time work or family responsibilities:** managing time, reliability.

The trap is choosing a story where you did very little ("I made the slides for our group project"). Pick the moments where you decided something. A small decision told in detail beats a large project described in general terms.

**Worked example: upgrading a thin story.** A fresher's first draft says: "In our project I did the frontend and we got good marks." Asking "what was hard?" uncovers that the team's API kept changing, which broke the frontend twice a week. The upgraded story: "I proposed that we write down the API's request and response formats in a shared document before coding, got the backend pair to agree, and set up a mock server so I could build the frontend in parallel. Breaking changes dropped from about two a week to none in the last month, and we demoed on time." Same project, now with a decision, a result and something to discuss.

## Job switchers: using work stories well

If you have one to five years of experience, most stories should come from your current or last job, because interviewers want recent evidence. Keep these in mind:

- **Spread across roles** so you do not look stuck in one place.
- **Do not share confidential details:** client names, internal numbers or unreleased products. Say "a large banking client" and give percentages instead of revenue figures.
- **Show growth:** at least one story where you led, mentored or influenced without being the manager.
- **Have a reason-for-leaving story ready** that is positive and forward-looking; the HR questions article covers it.

## Keep the bank alive

After every interview, write down which questions you were asked and which story you used. Where an answer felt weak, fix the story or replace it. Within a few interviews your bank will cover almost everything you are asked.

## Interview questions

**Q:** Tell me about a time you failed.

Use your genuine failure story: what you tried, what went wrong, your own part in it, and what you changed afterwards. Pick a real failure with consequences, not a disguised success such as "I worked too hard".

**Q:** Can you give me another example?

Interviewers often ask for a second story on the same theme to check that the first was not a one-off. This is why each important theme needs two candidate stories in your bank.

**Q:** Tell me about something you are proud of.

Choose the story with the clearest personal contribution and result, and explain why it matters to you. It is a chance to show what motivates you.

**Q:** Tell me about a time you learned something new quickly.

Pick a story where a problem forced the learning, explain how you learned (sources, experiments, asking people) and what you then built or fixed with it.

**Q:** Describe a time you took initiative.

Choose a story where nobody asked you to act: you saw a problem, proposed or built a fix, and got others to adopt it. Say what it cost you and why you thought it was worth it.

## Further reading

- [Situation, task, action, result (Wikipedia)](https://en.wikipedia.org/wiki/Situation,_task,_action,_result)
- [Amazon Leadership Principles (official)](https://www.aboutamazon.com/about-us/leadership-principles)
- [Amazon interview guide](https://www.aboutamazon.com/news/workplace/amazon-interview-guide)
