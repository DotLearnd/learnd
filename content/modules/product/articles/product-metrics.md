---
title: Metrics for product managers - north star, funnels, retention and A/B tests
summary: How to choose a north-star metric, use the AARRR funnel, read retention cohorts and engagement ratios, diagnose a sudden metric drop step by step, and run an A/B test without fooling yourself.
level: intermediate
minutes: 15
---
"Daily orders dropped 8% last week. What do you do?" and "What metrics would you track for this feature?" appear in nearly every PM, TPM and product analyst interview. After this article you can pick a north-star metric and defend it, map metrics onto a funnel, read a retention cohort table, work through a metric drop in a structured way, and explain the basics of an A/B test, including the traps.

## Good metrics and vanity metrics

A metric is useful if it helps you make a decision. **Total app downloads** always goes up and never tells you whether the product is getting better; that is a **vanity metric**. **Share of new users who complete a first order within 7 days** can go up or down, you can act on it, and it reflects value delivered; that is an **actionable** metric.

Properties of a good metric: it is tied to user value, it moves when the product changes (sensitive), it is hard to game, and it is clearly defined (what counts as "active"? which time zone does a "day" use?). Ratios and rates usually beat raw totals, because totals grow with the user base regardless of quality.

**Leading indicators** move early and predict a **lagging** outcome. Revenue and annual retention are lagging; "added a second payment method" or "completed 3 lessons in week one" can be leading indicators you can influence this sprint.

## The north-star metric

A **north-star metric** is the single number that best captures the value customers get from the product, and that, if it grows sustainably, drives the business. It aligns many teams on one direction.

Commonly cited examples: for a booking marketplace, nights booked; for a music app, time spent listening; for a messaging app, messages sent. For an exam-prep app, a sensible choice might be **weekly active learners who complete at least one practice test**, because a test attempt is when a learner actually gets value.

How to choose and defend one:

1. It reflects **customer value**, not just company revenue. (Revenue can go up while users get less value, for example by raising prices.)
2. It is a **leading indicator** of long-term revenue.
3. Teams can **influence** it.
4. It is **simple** enough that everyone remembers it.

A north star never stands alone. Each team has **input metrics** that drive it (for the exam app: new learner activation, content coverage, test completion rate) and the company keeps **guardrail metrics** that must not get worse (app crash rate, refund rate, support tickets).

## The AARRR funnel

Dave McClure's "pirate metrics" break the customer life cycle into five stages. Each stage has its own metrics and owners.

| Stage | Question | Example metrics for a food delivery app |
|---|---|---|
| **Acquisition** | How do people find us? | Installs by channel, cost per install |
| **Activation** | Do they have a good first experience? | Share of new users placing a first order within 7 days |
| **Retention** | Do they come back? | Share ordering again in weeks 2, 4, 8 |
| **Referral** | Do they tell others? | Invites sent, invited users who order |
| **Revenue** | Do we make money? | Orders per user per month, average order value, contribution margin per order |

The funnel tells you where the biggest leak is. If 1,000 people install and 150 place a first order, activation is the leak, and spending more on acquisition just pours water into a leaky bucket.

## Retention

Retention is usually the most important metric for a consumer product, because it shows whether people found lasting value. Measure it with **cohorts**: group users by the week they joined and track what share is still active in each later week.

| Joined | Users | Week 1 | Week 2 | Week 4 | Week 8 |
|---|---|---|---|---|---|
| 1 Sep | 10,000 | 42% | 31% | 24% | 21% |
| 8 Sep | 12,000 | 44% | 33% | 25% | 22% |
| 15 Sep | 15,000 | 38% | 27% | 20% | not yet |

Reading it:

- The curve **flattens** around 21-22% by week 8 for the early cohorts. A flattening curve means a core group found lasting value. A curve that keeps falling towards zero means no product-market fit for that group.
- The 15 Sep cohort is clearly worse at every age. Something changed for users who joined that week: a marketing campaign that brought lower-intent users, an onboarding change, or a bug. Cohorts expose this; an overall "active users" number would hide it under the larger older base.

