---
title: Hard behavioural questions with model answers
summary: How to answer the questions candidates fear most, covering failure, conflict with a teammate, disagreeing with your manager, impossible deadlines, leading without authority and ethical dilemmas, with what interviewers listen for and a model STAR answer for each.
level: intermediate
minutes: 13
---
Some behavioural questions feel like traps: "Tell me about a time you failed", "Tell me about a conflict with your manager". Candidates panic, pick a harmless story, and end up saying nothing. These questions are not traps. They are the interviewer's best tool for seeing how you behave when things go wrong, which is exactly when your character shows.

This article takes the six hardest common questions. For each one you get what the interviewer is really checking, the most common mistake, and a model STAR answer you can study (not copy). The examples use internship, project and early-career situations so freshers and switchers can both relate.

## What every hard question has in common

Every hard question is checking the same three things:

1. **Honesty:** Is the story real, and do you take your share of responsibility?
2. **Behaviour under pressure:** Did you stay respectful, use evidence and act?
3. **Learning:** Did you change anything afterwards?

```flow
title: The shape of a strong answer to a hard question
Real problem -> Your part in it: own it, no blame
Your part in it -> What you did: calm, evidence-based steps
What you did -> Outcome: honest, even if mixed
Outcome -> What changed: a habit or process you now follow
note: The last step is what separates a strong answer from an adequate one.
```

## 1. "Tell me about a time you failed"

**What they check:** Whether you can admit a real failure, own your part without excuses, and learn from it.

**Common mistake:** A disguised success ("I failed to sleep because I worked so hard on the launch") or a failure that was entirely someone else's fault.

**Model answer:**

> **S:** "In my final-year project, I was responsible for the deployment of our web app on a cloud server before the external review."
>
> **T:** "The app had to be live and stable for a demo to the panel."
>
> **A:** "I left deployment to the last two days because the code was still changing, and I'd only ever run it locally. On deployment day, environment differences broke the database connection, and I spent the night fixing configuration instead of testing features. During the demo, one feature failed because of a missing environment variable I hadn't checked."
>
> **R:** "We still passed, but we lost marks for that feature, and my team had to explain the failure. That was on me."
>
> **Reflection:** "Since then I deploy early and often, even when the code isn't finished. In my internship I set up a staging deployment in my first week, and it caught two configuration problems before release."

Notice: the failure is real, the candidate owns it ("That was on me"), and the reflection shows a changed habit with evidence.

## 2. "Tell me about a conflict with a teammate"

**What they check:** Whether you address conflict directly and respectfully, try to understand the other side, and focus on the outcome rather than on winning.

**Common mistake:** Telling a story where the other person was simply wrong and you were simply right, or where you avoided the conflict entirely.

**Model answer:**

> **S:** "During my internship, another intern and I were building two halves of a reporting feature. They kept changing the data format their service returned, which broke my code several times a week."
>
> **T:** "We had a shared deadline for the feature in three weeks, and the breakages were costing me about a day a week."
>
> **A:** "At first I just fixed my side each time and got frustrated. Then I asked for a short call instead of commenting on their pull requests. I learned they were changing the format because the product manager kept adding fields. So the problem wasn't them; it was that we had no agreed contract. I proposed that we write the format down in a shared document, version it, and agree changes together. I also offered to write the validation tests for it."
>
> **R:** "After that we had no surprise breakages, and we shipped the feature two days early."
>
> **Reflection:** "I learned to look for the process problem behind a people problem, and to talk rather than argue in code reviews."

## 3. "Tell me about a time you disagreed with your manager"

**What they check:** Whether you raise disagreement respectfully and with evidence, and whether you commit to the decision once it is made, even if it goes against you. At Amazon this maps to Have Backbone; Disagree and Commit.

**Common mistake:** A story where you simply complied without saying anything, or where you went around your manager.

```flow
title: Disagreeing well
Understand their view -> Gather evidence: data, not opinion
Gather evidence -> Raise it privately: offer options
Raise it privately -> Decision made
Decision made -> Commit fully: help it succeed
```

**Model answer:**

> **S:** "In my first job, my manager wanted to release a new feature to all users at once, to meet a date promised to a client."
>
> **T:** "I was the developer on the feature, and I was worried because it touched the billing flow."
>
> **A:** "I asked for fifteen minutes and came with data: in the previous quarter, two billing changes had caused incidents that took over a day to fix. I suggested releasing to 10% of users for two days first, which would still meet the client date. My manager listened, but explained that the client contract required everyone to get the feature at once. I accepted that, and asked if we could at least add a feature flag so we could switch it off quickly. We agreed. I then wrote a rollback checklist and stayed online during the release."
>
> **R:** "The release went out on time. There was one small bug in invoice rounding, and we switched the feature off for an hour while I fixed it, instead of the day-long incident it might have been."
>
> **Reflection:** "I learned to disagree with options, not objections, and that committing to a decision includes making it succeed."

