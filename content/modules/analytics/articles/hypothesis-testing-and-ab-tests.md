---
title: Hypothesis testing and A/B tests
summary: Null and alternative hypotheses, what a p-value really means, type I and II errors, power and sample size, t-tests and chi-square tests, and the pitfalls that ruin real experiments.
level: intermediate
minutes: 16
---
A product team changes the "Buy now" button and conversion goes from 10.0% to 10.8%. Is the new button better, or is this noise? Hypothesis testing answers that question, and A/B tests are how product companies apply it every day. After this article you can set up hypotheses, interpret a p-value correctly, explain type I and II errors and power, estimate a sample size, pick the right test, and spot the mistakes that make experiment results wrong.

## The logic of a hypothesis test

A hypothesis test is a structured argument by contradiction.

1. Assume nothing changed. This is the **null hypothesis (H₀)**: the new button has the same conversion rate as the old one.
2. State what you are looking for, the **alternative hypothesis (H₁)**: the rates differ (two-sided) or the new one is higher (one-sided). Two-sided is the safe default in product experiments, because a change can also hurt.
3. Compute a **test statistic** from the data, a number that measures how far the result is from what H₀ predicts, in units of its expected noise.
4. Ask: if H₀ were true, how surprising is a result at least this extreme? That probability is the **p-value**.
5. If the p-value is below a threshold set in advance, the **significance level α** (often 0.05), reject H₀. Otherwise, you **fail to reject** it.

"Fail to reject" is deliberate wording. Not finding evidence of a difference is not evidence that there is no difference; the test may simply have been too small.

## A worked example

Control: 10,000 users, 1,000 conversions (10.0%). Treatment: 10,000 users, 1,080 conversions (10.8%). The observed difference is 0.8 percentage points.

For two proportions we use a **z-test**. Under H₀ both groups share one rate, estimated by pooling: 2,080 / 20,000 = 0.104. The standard error of the difference is

√(0.104 × 0.896 × (1/10,000 + 1/10,000)) ≈ 0.00432.

z = 0.008 / 0.00432 ≈ 1.85. For a two-sided test, the p-value is about **0.064**.

Since 0.064 > 0.05, we do not reject H₀. A 95% confidence interval for the lift is roughly −0.05 to +1.65 percentage points: it includes zero, which says the same thing. The new button might be better, but this experiment cannot tell yet.

## What a p-value is and is not

The p-value is **the probability of seeing data at least as extreme as yours, assuming the null hypothesis is true**.

It is **not**:

- the probability that H₀ is true,
- the probability that the result is due to chance,
- a measure of how big or important the effect is.

A tiny, useless effect can have p = 0.0001 with millions of users, and a large, valuable effect can have p = 0.2 in a small test. Always report the **effect size with a confidence interval** alongside the p-value, and judge practical significance separately: is a 0.1% lift worth the engineering cost?

> **Common mistake:** Saying "p = 0.03 means there is a 97% chance the treatment works". The p-value assumes H₀ is true; it cannot also tell you the probability that H₀ is true.

## Type I and type II errors, and power

Two ways to be wrong:

| | H₀ actually true (no effect) | H₀ actually false (real effect) |
|---|---|---|
| Reject H₀ | **Type I error** (false positive), probability α | Correct: detected the effect |
| Fail to reject H₀ | Correct | **Type II error** (false negative), probability β |

- **α** is the false positive rate you accept, usually 5%. Ship a useless change 1 time in 20 when there is truly no effect.
- **β** is the false negative rate, often set to 20%.
- **Power = 1 − β**, usually 80%: the probability of detecting an effect *if* it is as large as the one you designed for.

Power depends on four things: the size of the effect, the noise (variance) in the metric, the sample size, and α. Bigger effects, less noise, more users and a looser α all raise power.

## Sample size and the minimum detectable effect

Before running a test, decide the **minimum detectable effect (MDE)**: the smallest lift worth detecting. Then compute how many users you need.

For comparing two proportions, the sample size per group is approximately

n ≈ (z₁₋α/₂ + z₁₋β)² × [p₁(1 − p₁) + p₂(1 − p₂)] / (p₂ − p₁)²

With α = 0.05 (z = 1.96) and power 80% (z = 0.84), the first factor is about 7.85.

Baseline 10%, MDE of 1 percentage point (10% to 11%):

n ≈ 7.85 × (0.09 + 0.0979) / 0.0001 ≈ **14,750 users per group**.

Our example had only 10,000 per group, so it was underpowered for a lift that size. Note the squared MDE in the denominator: halving the MDE to 0.5 points needs about four times the users. This is why small companies cannot detect small effects, and why choosing a sensitive, low-variance metric matters.

A related shortcut you may hear: n ≈ 16σ² / δ² per group, for α = 0.05 and 80% power, where σ² is the metric's variance and δ the MDE.

## Choosing the test

| Data | Question | Common test |
|---|---|---|
| Two proportions (converted or not) | Do conversion rates differ? | Two-proportion z-test, or chi-square test on a 2 × 2 table |
| Two means (revenue per user, time spent) | Do averages differ? | Two-sample t-test, preferably Welch's (does not assume equal variances) |
| Counts across several categories | Is the distribution the same in both groups? | Chi-square test of independence |
| Same users measured twice | Did the change help each user? | Paired t-test |
| Very skewed data, small samples | Do the distributions differ? | Mann-Whitney U (rank-based) |

For a 2 × 2 table, the chi-square test without continuity correction gives the same p-value as the two-sided z-test. With large samples, the CLT makes t-tests reliable even for skewed metrics like revenue, but heavy outliers can still swamp the signal; capping extreme values is common practice.

