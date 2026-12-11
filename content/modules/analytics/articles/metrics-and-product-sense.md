---
title: Metrics and product sense
summary: Choose a north-star metric and its input metrics, protect against side effects with guardrails, and diagnose a sudden metric drop step by step, the way product analytics interviews expect.
level: intermediate
minutes: 14
---
"Orders dropped 8% yesterday. What would you do?" and "How would you measure the success of this feature?" are the two most common product sense questions for analysts, data scientists and product managers. They test structured thinking, not memorised answers. After this article you can pick a north-star metric and break it into input metrics, choose guardrails, and walk through a metric drop methodically.

## Why metrics need structure

A food delivery app can measure hundreds of things: app opens, searches, restaurant page views, cart additions, orders, delivery time, cancellations, ratings, revenue, discounts. If every team optimises its own favourite number, teams pull in different directions. The marketing team buys cheap installs that never order; the growth team pushes discounts that destroy margins.

A good metric system has three layers:

1. **One north-star metric** that captures the value the product delivers.
2. **Input metrics** that drive the north star and that teams can directly move.
3. **Guardrail metrics** that must not get worse while you push the others.

## The north-star metric

A **north-star metric** is the single number that best reflects the value customers get from the product, and that, if it grows, predicts long-term business success.

Good north stars share some properties:

- **Reflects customer value**, not just company revenue. If it rises, customers are getting more of what they came for.
- **Leading, not lagging.** It moves before revenue does, so teams can react.
- **Measurable and understandable** by everyone in the company.
- **Hard to game** without actually helping users.

Examples (illustrative; companies do not always publish their choices):

| Product | Plausible north star | Why not the obvious alternative? |
|---|---|---|
| Music streaming | Time spent listening per week | Installs say nothing about value |
| Food delivery | Orders delivered on time per week | Orders alone ignore a bad experience |
| Accommodation marketplace | Nights booked | Searches do not mean anyone stayed |
| Messaging app | Daily users who send a message | App opens include people who just read notifications |
| B2B SaaS tool | Weekly active teams | Sign-ups ignore whether teams adopted it |

Revenue is rarely a good north star on its own. It lags behind user behaviour, and it can be pushed up in ways that hurt users (price hikes, dark patterns) and later hurt the business.

> **Tip:** In an interview, justify your north star in one sentence that links user value to business value: "Orders delivered on time, because each one is a customer whose need we met, and repeat orders drive revenue."

## Input metrics and metric trees

A north star is too broad for any one team to own. Break it down into **input metrics**, the levers that multiply or add up to it. Writing this as a **metric tree** shows who owns which part.

```flow
title: Metric tree for a food delivery app
Weekly ordering users -> Weekly orders
Orders per ordering user -> Weekly orders
Weekly orders -> On-time delivered orders: x on-time rate
Active users -> Weekly ordering users: x conversion
New user activation -> Active users
Retained users -> Active users
Restaurant choice -> Orders per ordering user
Delivery time -> On-time delivered orders
note: Each leaf is a lever a team can move; the root is the north star.
```

The tree is a decomposition: on-time orders = active users × conversion to ordering × orders per ordering user × on-time rate. Decompositions like this are also the backbone of diagnosing drops, as you will see below.

Good input metrics are **actionable** (a team can change them within weeks), **sensitive** (they move enough to detect in an experiment), and **causally linked** to the north star (validated by data or experiments, not just assumed).

## Guardrail metrics

Pushing one number often harms another. **Guardrail metrics** are the ones you watch to catch damage. They are not goals; they are limits.

Typical guardrails:

- **User experience**: app crash rate, page load time, latency, error rate.
- **Trust and quality**: cancellations, refunds, complaints, unsubscribes, app uninstalls, one-star ratings.
- **Business health**: revenue per order, discount cost, contribution margin.
- **Ecosystem**: for marketplaces, the other side (delivery partner earnings, restaurant wait times).

In an A/B test, a change wins only if the primary metric improves *and* no guardrail degrades beyond an agreed threshold. A new recommendation feed that lifts clicks by 5% but raises app load time by 800 ms should not ship as is.

Guardrails exist because of **Goodhart's law**: when a measure becomes a target, it ceases to be a good measure. Reward support agents for short call times and they hang up early; set a guardrail on repeat contacts and that shortcut shows up immediately.

## Measuring the success of a feature

When asked "how would you measure the success of feature X?", work from the goal to the metric, not the other way round.

1. **Clarify the feature and its goal.** Why was it built, for which users? "Scheduled orders" in a food app might aim to capture planned meals like office lunches.
2. **Map the user journey**: discover the feature, try it, use it again.
3. **Pick metrics for each stage**:
   - Adoption: % of eligible users who schedule an order in their first two weeks.
   - Engagement: scheduled orders per adopter per week.
   - Retention: % of adopters who schedule again within 30 days.
   - Impact on the north star: incremental orders, not orders moved from on-demand to scheduled (cannibalisation).
4. **Add guardrails**: on-time rate for scheduled orders, cancellations, delivery partner idle time.
5. **Say how you would attribute causation**: an A/B test or a staged rollout, because users who choose the feature are different from those who do not.