Define "active" carefully and match it to the product's natural frequency. Weekly retention suits food delivery; a tax-filing app should look at year-over-year return.

**Churn** is the opposite: the share of users or subscribers lost in a period. Monthly churn of 5% means losing about 46% of subscribers over a year if nothing else changes (0.95 to the power 12 is about 0.54).

## Engagement

Engagement measures depth and frequency of use:

- **DAU, WAU, MAU**: daily, weekly and monthly active users.
- **DAU / MAU ratio ("stickiness")**: on average, what fraction of the month's users show up on a given day. 0.5 means a typical monthly user is active about 15 days a month. Messaging apps are very high; a travel booking app is naturally low, and that is fine.
- **Sessions per user, time spent, actions per session**: useful, but time spent is not always good; for a payments app, a shorter time to complete a payment is the goal.
- **Feature adoption**: share of active users who used a feature at least once in a period.

## Worked example: diagnosing a metric drop

**Question:** "Daily orders in our food delivery app dropped 8% last week compared with the week before. How would you investigate?"

Work from cheap, common explanations to expensive, rare ones.

```flow
title: Investigating a metric drop
Metric drop -> Is the data right?: tracking, pipeline, definition changes
Is the data right? -> Shape and timing: sudden or gradual, which day
Shape and timing -> Internal changes: releases, experiments, outages, pricing
Internal changes -> External factors: holidays, weather, competitor moves
External factors -> Segment it: platform, city, new vs repeat, app version
Segment it -> Funnel step: where users drop
Funnel step -> Hypothesis and fix: confirm, then act
note: Most real drops are explained by data issues, a release, or seasonality. Check those before inventing complex theories.
```

1. **Check the data is real.** Did an analytics SDK update change how events fire? Did someone change the definition of "order" (for example, excluding cancelled orders)? Is the pipeline delayed? Compare with an independent source, such as payments or the orders database.
2. **Understand the shape.** A sudden step on one day points to a release, an outage or an event. A gradual slide points to competition, seasonality or slowly worsening quality. Compare with the same week last year.
3. **Internal changes.** App releases, backend deploys, experiments that started, price or fee changes, marketing campaigns that ended, payment-provider issues.
4. **External factors.** Festivals and holidays (orders behave very differently around Diwali or exam season), heavy rain in a few cities, a big cricket match, a competitor's discount campaign, regulation.
5. **Segment.** Is the drop everywhere, or in one platform (Android only?), one app version, one city, new versus repeat users, one payment method, one restaurant category? A drop concentrated in Android version 7.3 in all cities screams "release bug".
6. **Locate the funnel step.** App opens to restaurant views to add-to-cart to checkout to payment success. If opens are flat but payment success fell, look at payments, not demand.
7. **Form a hypothesis, confirm it, and act**: roll back, fix, or, if it is external and temporary, monitor and explain.

Say this out loud with a concrete example: "Suppose segmentation shows the drop is only on Android version 7.3, at the payment step, starting the day it rolled out. I would check crash and error logs for the payment screen, pause the rollout, and fix or roll back. Then I would estimate lost orders and add an alert on payment success rate by app version."

## A/B testing basics

An **A/B test** (controlled experiment) randomly splits users into a **control** group (A, current experience) and a **treatment** group (B, the change), then compares a metric. Randomisation makes the groups alike in everything except the change, so a difference can be attributed to it.

The pieces:

- **Hypothesis**: "Showing delivery fee on the restaurant page, not only at checkout, will increase checkout completion because users will not be surprised by the fee."
- **Randomisation unit**: usually the user, not the session, so one person does not see both versions.
- **Primary metric** (checkout completion rate) and **guardrails** (average order value, support tickets, page latency).
- **Statistical significance**: the p-value is the probability of seeing a difference at least this large *if the change had no real effect*. Teams commonly use a 5% threshold. It is **not** the probability that the change works.
- **Power and sample size**: power (commonly 80%) is the chance of detecting a real effect of a chosen size, the **minimum detectable effect (MDE)**. Smaller effects need far more users. A handy approximation for 80% power and 5% significance is: users per group is about 16 x p(1 - p) / d squared, where p is the baseline rate and d the absolute change. With a 10% baseline conversion and d = 1 percentage point, that is 16 x 0.09 / 0.0001 = 14,400 users per group.
- **Duration**: decide sample size and duration up front, run whole weeks to cover weekday and weekend behaviour.

Traps interviewers like:

- **Peeking**: checking results daily and stopping as soon as p < 0.05 greatly inflates false positives. Fix the duration in advance, or use sequential methods designed for continuous monitoring.
- **Sample ratio mismatch (SRM)**: you planned 50/50 but got 52/48. Something is broken in assignment or logging, and the results cannot be trusted until it is explained.
- **Novelty and learning effects**: users click a new button because it is new; the effect fades. Look at the trend over time and at new versus existing users.
- **Network effects**: in a marketplace, treatment users can take delivery partners or inventory from control users, so the groups are not independent. Use geographic or time-based randomisation (switchback tests).
- **Multiple metrics**: test 20 metrics and one will look "significant" by chance. Name the primary metric before the test.
- **Statistically significant is not the same as important.** A 0.1% lift may be real and still not worth the complexity.

When you cannot A/B test (too few users, legal constraints, a pricing change that would be unfair to split), use before-and-after analysis with care, staged rollouts across cities, or matched comparison groups, and be honest about the weaker evidence.

## Interview questions

**Q:** What is a north-star metric and how would you choose one for a learning app?

It is the one metric that best captures the value users get and predicts long-term business success. For a learning app I would pick something like weekly active learners who complete a practice test, because that is when value is delivered, teams can influence it, and it leads revenue. I would pair it with input metrics and guardrails.

**Q:** What is the difference between a vanity metric and an actionable metric?

A vanity metric, such as total downloads, looks good and tends to only go up, but does not inform decisions. An actionable metric, such as first-week activation rate, can move up or down in response to product changes and tells you what to do next.

**Q:** How do you read a retention curve?

Plot the share of a cohort still active over time. A curve that flattens shows a core group found lasting value; one that keeps declining towards zero shows weak fit. Comparing cohorts reveals whether recent changes made retention better or worse.

**Q:** Orders dropped 8% week on week. How do you investigate?

First check whether the data is correct, then the timing and shape of the drop. Look for internal changes such as releases, experiments and outages, then external factors such as holidays and competitors. Segment by platform, version, city and user type, find the funnel step where users drop, then confirm a hypothesis and act.

**Q:** What is a p-value in an A/B test?

The probability of observing a difference at least as large as the one seen, assuming the change had no real effect. A small p-value means the result would be surprising under no effect. It is not the probability that the treatment is better.

**Q:** Why should you not stop an A/B test as soon as it becomes significant?

Repeatedly checking and stopping at the first significant result inflates the false positive rate well above the nominal 5%. Decide the sample size and duration before starting, or use a sequential testing method designed for continuous monitoring.

**Q:** What is sample ratio mismatch?

When the observed split between groups differs significantly from the planned split, such as 52/48 instead of 50/50. It signals a bug in assignment, redirection or logging, so the results should not be trusted until it is explained.

**Q:** What is DAU/MAU and when is a low value acceptable?

It is the average share of monthly users who are active on a given day, a measure of stickiness. A low value is fine for products with naturally infrequent use, such as travel booking or tax filing; compare against the product's natural frequency, not against messaging apps.

## Further reading

- [A/B testing on Wikipedia](https://en.wikipedia.org/wiki/A/B_testing)
- [Evan Miller: Sample size calculator for A/B tests](https://www.evanmiller.org/ab-testing/sample-size.html)
- [Cohort analysis on Wikipedia](https://en.wikipedia.org/wiki/Cohort_analysis)
