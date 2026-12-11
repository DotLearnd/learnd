---
title: Product sense - understanding users and answering "improve" and "design" questions
summary: What interviewers mean by product sense, how to understand users and frame the right problem, and a step-by-step framework for "improve product X" and "design a product for Y" questions, with a full worked answer.
level: beginner
minutes: 14
---
"How would you improve WhatsApp?" "Design a product for farmers." Almost every PM and TPM loop has a question like this, and most candidates fail it the same way: they jump to features in the first minute. After this article you will know what the interviewer is actually scoring, how to understand users and frame a problem before solving it, and a repeatable framework you can apply out loud, shown on a full worked answer.

## What "product sense" means

Product sense is the ability to work out what to build for whom, and why, when nobody gives you the answer. In an interview it shows up as four habits:

1. **Start from users and their problems**, not from features.
2. **Make choices and explain them.** You cannot help every user at once, so pick a segment and a problem, and say why.
3. **Generate more than one solution**, then judge them against clear criteria.
4. **Define success**: how you would know the solution worked.

The interviewer is not checking whether your feature idea matches what the company built. They are checking whether your reasoning would lead a team somewhere sensible.

## Understanding users

Take a metro rail ticketing app. "Users" is not one group. A daily office commuter wants the fastest possible entry at 9 a.m. A tourist wants to know which line goes where. A college student cares about passes and discounts. An elderly first-time user worries about making a mistake with money.

Ways to split users into **segments**:

- **By goal or job**: commute, explore, plan a trip for someone else.
- **By behaviour**: daily, weekly, occasional, lapsed.
- **By context**: on a crowded platform with one hand free, at home planning ahead.
- **By ability and constraints**: smartphone comfort, language, network quality, payment method.

A helpful lens is **jobs to be done (JTBD)**: people "hire" a product to make progress in a situation. A commuter does not want a ticketing app; they want to get through the gate without breaking stride. Framing the job ("get from home to office reliably, without queueing") opens solutions a feature list would miss, such as a QR code that works offline.

In real work you learn about users through **interviews**, **observation** (watch people at the gate), **surveys** for scale, **support tickets and app reviews**, and **product analytics** for what people actually do. Interviews tell you why; analytics tell you what and how many. In an interview you cannot do research, so you reason about users explicitly and state assumptions you would validate.

> **Tip:** say "I would validate this with five or six user interviews and the funnel data" once, briefly. It shows you know assumptions are not facts, without wasting time.

## Framing the problem

A team says "we need a chatbot". That is a solution. Before accepting it, ask: what problem would the chatbot solve, for whom, and how do we know it is a real problem? Maybe support tickets are high because the refund status page is confusing, and a clearer page solves it for a tenth of the effort.

A good problem statement names the **user**, the **situation**, the **pain** and the **evidence**:

> Occasional users buying a ticket at a crowded station (user and situation) abandon the purchase when the payment step takes more than a few seconds on a weak network (pain); about a third of purchase attempts at peak hours fail after the payment screen opens (evidence).

Notice that it says nothing about the solution. That keeps the options open.

## A framework for "improve product X"

Frameworks are scaffolding, not a script. Use one so you do not forget a step, then sound like yourself.

```flow
title: Answering an "improve product X" question
Clarify -> Goal: ask about scope and constraints
Goal -> Users: what the company wants from this
Users -> Pick a segment: list 3-4 segments
Pick a segment -> Pain points: justify the choice
Pain points -> Prioritise a pain: walk their journey
Prioritise a pain -> Solutions: 3 ideas, different in kind
Solutions -> Pick and scope: compare on impact, effort, risk
Pick and scope -> Metrics: success metric plus guardrails
note: End with a 30-second summary, the risks, and what you would build first.
```

