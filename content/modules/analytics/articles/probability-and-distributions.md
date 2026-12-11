---
title: Probability and distributions
summary: Conditional probability and Bayes' theorem with a worked example, the binomial, Poisson and normal distributions, the central limit theorem, and the expected value puzzles interviewers like.
level: intermediate
minutes: 15
---
Every A/B test, forecast and fraud score rests on probability. Interviews for analyst and data scientist roles test it directly with short puzzles and indirectly through "how confident are you?" questions. After this article you can reason about conditional probability, apply Bayes' theorem without confusing yourself, recognise binomial, Poisson and normal situations, explain the central limit theorem, and solve expected value puzzles step by step.

## The basic rules

Probability is a number between 0 and 1. A few rules do most of the work:

- **Complement**: P(not A) = 1 − P(A).
- **Addition**: P(A or B) = P(A) + P(B) − P(A and B). Subtract the overlap so it is not counted twice.
- **Multiplication**: P(A and B) = P(A) × P(B | A), where P(B | A) is "probability of B given that A happened".
- **Independence**: A and B are independent if P(B | A) = P(B). Then P(A and B) = P(A) × P(B).

The complement rule solves most "at least one" questions. If each of 5 servers fails on a given day with probability 0.02, independently, what is the chance at least one fails?

P(none fail) = 0.98⁵ ≈ 0.904, so P(at least one fails) ≈ 0.096. Computing "at least one" directly would need to add up dozens of cases.

> **Common mistake:** Multiplying probabilities of events that are not independent. Two servers in the same data centre often fail together (power, network), so 0.02 × 0.02 badly underestimates the chance that both fail.

## Conditional probability

P(A | B) restricts the world to cases where B happened, then asks how often A happens there:

P(A | B) = P(A and B) / P(B)

Example: of 1,000 app users, 400 are on iOS, and 60 of those 400 bought premium. P(premium | iOS) = 60 / 400 = 0.15. Note that P(iOS | premium) is a completely different number: it depends on how many premium users there are in total. Confusing P(A | B) with P(B | A) is the single most common probability error, in interviews and in news headlines.

## Bayes' theorem with a worked example

Bayes' theorem turns one conditional probability around:

P(A | B) = P(B | A) × P(A) / P(B)

A payments company has a fraud model.

- 1% of transactions are fraudulent (the **prior**, or base rate).
- The model flags 99% of fraudulent transactions (sensitivity, or recall).
- It also flags 5% of legitimate transactions (the false positive rate).

A transaction is flagged. What is the probability it is actually fraud? Many people answer 99%. Let us count with natural frequencies, which is the safest way to do Bayes in an interview.

Imagine 10,000 transactions:

- Fraud: 1% of 10,000 = 100. The model flags 99% of them: **99 flagged**.
- Legitimate: 9,900. The model flags 5% of them: **495 flagged**.
- Total flagged: 99 + 495 = 594.

P(fraud | flagged) = 99 / 594 ≈ **16.7%**.

```flow
title: Bayes by counting 10,000 transactions
10000 transactions -> 100 fraud: 1% base rate
10000 transactions -> 9900 legitimate
100 fraud -> 99 flagged as fraud: 99% caught
9900 legitimate -> 495 flagged by mistake: 5% false alarms
99 flagged as fraud -> 594 flagged in total
495 flagged by mistake -> 594 flagged in total
note: Only 99 of the 594 flagged transactions are fraud, about 1 in 6.
```

With the formula: P(flagged) = 0.99 × 0.01 + 0.05 × 0.99 = 0.0594, and P(fraud | flagged) = 0.0099 / 0.0594 ≈ 0.167.

The lesson: when the base rate is low, even an accurate test produces mostly false positives. This is why fraud teams send flagged transactions for a second check instead of blocking them outright, and why precision (here 16.7%) matters as much as recall.

## Discrete distributions: binomial and Poisson

