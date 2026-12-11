---
title: Prioritisation - RICE, MoSCoW, Kano, impact versus effort and roadmaps
summary: How product teams decide what to build first, with worked RICE scores, MoSCoW for a fixed deadline, the Kano model for customer delight, the impact-effort matrix, how to say no well, and how to build a roadmap people trust.
level: beginner
minutes: 13
---
A product team always has more ideas than people. Prioritisation is the PM's most visible job and a favourite interview topic: "You have five features and capacity for two. What do you do?" After this article you can score ideas with RICE, cut scope with MoSCoW, explain the Kano model, use an impact-effort matrix, say no without making enemies, and describe a roadmap that survives contact with reality.

## Start from the goal, not the list

Imagine an exam-prep app with a backlog of 40 ideas: offline downloads, a Hindi interface, an AI doubt solver, a faster test-submit page, a referral scheme, dark mode. Scoring them all without a goal is meaningless, because "impact" has to mean impact *on something*.

So the first step is always: what are we trying to achieve this quarter? Say the company's goal is **paid subscriber retention**, because many subscribers cancel after the first month. Now ideas can be compared on how much they move retention.

```flow
title: From a pile of ideas to a roadmap
Ideas and requests -> Link to a goal: drop or park ideas that serve no current goal
Link to a goal -> Size the problem: users affected, evidence
Size the problem -> Score: RICE or impact vs effort
Score -> Sanity check: dependencies, risk, strategy
Sanity check -> Roadmap: now, next, later
note: Scores start the discussion; they do not end it. Dependencies and strategy can reorder them.
Roadmap -> Review with stakeholders: share the reasoning, not just the list
```

## RICE

**RICE**, popularised by Intercom, gives each idea a score from four estimates:

- **Reach**: how many users it affects in a time period (for example, per quarter).
- **Impact**: how much it moves the goal for each user reached, on a fixed scale: 3 = massive, 2 = high, 1 = medium, 0.5 = low, 0.25 = minimal.
- **Confidence**: how sure you are of the other estimates: 100% (strong data), 80% (some evidence), 50% (a hunch).
- **Effort**: total team time, in person-months.

**RICE score = Reach x Impact x Confidence / Effort.**

For the exam-prep app, with retention as the goal:

| Idea | Reach / quarter | Impact | Confidence | Effort (person-months) | Score |
|---|---|---|---|---|---|
| Fix slow test-submit page | 60,000 | 0.5 | 100% | 1 | 30,000 |
| Offline video downloads | 40,000 | 1 | 80% | 4 | 8,000 |
| AI doubt solver | 30,000 | 3 | 50% | 8 | 5,625 |
| Hindi interface | 25,000 | 2 | 50% | 5 | 5,000 |

Check one: offline downloads score 40,000 x 1 x 0.8 / 4 = 8,000.

What RICE teaches here: the unglamorous performance fix wins by a mile, because it touches everyone, is certain, and is cheap. The AI doubt solver has the highest impact per user, but low confidence and high effort pull it down. That is a useful conversation: maybe the right next step for the AI idea is a cheap experiment to raise confidence, not an 8-month build.

RICE's weaknesses: the numbers are estimates and can be gamed; it compares ideas aimed at one goal well but struggles across very different goals; and it ignores dependencies and strategic bets. Use it to structure debate, not to outsource judgement.

## MoSCoW

**MoSCoW** sorts scope into four buckets, and it shines when the **deadline is fixed** and scope must flex, such as a launch tied to an exam season or a regulatory date.

- **Must have**: without it the release fails or is not allowed. ("Users can pay with UPI.")
- **Should have**: important, painful to leave out, but there is a workaround. ("Download invoice as PDF.")
- **Could have**: nice if time allows. ("Animated confetti on purchase.")
- **Won't have (this time)**: explicitly out of this release, which is just as valuable to write down because it stops scope creep.

A common rule of thumb is that Must haves should be well under the team's full capacity (some teams use about 60% of the effort), so Should and Could items act as a buffer when estimates slip. The classic failure is everything being labelled Must; push back with "what happens on launch day if this is missing?"

## The Kano model

Customers do not value all features in the same way. Noriaki Kano's model sorts features by how satisfaction responds to them:

- **Basic (must-be)**: expected. Having them does not delight anyone, but missing them causes anger. A payment app that confirms whether money was sent. Nobody praises it; everybody complains when it is missing.
- **Performance (one-dimensional)**: more is better, roughly linearly. Faster delivery, more storage, lower fees.
- **Excitement (attractive, delighters)**: unexpected features that delight when present and are not missed when absent. The first time an app auto-filled an OTP from SMS.
- **Indifferent**: users do not care either way.
- **Reverse**: some users actively dislike it (autoplay video with sound).

Two important dynamics: delighters **decay into basics** over time (OTP autofill is now expected), and you cannot delight users whose basics are broken. Kano is usually measured with a paired survey question: "How would you feel if the product had X?" and "How would you feel if it did not?".