1. **Clarify** (1 to 2 minutes). Which platform? Which market? Is there a business goal in mind? If the interviewer says "your choice", make a choice and state it.
2. **Set the goal.** Growth (more users), engagement (more use), monetisation, or retention. The goal shapes everything else.
3. **List user segments** and **pick one**, with a reason tied to the goal: largest, most underserved, or most valuable.
4. **Walk the user's journey** and list pain points at each step.
5. **Prioritise one or two pains** by how often they happen and how much they hurt.
6. **Brainstorm three solutions** that differ in kind: a small fix, a bigger feature, and one ambitious idea.
7. **Choose one** using clear criteria: impact on the goal, effort, risk, and fit with the company's strengths. Describe a first version (the smallest useful release).
8. **Define metrics**: one primary success metric and one or two **guardrail** metrics that must not get worse.
9. **Summarise** in 30 seconds.

## A full worked answer

**Question:** How would you improve a food delivery app in India?

**Clarify.** "Is this the consumer app, not the restaurant or delivery partner app? Any goal in mind, or can I pick?" The interviewer says consumer app, pick the goal.

**Goal.** "Food delivery in big cities is a mature, competitive market where acquiring a user is expensive. So I will focus on **order frequency among existing users**, which drives revenue without paying again to acquire them."

**Segments.**

| Segment | Need | Size and value |
|---|---|---|
| Office workers ordering lunch on weekdays | Reliable, affordable, on time before a meeting | Large, very frequent |
| Families ordering weekend dinner | Variety, portions for 4, value deals | Large, high basket size |
| Students in hostels | Cheap, late-night | Medium, price sensitive |
| Health-focused users | Calorie and ingredient clarity | Smaller, growing |

"I will pick **office workers ordering weekday lunch**. They already have a daily need, so a small improvement in their experience can move frequency the most. A weekend family orders maybe four times a month at most; a lunch user could order twenty."

**Journey and pain points.** Deciding what to eat (same choices every day, decision fatigue); checking it will arrive before a 1 p.m. meeting (delivery estimates feel unreliable at lunch peak); price (delivery fees and surge on daily orders add up); receiving the order in an office (security desk, finding the delivery partner, lifts).

**Prioritise.** "Decision fatigue happens every day but is mild. Unreliable timing is frequent at lunch peak and painful, because a late lunch means a missed meal before a meeting, which makes people switch to the office canteen. I will focus on **predictable lunch timing**, and I would check this with data on late-delivery rates at 12 to 2 p.m. and churn after a late order."

**Solutions.**

1. *Small fix*: show a narrower, more honest arrival window at lunch peak and explain why it is wider than usual.
2. *Bigger feature*: **scheduled lunch**: order by 11 a.m. for a guaranteed slot such as 12:45 to 1:00, with a credit if it is late. The kitchen and fleet can plan, because orders are known in advance.
3. *Ambitious*: **office batch delivery**: colleagues in the same building join one delivery run with a lower fee, dropped at a fixed point in the lobby.

**Choose.** "Batching is high impact on cost but needs density in each building and changes operations heavily, so it is risky as a first step. The honest window is cheap but does not fix lateness. **Scheduled lunch** directly attacks the pain, uses demand the company can predict, and can be piloted. First version: one city, 30 high-density office areas, a handful of restaurants with reliable prep times, three fixed slots, a simple late credit."

**Metrics.** "Primary: **weekday lunch orders per active office user per week** in pilot areas versus matched control areas. Supporting: on-time rate for scheduled orders, share of lunch orders that are scheduled. Guardrails: on-time rate for *unscheduled* orders (we must not starve them of delivery partners), restaurant cancellation rate, and cost per delivery."

**Risks.** Restaurants may not hold to prep times; late credits could cost a lot if the operations are not ready; users may forget to order by 11 a.m. (a reminder at 10:30 helps, but notification fatigue is a risk).

**Summary.** "To grow order frequency, I focused on office workers at lunch, whose biggest pain is unpredictable arrival before meetings. I would pilot scheduled lunch slots with a guarantee in dense office areas, measure lunch orders per user per week against control areas, and watch on-time rates for normal orders as a guardrail."