A **random variable** assigns a number to each outcome. Its **distribution** says how likely each value is. Three distributions cover most interview questions.

### Binomial

Use it when you count successes in a fixed number **n** of independent trials, each with the same success probability **p**: conversions among visitors, defective items in a batch, heads in coin tosses.

P(X = k) = C(n, k) × pᵏ × (1 − p)ⁿ⁻ᵏ

Mean = np, variance = np(1 − p).

A landing page converts 10% of visitors. Of the next 10 visitors, what is the chance exactly 2 convert?

C(10, 2) = 45, so P = 45 × 0.1² × 0.9⁸ ≈ 45 × 0.01 × 0.430 ≈ **0.194**.

### Poisson

Use it when you count events in a fixed interval of time or space, where events happen independently at a constant average rate **λ** (lambda): support tickets per hour, server errors per minute, orders per minute in a quiet area.

P(X = k) = e^(−λ) × λᵏ / k!

Mean = variance = λ. That equality is a quick check: if your counts have a variance far above their mean, events are clustered (overdispersed) and Poisson is the wrong model.

A help desk gets 3 tickets per hour on average. The chance of an hour with no tickets is e^(−3) ≈ **0.05**, so the chance of at least one is about 0.95.

The two are related: a binomial with large n and small p is well approximated by a Poisson with λ = np.

### Geometric, briefly

The number of trials until the first success, with success probability p, follows a **geometric** distribution with mean **1 / p**. If 1 in 20 cold calls succeeds, you expect 20 calls for the first success.

## The normal distribution

The **normal** (Gaussian) distribution is the symmetric bell curve, described by its mean μ and standard deviation σ. Its famous **68-95-99.7 rule**: about 68% of values lie within 1σ of the mean, 95% within 2σ (1.96σ precisely), and 99.7% within 3σ.

A **z-score** expresses a value in standard deviations from the mean: z = (x − μ) / σ. If exam scores have mean 60 and σ 10, a score of 80 has z = 2, better than roughly 97.7% of students (assuming the scores are roughly normal).

Many real quantities are not normal (incomes, wait times, counts), so check before assuming. But the normal appears everywhere in statistics for one reason, the next section.

## The central limit theorem

Take any population with a finite mean μ and standard deviation σ, even a heavily skewed one such as order values. Draw a random sample of size n and compute its mean. Repeat many times. The **central limit theorem (CLT)** says the distribution of those sample means:

- is approximately **normal** when n is large enough,
- is centred on the true mean μ,
- has standard deviation **σ / √n**, called the **standard error**.

The common rule of thumb is n ≥ 30, but very skewed data needs larger samples.

Why it matters: almost every A/B test compares two sample means or proportions. Thanks to the CLT, we know how those estimates are distributed, so we can compute confidence intervals and p-values even though the underlying data is not normal. And because the standard error shrinks with √n, to halve your uncertainty you need **four times** the data.

You can see the CLT happen in a few lines:

```python
import numpy as np

rng = np.random.default_rng(42)
population = rng.exponential(scale=500, size=1_000_000)   # skewed, like order values in rupees

sample_means = [rng.choice(population, size=50).mean() for _ in range(10_000)]

print(round(population.mean()), round(population.std()))   # about 500 and 500
print(round(np.mean(sample_means)), round(np.std(sample_means)))  # about 500 and 500 / sqrt(50), so about 71
```

A histogram of `sample_means` looks like a bell curve, even though the population is strongly right-skewed.

## Expected value puzzles

The **expected value** E[X] is the probability-weighted average of outcomes: the long-run average if you repeated the experiment many times. Its most useful property is **linearity**: E[X + Y] = E[X] + E[Y], always, even when X and Y are dependent.

**Puzzle 1: a dice game.** You pay ₹4 to roll a fair die and win the face value in rupees. Should you play? E[roll] = (1 + 2 + 3 + 4 + 5 + 6) / 6 = 3.5, so you expect to lose ₹0.50 per game. A fair price would be ₹3.50.

