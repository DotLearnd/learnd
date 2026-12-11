---
title: Execution - PRDs, user stories, agile and working with engineering
summary: How PMs and TPMs turn an idea into shipped software - writing a PRD, user stories with acceptance criteria, Scrum and Kanban in practice, managing stakeholders, resolving conflicts, and handling a deadline that is about to slip.
level: intermediate
minutes: 15
---
Product sense decides what to build; execution gets it built and shipped. Execution questions are where interviewers check whether you have worked with real engineering teams: "Walk me through a PRD you wrote", "What makes a good user story?", "Your launch is going to slip by two weeks. What do you do?" After this article you can answer them with concrete structure and examples.

## The PRD

A **product requirements document (PRD)** explains what problem we are solving, for whom, what success looks like and what is in scope. It is not a specification of every button; it is the shared source of truth that lets engineering, design, QA, analytics and business teams make consistent decisions without asking the PM every hour.

A practical PRD outline, using a feature for a food delivery app, "Scheduled lunch delivery":

1. **Problem and context**: office users at lunch peak face unpredictable delivery times; late lunches lead to churn to the office canteen. Include the evidence (late-delivery rate at 12 to 2 p.m., user interview quotes).
2. **Goals and non-goals**: Goal: increase weekday lunch orders per office user. Non-goals: dinner scheduling, group ordering (explicitly out, to stop scope creep).
3. **Users and use cases**: who, in what situation.
4. **Success metrics**: primary metric, targets, guardrails, how they will be measured, and the analytics events needed.
5. **Requirements**: user stories with acceptance criteria, prioritised (must, should, could). Include edge cases: restaurant cancels a scheduled order; user changes address; payment fails at 11 a.m.
6. **User experience**: links to designs and flows.
7. **Non-functional requirements**: latency, availability, scale, security, accessibility, localisation.
8. **Dependencies and risks**: restaurant-side app changes, dispatch system, legal review of the late-delivery credit.
9. **Rollout plan**: pilot cities, feature flags, experiment design, support and marketing readiness.
10. **Open questions**, with owners and dates.

> **Tip:** write the PRD with engineers, not for them. Share an early draft focused on the problem and goals, and let engineering and design shape the solution. A PRD that arrives "finished" gets far less ownership.

## User stories and acceptance criteria

A **user story** describes a small piece of value from a user's point of view:

> As an office user, I want to schedule my lunch order for a fixed slot, so that it arrives before my 1 p.m. meeting.

The three parts carry weight: **who** (keeps the user in mind), **what** (the capability, not the implementation), **why** (lets the team find a better way to deliver the same value).

Good stories follow **INVEST**: Independent, Negotiable, Valuable, Estimable, Small (fits in a sprint) and Testable. A story that takes the whole team six weeks is an **epic** and should be split, for example by workflow step (schedule, modify, cancel), by user type, or by happy path first and edge cases next.

**Acceptance criteria** make a story testable: the conditions that must be true for it to be accepted. Many teams write them in **Given / When / Then** form, which QA can turn directly into test cases:

```text
Story: Schedule a lunch order

Scenario: Order placed before the cut-off
  Given it is 10:40 on a weekday
  And the restaurant supports scheduled lunch
  When I choose the 12:45 to 1:00 slot and pay
  Then my order is confirmed for that slot
  And I receive a confirmation notification

Scenario: Order attempted after the cut-off
  Given it is 11:05 on a weekday
  When I open the slot picker
  Then the 12:45 slot is shown as unavailable
  And the earliest available slot is suggested

Scenario: Restaurant cancels a scheduled order
  Given my scheduled order is confirmed
  When the restaurant cancels it before 12:00
  Then I am notified within 1 minute
  And I am offered a full refund or an alternative restaurant
```

Separately, the team keeps a **Definition of Done** that applies to every story: code reviewed, tests written and passing, analytics events firing, accessible, documented, deployed behind a flag. Acceptance criteria are specific to a story; the Definition of Done is shared by all.