Google's **HEART** framework (Happiness, Engagement, Adoption, Retention, Task success) is a handy checklist for user-facing features. The **AARRR** "pirate metrics" (Acquisition, Activation, Retention, Referral, Revenue) are a common way to organise a growth funnel. Use them as checklists, not as answers by themselves.

## Diagnosing a metric drop

"Daily orders dropped 8% yesterday compared with the day before. Investigate." Interviewers want a calm, ordered process. Here is one that works.

### Step 1: Clarify and size the drop

- Exactly how is the metric defined, and in which time zone?
- 8% compared with what? Day-over-day comparisons are noisy. Compare with the same weekday last week and the same period last year. A Sunday versus Saturday dip may be normal.
- Is it sudden (one day) or gradual (weeks)? Sudden drops point to releases, outages or data problems; gradual ones point to competition, seasonality or product decay.
- Is it outside the normal range of variation? A drop within the usual weekly noise may not need an investigation at all.

### Step 2: Rule out data problems

Before analysing users, check the measurement. A large share of real-world "drops" are tracking bugs.

- Did a new app version change or break event logging?
- Did a pipeline job fail or load partial data?
- Do independent sources agree? Compare app events with the orders database or the payments ledger.

### Step 3: Segment

Split the metric by every dimension that could localise the problem:

- Platform and app version (Android 7.4 only?)
- Geography (one city, one state?)
- New versus returning users
- Acquisition channel, payment method, restaurant category
- Hour of day (did it start at a specific time?)

If the drop is concentrated in one segment, the cause usually is too. If it is spread evenly everywhere, look for something global: an outage, a holiday, a price change, a data issue.

### Step 4: Decompose the metric

Use the metric tree. Orders = sessions × conversion to order. Did fewer people open the app (traffic problem, maybe marketing or notifications), or did the same people convert less (product problem: search, menu, checkout, payments)? Then go one level deeper along the funnel to find the step that broke.

### Step 5: Check internal and external events

- **Internal**: releases, experiments started or stopped, pricing or fee changes, discount campaigns ending, notification changes, restaurant onboarding issues, payment gateway incidents.
- **External**: festivals and holidays, cricket matches, heavy rain, a competitor's big sale, news, a regulation, an app store or OS update.

### Step 6: Form a hypothesis, test it, recommend

State the most likely cause, the evidence for it, and how you would confirm it (an analysis, a rollback, a quick experiment). Then recommend an action and say what you would monitor afterwards.

A good summary sounds like: "The drop is almost entirely Android users on the latest version, starting at the 11 AM release, at the payment step. Payment success rate fell from 96% to 81% for UPI on that version. I suggest rolling back the payment SDK update and adding payment success rate as a release guardrail."

> **Common mistake:** Jumping to a favourite cause ("it must be a competitor") before checking the data and segmenting. Interviewers deliberately give vague prompts to see whether you clarify first.

## Interview questions

**Q:** What would you choose as the north-star metric for a food delivery app, and why?

Weekly orders delivered successfully and on time, because each one means a customer got what they needed, it predicts repeat ordering and revenue, and it captures both demand and fulfilment quality. Plain order count would ignore late or cancelled deliveries, and revenue lags and can be gamed with fees.

**Q:** What is a guardrail metric? Give examples.

A metric that should not get worse while you optimise the primary metric, used as a constraint rather than a goal. Examples are crash rate, latency, cancellations, unsubscribes and margin. A change that lifts the primary metric but breaks a guardrail should not ship without discussion.

**Q:** Sign-ups rose 20% after a campaign, but revenue did not change. What would you look at?

Activation and retention of the new cohort compared with earlier cohorts, conversion to first purchase, and acquisition channel quality. The campaign may have attracted low-intent users or incentive seekers. I would also check whether existing users' revenue declined at the same time, masking new revenue.

**Q:** Weekly active users dropped 5% this week. Walk me through your investigation.

Clarify the definition and compare against the same week last year and the normal range. Rule out tracking or pipeline problems, then segment by platform, version, region, new versus returning users and channel. Decompose into new, retained and resurrected users, check releases, experiments and external events, then state a hypothesis with evidence and a next step.

**Q:** How would you measure the success of a new "reorder" button?

The goal is faster repeat orders. I would track adoption (share of repeat orders using the button), time from app open to order, repeat order frequency, and incremental orders measured through an A/B test so I do not just count orders that would have happened anyway. Guardrails: basket size and cancellation rate.

**Q:** What is Goodhart's law and why does it matter for metrics?

When a measure becomes a target, people find ways to move the number without the underlying value, so it stops being a good measure. It is why we pair goal metrics with guardrails and prefer north stars that are hard to game.

**Q:** A metric dropped but only in one city. What does that suggest?

The cause is probably local: a city-specific outage, weather, a local holiday or event, a competitor promotion, a regulation, or supply problems such as fewer delivery partners or restaurants. A global cause, like a release or tracking bug, would usually show up everywhere.

## Further reading

- [Wikipedia: Goodhart's law](https://en.wikipedia.org/wiki/Goodhart%27s_law)
- [Google Research: the HEART framework paper](https://research.google/pubs/measuring-the-user-experience-on-a-large-scale-user-centered-metrics-for-web-applications/)
- [Amplitude: the North Star Playbook](https://amplitude.com/books/north-star)