That answer takes about 12 to 15 minutes out loud. Notice what makes it strong: a goal chosen with a reason, one segment chosen with a reason, a pain prioritised by frequency and severity, solutions of different sizes, a scoped first version, and metrics with guardrails.

## "Design a product for Y" questions

"Design a product for elderly people living alone in Indian cities" has no existing product to improve, so you start one step earlier: the **mission** and the **users' needs**.

1. **Clarify and set a mission**: "help elderly people living alone stay safe, healthy and connected, and give their families peace of mind".
2. **Identify users**: the elderly person, but also the adult child living in another city who may pay, the caregiver or maid, and the local doctor or chemist.
3. **List needs**: emergency help, medicine routines, loneliness, help with errands and bills, being scammed over the phone.
4. **Pick a need** with the best mix of pain and feasibility. Say, safety in emergencies.
5. **Solutions**: an emergency button on a simple device or a large-button phone mode; a daily "I am okay" check-in with escalation to family and a neighbour if missed; a verified local helper network.
6. **Constraints that matter here**: low smartphone comfort, poor eyesight, local languages, voice over typing, reliability over features, and trust.
7. **First version, metrics and risks** as before. A metric could be the share of days with a successful check-in and the time from a missed check-in to someone reaching the person.

The key difference from "improve" questions: you must justify who the user is and that the need is real, because there is no existing usage to lean on.

## Common mistakes

- **Solution in the first minute.** Spend the first third of your time on goal, users and problems.
- **Trying to serve everyone.** Picking one segment is a strength, not a limitation.
- **One idea only.** Without alternatives you cannot show judgement.
- **No metrics, or only vanity metrics** like downloads.
- **Forgetting trade-offs and risks.** Every real choice gives something up.
- **Ignoring the local context.** For Indian products, think about price sensitivity, language, network quality, UPI as the default payment, and tier-2 and tier-3 cities.

## Interview questions

**Q:** What is product sense?

The ability to decide what to build for whom and why when the answer is not given. It shows in starting from users and problems, making and justifying choices, generating alternatives, and defining how success will be measured.

**Q:** How do you choose which user segment to focus on?

Tie the choice to the goal. For engagement, pick a segment with frequent needs; for growth, an underserved or not-yet-reached segment; for revenue, a high-value one. State the reason and acknowledge what you are giving up by not serving the others first.

**Q:** What makes a good problem statement?

It names the user, the situation, the pain and the evidence, and says nothing about the solution. That lets the team compare several solutions instead of locking in the first idea.

**Q:** How would you improve a product you use every day?

Clarify scope, pick a goal such as engagement, choose a segment, walk through their journey to find pains, prioritise one by frequency and severity, brainstorm three solutions of different sizes, choose and scope a first version, and define a primary metric with guardrails. Close with risks and a short summary.

**Q:** What is a guardrail metric?

A metric that must not get worse while you optimise the primary one. For example, while pushing scheduled orders, the on-time rate for normal orders is a guardrail, because the new feature could pull delivery partners away from them.

**Q:** How is "design a product for Y" different from "improve product X"?

You start without an existing product or usage data, so you first set a mission and justify who the users are and which needs are real. Constraints of that user group, such as low digital literacy or language, shape the design much more strongly.

**Q:** What is jobs to be done?

A way of understanding demand by the progress a person wants to make in a specific situation, rather than by demographics or features. It helps find solutions and competitors you might miss, because a commuter "hiring" a ticketing app also has the option of a paper token or a bus.

## Further reading

- [Christensen Institute: Jobs to be Done](https://www.christenseninstitute.org/theory/jobs-to-be-done/)
- [Nielsen Norman Group: When to use which user-experience research methods](https://www.nngroup.com/articles/which-ux-research-methods/)
- [Design thinking on Wikipedia](https://en.wikipedia.org/wiki/Design_thinking)