```python
import numpy as np
from scipy import stats
from statsmodels.stats.proportion import proportions_ztest

z, p = proportions_ztest(count=[1080, 1000], nobs=[10000, 10000])
print(round(z, 2), round(p, 3))                      # about 1.85 and 0.064

table = np.array([[1080, 8920], [1000, 9000]])       # converted, not converted
chi2, p_chi, dof, expected = stats.chi2_contingency(table, correction=False)
print(round(p_chi, 3))                               # same p-value as the z-test

rev_control = np.random.default_rng(1).exponential(200, 5000)
rev_treat = np.random.default_rng(2).exponential(210, 5000)
t, p_t = stats.ttest_ind(rev_treat, rev_control, equal_var=False)   # Welch's t-test
print(round(t, 2), round(p_t, 3))
```

## The life of an experiment

```flow
title: A/B test lifecycle
Hypothesis -> Choose metrics: primary, guardrails
Choose metrics -> Sample size: MDE, alpha, power
Sample size -> Randomise users: fixed split, fixed duration
Randomise users -> Run full weeks: no peeking at p-values
Run full weeks -> Sanity checks: sample ratio, data quality
Sanity checks -> Analyse: effect size and confidence interval
Analyse -> Decide: ship, iterate or drop
Decide -> Hypothesis: learnings feed the next test
```

Write the hypothesis, primary metric, guardrail metrics, MDE, sample size and duration down **before** the test starts. Deciding these afterwards invites choosing whatever looks good.

## Pitfalls that ruin experiments

**Peeking.** Checking the p-value every day and stopping as soon as it dips below 0.05 inflates the false positive rate far above 5%, because random fluctuations cross the line at some point. Fix the sample size in advance and analyse once, or use a method designed for continuous monitoring (sequential testing, which many experimentation platforms offer).

**Novelty and primacy effects.** Users click a shiny new feature because it is new, and the lift fades after a week (novelty). Or experienced users resist a change at first and come around later (primacy). Run for at least one or two full weeks, and compare the effect for new users versus existing users, or plot the lift over time.

**Too short, or not whole weeks.** Behaviour differs between weekdays and weekends, and around paydays and festivals such as Diwali sales. Run whole weekly cycles and avoid unusual periods unless they are what you are testing.

**Sample ratio mismatch (SRM).** You planned a 50/50 split but got 50,000 versus 48,500 users. A chi-square test on the counts says this is very unlikely by chance. Something is broken (a redirect losing users, a bot filter, a crash in one variant), and the results cannot be trusted until it is fixed.

**Multiple comparisons.** Test 20 metrics or 20 segments at α = 0.05 and you expect one false positive even if nothing changed. Name one primary metric in advance, treat the rest as exploratory, and correct (for example Bonferroni: divide α by the number of tests) when you must make several claims.

**Wrong unit of analysis.** If you randomise by user but analyse per page view, the views from one user are correlated, and the standard errors are too small. Analyse at the level you randomised, or use methods that account for clustering.

**Interference.** On marketplaces and social apps, treated users affect control users: a pricing test for riders changes driver supply for everyone. Use cluster randomisation (by city or time slot) or switchback designs.

**Statistically but not practically significant.** With huge samples, trivial effects become "significant". Decide in advance what lift is worth shipping.

## Interview questions

**Q:** Explain a p-value to a product manager.

If the change truly made no difference, the p-value is how often we would see a gap this large or larger just from random variation. A small value, like under 5%, means the result would be unusual under no effect, so we treat it as evidence of a real effect. It is not the probability that the change works, and it says nothing about how big the effect is.

**Q:** What are type I and type II errors in an A/B test?

A type I error is shipping a change that has no real effect, a false positive, controlled by α. A type II error is missing a real effect, a false negative, with probability β. Power, 1 − β, is the chance of detecting an effect of the size we designed for.

**Q:** How do you decide how long to run an experiment?

Calculate the sample size from the baseline rate, the minimum detectable effect, α and power, then divide by daily eligible traffic. Round up to whole weeks to cover weekly cycles, and run longer if novelty effects are likely. Fix this before starting.

**Q:** What is wrong with stopping a test as soon as it becomes significant?

Repeatedly checking gives random noise many chances to cross the threshold, so the real false positive rate becomes much higher than α. Either commit to a fixed sample size or use a sequential testing method built for continuous monitoring.

**Q:** Your test shows a 3% lift in the first week that shrinks to 0.5% by week three. What is happening?

Likely a novelty effect: users engaged with the change because it was new. I would look at the effect by user tenure and over time, and base the decision on the stabilised effect, possibly extending the test.

**Q:** You planned a 50/50 split but the groups have 51,000 and 49,000 users. What do you do?

Run a chi-square goodness-of-fit test on the counts; with these numbers the imbalance is far too large for chance, so it is a sample ratio mismatch. I would not trust the results and would investigate assignment, logging, redirects and bot filtering before re-running.

**Q:** When would you use a chi-square test instead of a t-test?

Chi-square tests compare counts in categories, such as converted versus not converted across variants. A t-test compares means of a continuous metric, such as revenue per user. For a simple two-variant conversion test, a two-proportion z-test and a 2 × 2 chi-square test are equivalent.

**Q:** How would you test a new surge pricing algorithm in a ride-hailing app?

User-level randomisation fails because riders and drivers share supply, so treated users affect control users. I would randomise by city or by time slot with a switchback design, measure rider conversion, driver earnings and wait times, and include guardrails like cancellation rate.

## Further reading

- [Evan Miller: How not to run an A/B test](https://www.evanmiller.org/how-not-to-run-an-ab-test.html)
- [Evan Miller: sample size calculator](https://www.evanmiller.org/ab-testing/sample-size.html)
- [OpenIntro Statistics (free textbook)](https://www.openintro.org/book/os/)
- [Wikipedia: A/B testing](https://en.wikipedia.org/wiki/A/B_testing)
