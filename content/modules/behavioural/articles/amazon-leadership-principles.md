---
title: Amazon Leadership Principles for interviews
summary: All 16 Leadership Principles as Amazon publishes them, what each means in practice, what interviewers probe for, a story outline and likely follow-ups for each, plus how the interview loop and the Bar Raiser work.
level: intermediate
minutes: 14
---
Amazon interviews are unusual in one way: almost every round, including coding rounds, includes behavioural questions tied to its **Leadership Principles** (LPs). Interviewers are commonly reported to be given a few principles each to assess, and they write up specific evidence for or against you. A brilliant coding round with vague behavioural answers can still end in a "no hire".

This article covers all 16 principles as Amazon lists them (as of 2026; check the official page in Further reading, since the list has changed before, most recently in 2021 when the last two were added). For each you get what it means in plain words, what interviewers listen for, a story outline and follow-up questions. Learn the STAR method article in this module first; this one assumes you know it.

## How the loop works

Processes vary by role, team and country, so treat this as commonly reported rather than guaranteed. For SDE-1 roles in India, candidates usually describe an online assessment (coding problems plus a work-style survey), followed by several interview rounds, often virtual. Each round typically mixes technical questions with one or two LP questions. One interviewer in the loop is a **Bar Raiser**.

```flow
title: A typical Amazon interview loop
Application -> Online assessment: coding plus work-style survey
Online assessment -> Interview rounds: each mixes technical and LP questions
Interview rounds -> Debrief: interviewers share written evidence
Debrief -> Decision: hiring manager and Bar Raiser
note: Each interviewer covers a few assigned principles, so different rounds ask about different LPs.
```

### What a Bar Raiser is

Amazon describes the Bar Raiser as an interviewer who usually sits on a different team, acts as an objective third party, and is a steward of the Leadership Principles. They help reduce bias and work with the hiring manager on the final decision; the aim is that every hire is better than half of the people already in similar roles. In practice, expect the Bar Raiser round to dig deepest into your stories, with many follow-ups ("and then what did you do?") to test whether the story is real and the result is yours.

> **Tip:** You will not usually be told which interviewer is the Bar Raiser. Treat every round as if it were.

## The 16 principles

### 1. Customer Obsession

- **Means:** Start from what the customer needs and work backwards; care about their trust more than about competitors.
- **They probe:** Did you understand a real user's problem, and did you change your plan because of it?
- **Story outline:** Users kept failing at a signup step; you watched session data or talked to users, redesigned the step, and the completion rate rose.
- **Follow-ups:** Who exactly was the customer? How did you know what they wanted? What did you trade away for them?

### 2. Ownership

- **Means:** Act for the long term and for the whole company, not just your task; never say "that's not my job".
- **They probe:** Did you take on something outside your scope because it mattered, and see it through?
- **Story outline:** You noticed a flaky deployment script nobody owned, fixed it and documented it, even though your sprint task was elsewhere.
- **Follow-ups:** Why didn't you leave it to someone else? What did it cost your own work?

### 3. Invent and Simplify

- **Means:** Look for new and simpler ways to do things, and accept that new ideas may be misunderstood for a while.
- **They probe:** Did you remove complexity, not add it? Was the idea yours?
- **Story outline:** You replaced a manual weekly report with a small script, cutting two hours of work to two minutes.
- **Follow-ups:** What simpler options did you reject? How did you convince others?

### 4. Are Right, A Lot

- **Means:** Good judgment and instincts, built by seeking out views that disagree with yours.
- **They probe:** Did you make a call with incomplete data, and did you test your own assumptions?
- **Story outline:** You chose one database design over another after asking a senior to challenge it, and the choice held up as traffic grew.
- **Follow-ups:** What would have changed your mind? When were you wrong?

### 5. Learn and Be Curious

- **Means:** Keep learning and exploring new possibilities.
- **They probe:** Did you learn something quickly because a problem needed it, and apply it?
- **Story outline:** You had to fix a slow query with no SQL tuning experience; you learned how indexes and query plans work in a weekend and fixed it.
- **Follow-ups:** How did you learn it? What are you learning now?

### 6. Hire and Develop the Best

- **Means:** Raise the bar in hiring and promotions, and coach others.
- **They probe:** For freshers: have you mentored or helped someone grow? For experienced hires: interviewing and coaching.
- **Story outline:** You ran weekly coding sessions for juniors in your college club, and several of them cleared internship tests.
- **Follow-ups:** How did you adapt to each person? How did you measure their progress?

### 7. Insist on the Highest Standards

- **Means:** Keep raising the bar, fix problems at the root, and stop defects from moving downstream.
- **They probe:** Did you refuse to ship something not good enough, or fix a root cause rather than the symptom?
- **Story outline:** Instead of patching a recurring bug, you added a test and a validation layer so the class of bug could not return.
- **Follow-ups:** How did you balance quality with the deadline? Who disagreed?

### 8. Think Big

- **Means:** Set a bold direction and look for different ways to serve customers.
- **They probe:** Did you see beyond the immediate task to a bigger opportunity?
- **Story outline:** Asked to fix one team's dashboard, you built a reusable template that three teams adopted.
- **Follow-ups:** What was the bigger vision? How did you get buy-in?