In interviews, Kano helps you argue for fixing basics before chasing shiny features.

## Impact versus effort

The simplest tool, and the one you can draw on a whiteboard in 30 seconds: plot ideas on two axes.

| | Low effort | High effort |
|---|---|---|
| **High impact** | Quick wins: do now | Big bets: plan carefully, maybe de-risk first |
| **Low impact** | Fill-ins: do when convenient | Money pits: avoid |

It is crude, which is its strength in a meeting: it forces a shared rough estimate quickly. Its weakness is that it hides confidence and reach; RICE is the more careful version.

## Other inputs that override scores

Real prioritisation also weighs:

- **Dependencies**: the payment refactor must land before the new subscription plans.
- **Risk and compliance**: a data-protection requirement (for example under India's Digital Personal Data Protection Act) is not optional, whatever it scores.
- **Strategic bets**: leadership may fund a low-confidence idea because it could open a new market.
- **Cost of delay**: a feature for the CAT exam season is worth much less if it ships after the exam.
- **Technical health**: time reserved for tech debt and reliability (more on that in the TPM article).

## Saying no

Most of prioritisation is saying no, or "not now", to people you will keep working with: sales, leadership, other teams, loud customers.

A good no:

1. **Shows you understood the request.** Restate the underlying problem: "Your enterprise client needs bulk user upload because adding 500 students one by one is blocking their rollout."
2. **Explains the trade-off in terms of the shared goal.** "This quarter the team is on retention work that affects 60,000 subscribers. Pulling two engineers for four weeks delays that by a month."
3. **Offers an alternative**: a workaround (we can bulk import from a CSV through support), a smaller version, or a specific time when it will be reconsidered.
4. **Is transparent and consistent.** If the prioritisation method is visible, a no feels like a decision, not a snub.

A "yes" to everything is the most common way PMs lose a team's trust: the roadmap becomes fiction and engineers learn that plans mean nothing.

## Roadmaps

A **roadmap** communicates direction and priorities over time. Two common styles:

- **Timeline roadmap**: features with dates on a Gantt-style chart. Clear, but it implies certainty that rarely exists beyond a quarter, and every slip looks like a failure.
- **Now / Next / Later**: *Now* is committed and being built, *Next* is likely and being shaped, *Later* is direction, deliberately vague. Confidence decreases from left to right, which matches reality.

Strong roadmaps are **outcome-based**: each item is a problem to solve and a metric to move ("reduce first-month cancellations from 18% to 14%"), with candidate solutions underneath. This gives teams room to find the best solution and makes it obvious why each item is there.

Practical habits: keep separate views for audiences (an engineering view with dependencies, an executive view with outcomes, a customer view with no dates), review it on a regular cadence such as monthly, and mark clearly what is committed versus exploratory.

> **Common mistake:** treating the roadmap as a promise list for sales. Once a date is promised to a customer, it is hard to change even when better information arrives.

## Interview questions

**Q:** How do you prioritise features?

Start with the goal for the period, then estimate each idea's reach, impact on that goal, confidence and effort, for example with RICE. Then adjust for dependencies, risk, compliance and strategic bets, and share the reasoning with stakeholders so the decision is transparent.

**Q:** Explain RICE.

Reach is how many users are affected per period, Impact is how much each is affected on a fixed scale, Confidence discounts uncertain estimates, and Effort is person-months. Score = Reach x Impact x Confidence / Effort. It is a tool for structured discussion, not a substitute for judgement.

**Q:** When would you use MoSCoW instead of RICE?

When the date is fixed and scope has to flex, such as a launch tied to a season or regulation. MoSCoW decides what goes in this release; RICE ranks ideas competing for the same capacity over time.

**Q:** Explain the Kano model with an example.

It groups features by how satisfaction responds: basics cause anger if missing but no delight if present, performance features satisfy more as they improve, and delighters please when present but are not missed. OTP autofill started as a delighter and is now a basic, showing that delighters decay over time.

**Q:** A senior sales leader demands a feature for one big client. How do you respond?

Understand the client's underlying problem and the business at stake, then compare it with the current priorities using the same criteria as everything else. If it does not make the cut, explain the trade-off openly and offer a workaround, a smaller version or a date for reconsideration. If it does, explain what moves out.

**Q:** What makes a good roadmap?

It is tied to outcomes, not just features, shows confidence honestly (committed now, likely next, directional later), and is tailored to its audience. It is reviewed regularly and changes when new evidence arrives.

**Q:** Two ideas have the same RICE score. How do you choose?

Look at what the score hides: dependencies, cost of delay, risk, strategic fit and how confident the estimates really are. I might pick the one that unlocks future work or run a cheap experiment to raise confidence on the uncertain one.

## Further reading

- [Intercom: RICE, simple prioritization for product managers](https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers/)
- [MoSCoW method on Wikipedia](https://en.wikipedia.org/wiki/MoSCoW_method)
- [Kano model on Wikipedia](https://en.wikipedia.org/wiki/Kano_model)
