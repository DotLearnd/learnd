---
title: Discovery and scoping with customers
summary: How to run discovery with a customer, find the real problem behind a request, define success, scope a first version, write a short plan and handle changing requirements.
level: intermediate
minutes: 13
---
The most expensive mistake an FDE can make is building the wrong thing well. Customers describe solutions ("we need a dashboard") when what they have is a problem ("we don't know which shipments will be late until the customer calls"). **Discovery** is how you find the real problem, and **scoping** is how you turn it into something small enough to deliver and important enough to matter. Interviewers test this with case questions, so practising a structure pays off.

## Step 1: understand the goal

Start with the business, not the technology. Good questions:

- What are you trying to change, and why now?
- How do you do this today? Walk me through the last time it happened.
- Who does the work, and who cares about the result?
- What does it cost when it goes wrong: money, time, risk, customer anger?
- If this worked perfectly, what would be different in three months?

Ask about **the last real example** rather than the general case. "Tell me about the last late shipment" gives you facts, names and systems; "how do late shipments work?" gives you the official process, which is often not what really happens.

## Step 2: map people and systems

Write down who is involved and what each person needs:

| Who | What they care about |
| --- | --- |
| Sponsor (for example VP Operations) | Measurable result, timeline, risk |
| Daily users (dispatchers) | Saves time, doesn't add clicks |
| IT and security | Access, data handling, approvals |
| Data owners | Where the data lives and how good it is |

Then map the systems: where the data is, how you can access it (API, database export, files), how fresh it is, and who must approve access. Access approvals can take weeks, so ask about them in the first meeting.

## Step 3: find the real problem

Use **"why" questions** to move from the request to the need.

> "We need a dashboard of all shipments."
> Why? "So the team can see which ones are at risk."
> Why does that matter? "Because we only find out about delays when the customer complains."
> What would you do with earlier warning? "Call the customer first and rebook the carrier."

The real need is early warning on at-risk shipments with a next action, not a dashboard. That might be a daily list of at-risk shipments sent to dispatchers with a reason for each, which is simpler to build and more useful.

## Step 4: define success

Agree **measurable** success criteria before building:

- **Outcome metric**: share of late shipments where the customer was contacted before the due date, from 10% to 60%.
- **Usage metric**: dispatchers open the list on at least four days a week.
- **Quality metric**: at least 70% of shipments flagged as at risk really end up late.
- **Guardrail**: no extra time spent per shipment on the ones that aren't flagged.

Write down the current baseline too. Without a baseline, you can't show improvement.

## Step 5: scope the first version

Choose the smallest slice that proves value end to end: one region, one team, one workflow. A useful tool for scoping is to sort ideas:

- **Must have for the pilot**: data feed for one region, a simple risk rule or model, a daily list to dispatchers.
- **Nice to have later**: other regions, automatic carrier rebooking, a full dashboard.
- **Out of scope**: replacing the transport management system.

Fake what you can for a pilot. A daily CSV email or a simple page may be enough to prove the value before building a polished interface.

## Step 6: write a one-page plan

```text
Goal: warn dispatchers about likely late shipments early enough to act.
Success: 60% of late shipments contacted before due date in the pilot region (today 10%).
Pilot scope: North region, 6 dispatchers, 4 weeks.
Data: shipment API (read-only), carrier tracking feed; access request sent to IT on Mon.
Plan: wk1 access + data checks; wk2 first risk list; wk3 daily use + feedback; wk4 results review.
Risks: tracking feed quality unknown; IT approval timing.
Decisions needed: who owns the list after the pilot.
```

Share it, get the sponsor to agree, and come back to it at each check-in. It protects you when someone asks for a new feature mid-pilot: you can discuss what it would replace.

## Handling change

Requirements will change once people see a working version, which is a good sign that they're engaged. Handle it calmly:

1. **Listen for the reason**: is it a new need, or did the first version miss the real problem?
2. **Make the trade-off visible**: "We can add the South region, which pushes the results review by two weeks. Or we finish the pilot first and add it in phase two."
3. **Get the decision from the right person**, usually the sponsor, and write it down.

## Saying no well

Sometimes the right answer is no: the request is unsafe, out of scope, or something the product shouldn't do. Say no with a reason and an alternative: "We can't write to the billing system during the pilot because it needs a change approval. We can produce a reviewed file that your team imports, which gets you the same result this month."

## A case question walkthrough

**"A hospital wants to use our AI platform to reduce the time nurses spend on discharge paperwork. How would you start?"**

1. **Clarify the goal**: how long it takes now, which parts take longest, what errors cost.
2. **Map people and systems**: nurses, doctors, compliance; the electronic health record, document templates; privacy rules and approvals for patient data.
3. **Find the real problem**: maybe most time goes into copying data between three screens, not writing text.
4. **Define success**: minutes per discharge, error rate, nurse satisfaction, no privacy incidents.
5. **Scope a pilot**: one ward, a draft summary generated from existing record fields, always reviewed by a nurse before use.
6. **Name risks**: patient data handling, accuracy, adoption, integration access.
7. **Plan check-ins** and how you'd decide whether to expand.

Interviewers care more about this structure and your questions than about the exact solution.

## Interview questions

1. **A customer says "we need a dashboard". What do you do?** Ask what decision the dashboard would support and what happens today; find the underlying need, which may be a simpler alert or list.
2. **How do you define success for a pilot?** An outcome metric with a baseline, a usage metric, a quality metric and a guardrail, agreed with the sponsor before building.
3. **The customer adds new requirements halfway through. How do you handle it?** Understand why, show the trade-off in time or scope, get a decision from the sponsor and update the plan.
4. **What's the first thing you'd ask IT?** How to get data access and what approvals it needs, since that often sets the timeline.
5. **How small should a pilot be?** The smallest slice that delivers end-to-end value to real users, so you learn fast and can show results.

## Further reading

- [The Mom Test summary](https://www.momtestbook.com/), on asking questions that get honest answers from customers.
- [Shape Up by Basecamp](https://basecamp.com/shapeup), for fixed-time, variable-scope planning.
- [Atlassian guide to writing requirements](https://www.atlassian.com/agile/product-management/requirements).