**Puzzle 2: tosses until the first head.** Geometric with p = 1/2, so 2 tosses on average.

**Puzzle 3: tosses until two heads in a row.** Let E be the expected number from the start. Think about the first tosses:

- First toss tails (probability 1/2): one toss wasted, start again: 1 + E.
- Heads then tails (probability 1/4): two tosses wasted, start again: 2 + E.
- Heads then heads (probability 1/4): done in 2.

E = ½(1 + E) + ¼(2 + E) + ¼(2). Multiply by 4: 4E = 2 + 2E + 2 + E + 2, so E = **6**.

This "condition on the first step and solve for E" technique works for a whole family of puzzles.

**Puzzle 4: collecting all 6 stickers** from cereal packets, each packet holding one random sticker. After collecting i distinct stickers, the chance the next packet is new is (6 − i)/6, so the wait is geometric with mean 6/(6 − i). By linearity, the total is 6/6 + 6/5 + 6/4 + 6/3 + 6/2 + 6/1 = 6 × (1 + 1/2 + … + 1/6) ≈ **14.7** packets.

**Puzzle 5: expected matches.** 10 people throw their hats in a pile and each picks one at random. Expected number who get their own hat? Each person has a 1/10 chance, and by linearity the expected total is 10 × 1/10 = **1**, even though the events are dependent.

> **Tip:** In a puzzle, say your approach out loud ("I'll condition on the first toss" or "I'll use indicator variables and linearity") before computing. Interviewers care more about the method than the arithmetic.

## Interview questions

**Q:** A disease affects 1 in 1,000 people. A test detects 99% of cases and has a 2% false positive rate. You test positive. What is the chance you have the disease?

Out of 100,000 people, 100 have it and about 99 test positive, while 99,900 do not and about 1,998 test positive. So P(disease | positive) = 99 / (99 + 1,998) ≈ 4.7%. The low base rate means most positives are false.

**Q:** When would you model a count with a Poisson distribution rather than a binomial?

Poisson fits counts of events in a time or space interval at a constant average rate with no fixed number of trials, like tickets per hour. Binomial fits successes out of a known number of independent trials. If the observed variance is much larger than the mean, events are clustered and Poisson is a poor fit.

**Q:** What does the central limit theorem say and why is it useful?

The mean of a large enough random sample is approximately normally distributed around the true mean with standard deviation σ / √n, whatever the shape of the population, given finite variance. It lets us build confidence intervals and run tests on means and proportions, which is the basis of A/B testing.

**Q:** How many more samples do you need to halve the standard error?

Four times as many, because the standard error is proportional to 1 / √n. This is why detecting small effects in experiments needs large samples.

**Q:** What is the expected number of tosses of a fair coin to get two heads in a row?

Six. Conditioning on the first tosses: tails restarts after one toss, heads-tails restarts after two, heads-heads finishes in two, giving E = ½(1 + E) + ¼(2 + E) + ½ and so E = 6.

**Q:** Are two events that are mutually exclusive also independent?

No, unless one has probability zero. If they cannot happen together, knowing one happened tells you the other did not, so they are strongly dependent.

**Q:** If each of 3 independent ad campaigns has a 20% chance of going viral, what is the chance at least one does?

1 − 0.8³ = 1 − 0.512 = 0.488, about 49%. Using the complement avoids adding up all the combinations.

## Further reading

- [Khan Academy: Statistics and probability](https://www.khanacademy.org/math/statistics-probability)
- [Seeing Theory: a visual introduction to probability](https://seeing-theory.brown.edu/)
- [MIT OpenCourseWare 18.05: Introduction to Probability and Statistics](https://ocw.mit.edu/courses/18-05-introduction-to-probability-and-statistics-spring-2022/)
- [Wikipedia: Central limit theorem](https://en.wikipedia.org/wiki/Central_limit_theorem)