## 4. "Tell me about a time you had an impossible deadline"

**What they check:** Prioritisation, communication and judgment, not heroics. Working all night is not the answer they want.

**Common mistake:** "I worked 18 hours a day and finished everything." It suggests poor planning and does not scale.

**Model answer:**

> **S:** "A week before a planned release, a dependency team told us their API would be two weeks late."
>
> **T:** "I owned our team's integration with that API, and the release date had been announced to customers."
>
> **A:** "I listed everything in the release and marked what depended on the late API: three of eleven items. I checked with the product manager which of those three customers actually needed at launch. Only one was critical. For that one, I built a temporary version using an older API that the dependency team confirmed would keep working. The other two we moved to a follow-up release, and I wrote the customer note explaining the dates."
>
> **R:** "We launched on the original date with the critical item, and shipped the other two eleven days later without any customer escalations."
>
> **Reflection:** "Under deadline pressure my first move now is to cut scope with the stakeholder, not to work longer hours."

## 5. "Tell me about a time you led without authority"

**What they check:** Influence: persuading peers, building agreement and getting things done when you cannot simply give orders. This question is common for freshers too, because most of your leadership has been without formal authority.

**Common mistake:** A story where you were officially in charge. That answers a different question.

**Model answer:**

> **S:** "In my second year, our college coding club's weekly sessions had dropped from about forty attendees to under ten."
>
> **T:** "I wasn't a club officer, but I cared about it and offered to help fix it."
>
> **A:** "I ran a two-question survey of past attendees; the main complaints were that sessions were too advanced and clashed with lab hours. I took the results to the officers rather than complaining, and proposed two tracks, beginner and advanced, on a different day. They agreed to try it for a month. I recruited three seniors to run the beginner track by asking each one personally and offering to prepare the problem sets myself."
>
> **R:** "Within a month attendance was back to around thirty-five, and the officers kept the two-track format the next year."
>
> **Reflection:** "Without authority, data and doing the unglamorous work yourself are what persuade people."

## 6. "Tell me about an ethical dilemma"

**What they check:** Integrity, and whether you raise concerns through the right channels. Interviewers are not looking for dramatic whistle-blowing stories; small, everyday choices are fine.

**Common mistake:** Saying you have never faced one, or describing a situation where you quietly went along with something wrong.

**Model answer:**

> **S:** "During my internship, our team was preparing a demo for a client, and one feature wasn't working reliably."
>
> **T:** "A teammate suggested hard-coding the demo data so the feature would look finished, without telling the client."
>
> **A:** "I was uncomfortable, because the client would plan their own launch around what they saw. I said so to the teammate privately, and suggested we show the feature as 'in progress' with a clear date instead. We took it to our mentor together. The mentor agreed and explained the status to the client in the meeting."
>
> **R:** "The client appreciated the honesty and adjusted their plan by a week. The feature shipped on the new date."
>
> **Reflection:** "Raising a concern early and privately, with an alternative, kept it from becoming a confrontation."

> **Tip:** For ethical questions, show that you raised the issue, offered an alternative and involved the right person. You do not need to be the hero; you need to have done the right thing in a sensible way.

## Interview questions

**Q:** Tell me about a decision you regret.

Treat it like a failure question: a real decision, your reasoning at the time, what went wrong, and what you now do differently. Show that the regret led to a concrete change.

**Q:** Tell me about a time you received critical feedback.

Describe the feedback honestly, how you reacted (including any initial defensiveness), what you changed and the evidence that it worked. Interviewers want to see that you can hear criticism and act on it.

**Q:** Describe a time you had to deliver bad news.

Show that you delivered it early, clearly and with a plan, to the right person. Avoid stories where you hid the news until it was too late to act.

**Q:** Tell me about a time you had to work with someone you did not get along with.

Focus on how you found a way to work together: understanding their goals, agreeing on how to communicate, and the shared result. Never describe the other person in harsh terms.

**Q:** Have you ever missed a deadline?

Yes is the honest answer for almost everyone. Explain what happened, when you warned people, how you limited the impact, and what you changed in how you plan or estimate.

## Further reading

- [Amazon Leadership Principles (official)](https://www.aboutamazon.com/about-us/leadership-principles)
- [Tips from Amazon Bar Raisers](https://www.aboutamazon.com/news/workplace/amazon-job-interview-questions-tips-bar-raisers)
- [Situation, task, action, result (Wikipedia)](https://en.wikipedia.org/wiki/Situation,_task,_action,_result)