## Agile, Scrum and Kanban

**Agile** is a set of values from the 2001 Agile Manifesto: deliver working software in small increments, collaborate closely with customers, and respond to change rather than follow a fixed plan. Scrum and Kanban are two popular ways of putting it into practice.

### Scrum

Scrum, as described in the Scrum Guide (last revised in 2020), organises work into **sprints** of fixed length, one month or less, often two weeks.

- **Accountabilities**: the **Product Owner** maximises the value of the product and orders the backlog (often the PM); the **Scrum Master** helps the team work effectively and removes impediments; the **Developers** (everyone building the increment, including QA and design) plan and do the work.
- **Events**: **Sprint Planning** (what and how, producing a Sprint Goal), the **Daily Scrum** (15 minutes, inspect progress towards the Sprint Goal), the **Sprint Review** (show the increment to stakeholders and adapt the backlog), and the **Sprint Retrospective** (improve how the team works).
- **Artefacts**: the **Product Backlog** (with a Product Goal), the **Sprint Backlog** (with the Sprint Goal), and the **Increment** (usable work meeting the Definition of Done).

**Velocity** (story points completed per sprint) helps a team forecast its own capacity. It is not a productivity score and comparing it across teams is meaningless, because each team calibrates points differently.

### Kanban

Kanban focuses on continuous flow rather than fixed iterations. Work items move across a board (To do, In progress, Review, Testing, Done), and each column has a **work-in-progress (WIP) limit**. When "Testing" is full, developers stop starting new work and help finish what is there. Limiting WIP sounds slow but reduces context switching and exposes bottlenecks.

Kanban metrics: **lead time** (from request to delivery), **cycle time** (from work started to delivery), and **throughput** (items finished per week).

| | Scrum | Kanban |
|---|---|---|
| Cadence | Fixed sprints | Continuous flow |
| Commitment | Sprint Goal per sprint | WIP limits |
| Roles | Product Owner, Scrum Master, Developers | No required roles |
| Change mid-cycle | Avoided within a sprint | Allowed any time |
| Fits | Product feature teams | Support, operations, platform teams with unpredictable incoming work |

Many teams use a hybrid ("Scrumban"). In interviews, say what you would choose and why, not that one is always right.

## Stakeholder management

Stakeholders are everyone who affects or is affected by the work: engineering, design, QA, data, marketing, sales, support, legal, finance, leadership, partners.

- **Map them.** A **power-interest grid** helps: high power and high interest (manage closely, involve in decisions), high power and low interest (keep satisfied, brief summaries), low power and high interest (keep informed), low power and low interest (monitor).
- **Clarify decision rights** with **RACI**: who is Responsible for doing the work, who is Accountable (one person) for the outcome, who must be Consulted, and who should be Informed. Confusion over who decides causes more delay than any technical problem.
- **Communicate on a rhythm**: a weekly written status with a clear status colour (on track, at risk, off track), progress against milestones, top risks with owners, and decisions needed. Bad news should never be a surprise in a status report; tell the key people first, directly.

## Handling conflict

Conflict is normal and often useful: design wants a richer experience, engineering wants a simpler architecture, sales wants a feature for one big client.

A reliable approach:

1. **Get to the underlying interests.** Engineering's "this will take three months" may really mean "the old notification service cannot handle it". Interests are often compatible even when positions are not.
2. **Go back to shared goals and data.** Which option better serves the metric we agreed on? Can a quick experiment or prototype settle it?
3. **Generate options**, such as a phased approach: a simpler first version now, the richer version next quarter.
4. **Decide clearly, with the right decision-maker**, and record why.
5. **Disagree and commit**: once decided, everyone supports the decision, and the person who disagreed is not punished for having said so.

In interviews, describe a real situation with the STAR structure (situation, task, action, result), and show that you listened and kept the relationship intact.

## When a deadline is about to slip

Scenario: a launch is planned for 15 March, tied to a marketing campaign. On 20 February, the engineering lead tells you the bank integration is harder than expected and the team is about two weeks behind.