### 9. Bias for Action

- **Means:** Speed matters; many decisions can be reversed, so take calculated risks instead of waiting for perfect information.
- **They probe:** Did you act when others waited, and did you judge the risk sensibly?
- **Story outline:** During an outage, with the owner unreachable, you rolled back a recent change you could easily redo, restoring service in minutes.
- **Follow-ups:** What if you had been wrong? How did you know the decision was reversible?

### 10. Frugality

- **Means:** Achieve more with less; limits encourage resourcefulness.
- **They probe:** Did you deliver within tight resources by being creative, not by cutting corners?
- **Story outline:** With no budget for a paid tool, you built a lightweight version on free tiers that met the need.
- **Follow-ups:** What did you give up? Was it worth it?

### 11. Earn Trust

- **Means:** Listen, speak candidly, treat others respectfully, and admit your own mistakes openly.
- **They probe:** Did you own a mistake, or rebuild a strained working relationship?
- **Story outline:** You broke a build that blocked a teammate, told the team at once, fixed it and added a check to prevent it.
- **Follow-ups:** How did people react? What did you change afterwards?

### 12. Dive Deep

- **Means:** Stay close to the details, audit often, and be sceptical when numbers and stories disagree.
- **They probe:** Did you find a root cause by going into data or code others skimmed?
- **Story outline:** A metric looked healthy but users complained; you traced the data and found the metric excluded failed requests.
- **Follow-ups:** What exactly did you look at? What tools did you use? How long did it take?

### 13. Have Backbone; Disagree and Commit

- **Means:** Challenge decisions you disagree with, respectfully and with data, even when it is uncomfortable; once a decision is made, support it fully.
- **They probe:** Did you push back with evidence, and did you commit afterwards even if you lost the argument?
- **Story outline:** You disagreed with a senior's choice of library, shared a benchmark, the team still chose it for other reasons, and you helped make it work.
- **Follow-ups:** How did you raise it? What did you do after the decision went against you?

### 14. Deliver Results

- **Means:** Focus on the key inputs, deliver them with quality and on time, and do not settle despite setbacks.
- **They probe:** Did you hit an important goal despite obstacles?
- **Story outline:** A dependency slipped a week before launch; you re-planned, cut scope with your manager's agreement and launched on time.
- **Follow-ups:** What did you cut, and why that? What would you do differently?

### 15. Strive to be Earth's Best Employer

- **Means:** Work to make the workplace safer, fairer and more productive, and help people grow.
- **They probe:** Did you make your team or group better to work in, beyond your own output?
- **Story outline:** You noticed new interns struggling to set up their environment and wrote an onboarding guide that cut setup from two days to half a day.
- **Follow-ups:** How did you know people were struggling? What feedback did you get?

### 16. Success and Scale Bring Broad Responsibility

- **Means:** Big organisations have a big effect on communities and the planet, so think about the wider consequences of decisions.
- **They probe:** Did you consider effects beyond the immediate goal, such as accessibility, privacy, safety or waste?
- **Story outline:** While building a feature, you raised that it stored more personal data than needed and changed the design to keep less.
- **Follow-ups:** Who else was affected? Did it cost anything?

## Preparing efficiently

You do not need 16 separate stories. Prepare eight to ten strong ones and map each to two or three principles; the story bank article in this module shows how. Make sure you have at least one story each for a failure, a disagreement, a tight deadline and a customer-driven decision, because those come up most often.

> **Common mistake:** Naming the principle in your answer ("This shows my Customer Obsession"). Interviewers prefer that the story shows it. Spend the time on specifics instead.

## Interview questions

**Q:** Tell me about a time you disagreed with your manager.

This tests Have Backbone; Disagree and Commit. A strong answer shows how you raised the disagreement with data and respect, what was decided, and how you fully supported the decision afterwards, even if it went against you.

**Q:** Tell me about a time you went beyond your responsibilities.

This tests Ownership. Pick a story where you noticed a problem outside your scope, fixed it properly and made sure it stayed fixed, and be ready to say what it cost your own work.

**Q:** Tell me about a time you had to make a decision without enough data.

This tests Bias for Action and Are Right, A Lot. Explain why waiting was costly, how you judged the risk (ideally the decision was reversible), and how it turned out.

**Q:** Tell me about a time you made a mistake.

This tests Earn Trust. Own it clearly, explain what you did to fix it, and describe what you changed so it would not happen again. Avoid stories where the mistake was really someone else's.

**Q:** Why are there behavioural questions in a coding round?

Interviewers are typically given principles to assess, and the loop as a whole needs evidence on many of them. So a coding round may end with ten minutes of LP questions, and those answers count as much as the code.

## Further reading

- [Amazon Leadership Principles (official)](https://www.aboutamazon.com/about-us/leadership-principles)
- [Amazon Leadership Principles on amazon.jobs](https://www.amazon.jobs/content/en/our-workplace/leadership-principles)
- [Amazon interview guide](https://www.aboutamazon.com/news/workplace/amazon-interview-guide)
- [Tips from Amazon Bar Raisers](https://www.aboutamazon.com/news/workplace/amazon-job-interview-questions-tips-bar-raisers)
