---
title: Descriptive statistics
summary: Summarise any dataset with the right centre, spread and shape, spot and handle outliers, and explain why correlation does not prove causation.
level: beginner
minutes: 12
---
Before any model or test, an analyst has to describe the data: what is typical, how much it varies, what shape it has and what looks odd. After this article you can choose between mean and median, compute and interpret variance and percentiles, recognise common distribution shapes, handle outliers sensibly, and explain the difference between correlation and causation with examples an interviewer will accept.

## Centre: mean, median and mode

A startup has seven employees with monthly salaries (in thousands of rupees): 30, 35, 40, 45, 50, 55 and 400. The last one is the founder.

- **Mean** (average): add everything and divide by the count. 655 / 7 ≈ 93.6.
- **Median**: sort the values and take the middle one. Here the 4th of 7 is 45. With an even count, average the two middle values.
- **Mode**: the most frequent value. Here every value appears once, so there is no useful mode. Mode matters most for categories: the most common city, payment method or device.

Which number describes a "typical" salary? The median, 45. The mean, 93.6, is higher than six of the seven salaries because one extreme value drags it up. This is the key property: **the mean is sensitive to extreme values; the median is robust**.

That is why household income, house prices, order values and app session lengths are usually reported with the median. The mean still matters when you care about totals: if you want to forecast total payroll, mean × headcount gives it exactly, and the median does not.

> **Tip:** When asked "mean or median?", answer with the question you are trying to answer. Typical customer: median. Revenue planning: mean, because totals are what you sum.

## Spread: range, variance, standard deviation, IQR

Two delivery partners both average 30 minutes per delivery. One always takes 28 to 32 minutes; the other swings between 10 and 50. The averages are equal, but you would trust the first more. Spread measures that difference.

**Range** is max minus min. Simple, but it depends entirely on the two most extreme values.

**Variance** is the average squared distance from the mean. For the data 2, 4, 4, 4, 5, 5, 7, 9 the mean is 5. The squared deviations are 9, 1, 1, 1, 0, 0, 4, 16, which sum to 32.

- Population variance divides by n: 32 / 8 = 4.
- Sample variance divides by n − 1: 32 / 7 ≈ 4.57.

Why n − 1? When you estimate from a sample, deviations are measured from the sample's own mean, which sits closer to the sample points than the true mean does. Dividing by n would underestimate the spread on average; n − 1 (Bessel's correction) fixes that. Use n − 1 whenever your data is a sample of a larger population, which is almost always.

**Standard deviation** is the square root of variance: 2 for the population version above. It is in the same units as the data (minutes, rupees), which makes it easier to interpret than variance.

**Interquartile range (IQR)** is the 75th percentile minus the 25th percentile: the spread of the middle half of the data. Like the median, it ignores extremes, so it is the robust partner of the median.

| Measure of centre | Matching measure of spread | Sensitive to outliers? |
|---|---|---|
| Mean | Standard deviation | Yes |
| Median | IQR | No |

## Percentiles

The **p-th percentile** is the value below which p% of the data falls. The median is the 50th percentile (p50). Percentiles are the language of performance and service levels:

- "p90 delivery time is 42 minutes" means 90% of deliveries arrive within 42 minutes.
- "p99 API latency is 800 ms" means 1 in 100 requests is slower than 800 ms.

Averages hide the tail. An API with a 100 ms mean can still give one user in a hundred a terrible experience, and a page that makes 50 API calls hits that slow tail on most loads. That is why engineering teams track p95 and p99, not the mean.

## Shapes of distributions

Plot a histogram before computing anything. Common shapes:

- **Symmetric, bell-shaped**: heights, measurement errors, exam scores in a large class. Mean ≈ median.
- **Right-skewed (positive skew)**: a long tail of large values. Income, order values, time spent in an app, number of followers. The mean is usually pulled above the median.
- **Left-skewed (negative skew)**: a long tail of small values. Scores on an easy test, where most students score high and a few score very low. The mean is usually below the median.
- **Bimodal**: two peaks, which often means two groups mixed together, such as weekday and weekend orders or new and returning users. Split the data before summarising it.
- **Heavy-tailed**: extreme values happen far more often than a bell curve predicts. Common in money and web traffic. Standard deviation becomes unstable; prefer percentiles.

The mean-versus-median comparison is a quick skew detector: a mean well above the median suggests a right tail.

## Outliers

An **outlier** is a value far from the rest. Two common rules for flagging them:

- **IQR rule**: below Q1 − 1.5 × IQR or above Q3 + 1.5 × IQR. This is what box plots draw as dots. Robust, works on skewed data.
- **Z-score rule**: more than 3 standard deviations from the mean. Reasonable for roughly bell-shaped data, but the outliers themselves inflate the mean and standard deviation, so it can miss them.

Flagging is the easy part. The real work is deciding what an outlier *is*:

1. **A data error**: an order of ₹99,99,999 caused by a test account or a unit bug (paise stored as rupees). Fix or remove it, and fix the pipeline.
2. **A genuine rare event**: a bulk corporate order. Keep it, but report robust statistics, or analyse it separately.
3. **The interesting part**: fraud, a bug affecting a segment, a viral spike. Investigate; do not delete.

Other options besides removal are **capping** (winsorising: replace values above the 99th percentile with the 99th percentile), **log-transforming** skewed data, and using medians.