```seq
title: Handling a slipping deadline
actors: Eng lead, TPM, PM, Marketing, Leadership
Eng lead -> TPM: bank integration is two weeks behind
note: Surfacing it early is a gift. Thank them, do not blame.
TPM -> Eng lead: what exactly is late, how sure are we, what would help?
TPM -> PM: options: cut scope, move date, add help, phase the launch
PM -> TPM: launch without card refunds; refunds via support for 3 weeks
TPM -> Marketing: same date, adjusted messaging
TPM -> Leadership: status at risk, decision taken, residual risk
note: One clear message with options and a recommendation, not just bad news.
```

The levers are the classic trade-off between **scope, time and resources** (with quality as the thing you should not quietly sacrifice):

- **Cut or phase scope**: launch the core flow on time; ship the remaining piece in a follow-up. Often the best option, if the core is still valuable.
- **Move the date**: honest and sometimes right, especially if the date is internal. Costs trust if it happens repeatedly.
- **Add resources**: helps only if the work can be split and the new people know the code. Adding people to a late project can make it later (Brooks's law), because of ramp-up and coordination costs.
- **Reduce risk elsewhere**: remove other commitments from the team, unblock dependencies, get a faster decision from another team.

Then communicate: tell the affected people early, bring options with a recommendation, record the decision, and update the plan. Afterwards, run a blameless retrospective: why was the risk not visible earlier, and what will catch it next time (for example, a spike on third-party integrations before committing a date)?

> **Common mistake:** hiding a slip and hoping the team catches up. Late projects rarely catch up without a change in scope, and the later the news arrives, the fewer options remain.

## Interview questions

**Q:** What goes into a PRD?

The problem and evidence, goals and non-goals, target users and use cases, success metrics with guardrails, prioritised requirements with acceptance criteria and edge cases, links to designs, non-functional requirements, dependencies and risks, rollout plan and open questions. It should explain why and what, leaving engineering room to decide how.

**Q:** What makes a good user story?

It describes who, what and why from the user's perspective and follows INVEST: independent, negotiable, valuable, estimable, small and testable. It has clear acceptance criteria, often in Given/When/Then form, so everyone agrees on when it is done.

**Q:** What is the difference between acceptance criteria and the Definition of Done?

Acceptance criteria are specific to one story and describe the behaviour that must work. The Definition of Done is a shared checklist for every story, such as code reviewed, tests passing, analytics added and deployed behind a flag.

**Q:** Scrum or Kanban: which would you use?

Scrum suits feature teams that can plan in fixed sprints and benefit from regular review and retrospectives. Kanban suits teams with unpredictable incoming work, such as support or platform teams, because it allows change any time and controls flow with WIP limits. Many teams blend the two.

**Q:** Your launch will slip by two weeks. What do you do?

Understand exactly what is late and why, then lay out options: phase or cut scope, move the date, add help where it actually helps, or remove other work from the team. Bring a recommendation to the decision-maker early, communicate the decision to everyone affected, and run a retrospective so the risk is caught earlier next time.

**Q:** Engineering and design disagree about a feature. How do you resolve it?

Find the interests behind each position, return to the shared goal and any data, and look for options such as a phased approach or a quick prototype test. Make sure the right person decides, record the reasoning, and ask everyone to disagree and commit.

**Q:** Why is velocity not a good productivity metric?

Story points are a team's own relative scale, so velocity cannot be compared across teams, and using it as a target encourages inflating estimates. It is useful only for a team to forecast its own capacity.

## Further reading

- [The Scrum Guide](https://scrumguides.org/scrum-guide.html)
- [Atlassian: User stories with examples and a template](https://www.atlassian.com/agile/project-management/user-stories)
- [Atlassian: Kanban](https://www.atlassian.com/agile/kanban)
- [INVEST (mnemonic) on Wikipedia](https://en.wikipedia.org/wiki/INVEST_%28mnemonic%29)