> **Common mistake:** Deleting outliers silently to make a chart look clean. Always say what you removed and why; otherwise your numbers cannot be reproduced or trusted.

```flow
title: First look at a new dataset
Raw data -> Check types and nulls -> Histogram per column
Histogram per column -> Pick summary stats: skewed means median and IQR
Pick summary stats -> Flag outliers -> Investigate cause
Investigate cause -> Report: state what was removed and why
```

## Correlation

**Correlation** measures how two variables move together. **Pearson's r** ranges from −1 (perfect straight-line decrease) through 0 (no linear relationship) to +1 (perfect straight-line increase).

Things to remember:

- Pearson measures **linear** relationships only. A perfect U-shape can have r ≈ 0.
- It is sensitive to outliers. One extreme point can create or destroy a strong r.
- **Spearman's rank correlation** applies Pearson to ranks instead of values, so it captures any monotonic relationship (always increasing, not necessarily straight) and resists outliers.
- **Anscombe's quartet** is the classic warning: four datasets with almost identical means, variances and correlation that look completely different when plotted. Always plot.

## Correlation is not causation

Across Indian cities, monthly umbrella sales and the number of dengue cases rise and fall together. Umbrellas do not cause dengue. Both are driven by the **monsoon**, a **confounder** that affects both variables.

Ways a correlation can mislead:

- **Confounding**: a third variable drives both. Users who use the app's dark mode spend more; both might be explained by them being power users.
- **Reverse causation**: customers who contact support churn more. Support does not cause churn; being unhappy causes both.
- **Selection bias**: you only see the data that survived a filter. Analysing only users who completed onboarding hides why others left.
- **Simpson's paradox**: a trend in every subgroup reverses when the groups are combined, because group sizes differ. A new checkout flow can raise conversion on both Android and iOS yet lower overall conversion if it shifted traffic toward the lower-converting platform.
- **Coincidence**: with enough variables, some will correlate by chance.

The reliable way to establish causation is a **randomised experiment** (an A/B test), because random assignment balances confounders between groups. When experiments are impossible, analysts use quasi-experimental methods, but they rest on stronger assumptions.

```python
import pandas as pd

orders = pd.read_csv("orders.csv")                 # columns: order_value, delivery_minutes, city
print(orders["order_value"].describe())            # count, mean, std, min, quartiles, max
print(orders["order_value"].median(), orders["order_value"].quantile([0.9, 0.99]))

q1, q3 = orders["order_value"].quantile([0.25, 0.75])
iqr = q3 - q1
outliers = orders[(orders["order_value"] < q1 - 1.5 * iqr) | (orders["order_value"] > q3 + 1.5 * iqr)]
print(len(outliers), "possible outliers")

print(orders[["order_value", "delivery_minutes"]].corr(method="pearson"))
print(orders[["order_value", "delivery_minutes"]].corr(method="spearman"))
```

Note that pandas' `.std()` and `.var()` divide by n − 1 by default, while NumPy's `np.std` divides by n unless you pass `ddof=1`. Mixing them up is a classic source of small mismatches.

## Interview questions

**Q:** When would you report the median instead of the mean?

When the data is skewed or has outliers, such as income, order values or session time, and I want the typical value. The median is robust because one extreme value barely moves it. I would still use the mean when I need totals, since mean times count gives the sum.

**Q:** Why does sample variance divide by n − 1?

Deviations are measured from the sample mean, which is closer to the sample points than the true population mean, so dividing by n underestimates the true variance on average. Dividing by n − 1 corrects this bias. It matters most for small samples.

**Q:** Why do engineering teams track p99 latency instead of average latency?

The average hides the slow tail. A small fraction of very slow requests can hurt many users, especially when a page makes many calls, so it is likely to hit at least one slow one. p99 tells you how bad the worst 1% is.

**Q:** How would you handle outliers in a dataset of order values?

First plot the data and flag outliers with the IQR rule. Then find out why they exist: data errors get fixed at the source, genuine large orders are kept but summarised with robust statistics or analysed separately, and suspicious patterns are investigated. I always document what was excluded.

**Q:** A colleague finds that users who enable notifications have 30% higher retention and suggests forcing notifications on. What do you say?

That is a correlation, likely confounded: already-engaged users are more likely to enable notifications. Forcing them on might not raise retention and could annoy users. I would propose an A/B test that randomises a notification prompt or default to measure the causal effect.

**Q:** What is Simpson's paradox?

A trend that appears in every subgroup reverses or disappears when the subgroups are combined, because the groups differ in size or mix. It shows why you should check segment composition before trusting an aggregate comparison.

**Q:** Can two variables have zero Pearson correlation and still be strongly related?

Yes. Pearson only measures linear relationships, so a U-shaped or cyclical relationship can give r close to 0. Plotting the data, or using other measures, reveals it.

## Further reading

- [Khan Academy: Statistics and probability](https://www.khanacademy.org/math/statistics-probability)
- [OpenIntro Statistics (free textbook)](https://www.openintro.org/book/os/)
- [Seeing Theory: a visual introduction to probability and statistics](https://seeing-theory.brown.edu/)
- [Wikipedia: Anscombe's quartet](https://en.wikipedia.org/wiki/Anscombe%27s_quartet)
