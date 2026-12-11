---
title: ML system design interviews
summary: A repeatable framework for designing a production ML system, from framing the problem and building features to online versus batch serving and monitoring drift, worked through on a real-time fraud system and a recommendation system.
level: advanced
minutes: 18
---
ML system design rounds are common for ML engineer, applied scientist and senior data scientist roles. The interviewer is not looking for the fanciest model. They want to see you turn a vague business goal into a well-defined ML problem, design data and features that will exist at prediction time, choose how to serve, and know how the system fails after launch. After this article you will have a framework you can run in 45 minutes and two worked designs to practise with.

## A framework for the interview

Spend your time roughly like this, and say out loud which step you are on:

1. **Clarify and frame** (5 to 8 minutes)
2. **Data and labels** (5 minutes)
3. **Features** (5 to 8 minutes)
4. **Model and offline evaluation** (5 to 8 minutes)
5. **Serving architecture** (8 to 10 minutes)
6. **Monitoring, retraining and online evaluation** (5 minutes)

## 1. Clarify and frame

Start with the business goal, then translate it.

- **Business objective**: "reduce fraud losses on card and UPI payments without annoying genuine customers."
- **Is ML even needed?** Rules may be enough at small scale. ML earns its place when patterns are complex, change over time and there is plenty of labelled history.
- **ML task**: binary classification, "probability this transaction is fraudulent".
- **Scale and constraints**: how many requests per second, latency budget, which actions the score drives (block, step-up verification such as OTP, manual review), and regulatory needs such as explaining declines.
- **Success metrics**: offline, PR-AUC and recall at a fixed false positive rate; online, fraud loss rate, false decline rate, customer complaints and review queue size.

Ask questions rather than assuming. "What is the latency budget for the payment authorisation?" is a much stronger opener than naming a model.

## 2. Data and labels

Where do labels come from, and **when**? Fraud labels arrive through chargebacks and customer disputes, often weeks after the transaction. That **label delay** shapes everything: you cannot evaluate yesterday's model on yesterday's data, and your most recent training data is under-labelled (fraud not yet reported looks genuine).

Other points to raise:

- **Class imbalance**: fraud might be well under 1% of transactions.
- **Selection bias / feedback loop**: transactions your current system blocked never complete, so you never learn whether they were fraud. A common remedy is to let a tiny random fraction of would-be-blocked low-risk transactions through to step-up verification, or rely on review outcomes, to keep unbiased labels.
- **Splits by time**, never random, and no leakage from fields filled after the outcome.
- **Privacy and compliance**: card numbers and personal data must be tokenised, access-controlled and retained only as policy allows.

## 3. Features

Good features beat clever models, especially in fraud. Group them:

- **Transaction**: amount, merchant category, channel, time of day, currency.
- **User history (aggregates)**: number of transactions in the last 1 hour, 24 hours and 7 days; average amount over 30 days; how unusual this amount is for this user.
- **Device and network**: new device, IP reputation, distance from usual location.
- **Merchant and graph**: merchant's recent fraud rate, how many distinct cards used this device today.

### Online and offline features, and train-serve skew

Aggregates like "transactions in the last hour" must be computed in real time for serving and also reproduced exactly, as of each historical moment, for training. If training computes them with a batch SQL job and serving computes them with different streaming code, small differences creep in and the model sees different inputs in production than it learned from. This is **train-serve skew**, one of the most common real failures.

A **feature store** addresses it: feature definitions are written once; a streaming pipeline keeps an **online store** (a low-latency key-value store) fresh for serving; an **offline store** keeps history for training, with **point-in-time correct** joins so each training row only sees feature values that existed at that transaction's timestamp.

## 4. Model and offline evaluation

Always propose a **baseline** first: the existing rules, or logistic regression. For tabular fraud features, **gradient-boosted trees** are the usual strong choice: fast to serve, handle mixed features and missing values well, and can be explained with SHAP values. Graph neural networks or sequence models over transaction history can add signal later, at higher complexity.

Train on a time window, validate on the following weeks, and report PR-AUC and recall at the false positive rate the business can tolerate. Then choose **thresholds by cost**: a missed fraud costs the transaction amount plus chargeback fees; a false decline costs a lost sale and an unhappy customer. Many systems use two thresholds: high scores are blocked, middle scores get step-up verification, low scores pass.

## 5. Serving: online versus batch

| | Batch (offline) inference | Online (real-time) inference |
|---|---|---|
| When it runs | On a schedule, for everyone | Per request, on demand |
| Latency | Minutes to hours, fine | Milliseconds |
| Freshness | Stale between runs | Uses the latest data |
| Cost and complexity | Lower | Higher: always-on service, online features |
| Examples | Daily churn scores, nightly email recommendations | Fraud checks, search ranking, ride pricing |

Fraud must be online: the decision is part of payment authorisation, typically with a budget of tens of milliseconds for the whole risk check.

```flow
title: Real-time fraud scoring path
Payment request -> Risk API: transaction details
Risk API -> Online feature store: user and device aggregates
Online feature store -> Risk API: features in a few ms
Risk API -> Model server: feature vector
Model server -> Decision rules: fraud score 0.92
Decision rules -> Block: above high threshold
Decision rules -> Step-up OTP: middle band
Decision rules -> Approve: below low threshold
Risk API -> Event log: features, score, decision
note: Logging exactly what the model saw at decision time makes training data consistent with serving and helps debugging.
```

Design details worth mentioning: keep the model in memory and load new versions without downtime; set a **timeout with a safe fallback** (rules-only decision) if the model server is slow; deploy new models first in **shadow mode** (scoring live traffic without acting) and then with a canary or A/B split.

And the training side, which runs on a schedule:

```flow
title: Training pipeline
Event log -> Label join: chargebacks and disputes
Label join -> Offline feature store: point-in-time features
Offline feature store -> Training job
Training job -> Evaluation: time-based holdout
Evaluation -> Model registry: if it beats production
Model registry -> Shadow deployment -> Canary rollout
note: Each run is versioned (data snapshot, code, hyperparameters) so any model can be reproduced or rolled back.
```

## 6. Monitoring and retraining

Models degrade quietly. What to watch:

- **System health**: latency percentiles, error rate, timeouts, fallback rate.
- **Data drift**: the distribution of inputs changes (a festive sale shifts amounts and merchants).
- **Concept drift**: the relationship between inputs and the label changes (fraudsters adopt a new pattern, so old signals stop working).
- **Prediction drift**: the share of transactions flagged suddenly doubles or halves.
- **Data quality**: missing values spike because an upstream service changed a field.
- **Business outcomes**: once labels arrive, actual precision, recall and fraud losses.

Because fraud labels lag by weeks, input and prediction drift are your early warning. A common drift measure is the **population stability index (PSI)**, which compares the binned distribution of a feature now against training time:

```python
import numpy as np

def psi(expected, actual, bins=10):
    edges = np.quantile(expected, np.linspace(0, 1, bins + 1))   # bins from training data
    edges[0], edges[-1] = -np.inf, np.inf
    e = np.histogram(expected, edges)[0] / len(expected)
    a = np.histogram(actual, edges)[0] / len(actual)
    e, a = np.clip(e, 1e-6, None), np.clip(a, 1e-6, None)        # avoid log(0)
    return float(np.sum((a - e) * np.log(a / e)))

rng = np.random.default_rng(42)
train_amounts = rng.lognormal(mean=7, sigma=1, size=50_000)       # transaction amounts at training
this_week = rng.lognormal(mean=7.4, sigma=1, size=10_000)         # amounts drifted upwards
print(round(psi(train_amounts, train_amounts[:10_000]), 3))      # about 0: stable
print(round(psi(train_amounts, this_week), 3))                   # above 0.1: investigate
```

A widely used rule of thumb: PSI below 0.1 is stable, 0.1 to 0.25 is a moderate shift worth investigating, above 0.25 is a major shift. Treat these as conventions, not laws.

**Retraining**: on a schedule (weekly is common for fraud) and also when monitoring triggers it. Retrain on recent data, validate against the current production model on the same holdout, and promote only if better.

> **Common mistake:** Ending the design at "train a model and deploy it". Interviewers specifically probe what happens in month three: label delay, drift, feedback loops and how you would know the model is getting worse.

## Second example: a recommendation system

"Design product recommendations for the home page of a shopping app with 50 million products."

You cannot score 50 million items per user per request. Real systems use **two stages** (often three):

1. **Candidate generation (retrieval)**: cheaply narrow millions to a few hundred. Sources include a two-tower embedding model (user tower and item tower trained so that users land near items they engage with, searched with an ANN index), "bought together" co-occurrence, trending items in the user's city, and items similar to recently viewed ones.
2. **Ranking**: a heavier model (gradient-boosted trees or a deep network) scores each candidate with rich features: user history, item price and rating, context such as time and device, and cross features. It predicts probability of click and of purchase, combined into one score.
3. **Re-ranking and business rules**: remove out-of-stock items, add diversity, enforce fairness to sellers, mix in some exploration of new items.

```flow
title: Two-stage recommendation serving
App home page -> Recs API: user id and context
Recs API -> Candidate sources: ANN, co-purchase, trending
Candidate sources -> Merge: about 500 items
Merge -> Ranker: features per user-item pair
Ranker -> Re-ranker: diversity, stock, rules
Re-ranker -> App home page: top 20 items
App home page -> Event log: impressions, clicks, purchases
note: Impressions and clicks become the next training data, so the system partly learns from its own choices.
```

Points to raise: the **cold start** problem (new users get popular or location-based items; new items use content features like category and description embeddings); **position bias** in logged clicks (top slots get clicked more regardless of relevance); the **feedback loop** that keeps recommending what was shown before; offline metrics such as recall@k and NDCG, but final decisions by **online A/B tests** on purchases or revenue per session; and mixing batch (precomputed candidates per user, refreshed nightly) with online ranking that uses the current session.

## Interview questions

**Q:** How do you start an ML system design interview?

By clarifying the business goal, users, scale, latency and constraints, then translating them into an ML task with a label, offline metrics and online success metrics. I also check whether a simpler non-ML solution would do, and propose a baseline before any complex model.

**Q:** What is train-serve skew and how do you prevent it?

It is when the features or preprocessing at serving time differ from those used in training, so the model sees unfamiliar inputs in production. Prevent it by defining features once in a feature store, logging the features actually used at serving time and training on those logs, and testing that offline and online computations agree.

**Q:** When would you choose batch inference over online inference?

When predictions are not needed instantly and the input does not change much between runs, such as daily churn scores or nightly recommendations. It is simpler and cheaper. Online inference is needed when the decision depends on fresh context and must be made within a request, as in fraud checks or search ranking.

**Q:** What is the difference between data drift and concept drift?

Data drift is a change in the input distribution, such as larger transaction amounts during a sale. Concept drift is a change in how inputs relate to the label, such as fraudsters switching tactics so old signals no longer predict fraud. Data drift can be detected without labels; concept drift usually needs labels or proxies.

**Q:** Fraud labels arrive weeks later. How do you monitor the model meanwhile?

Watch input feature distributions with measures like PSI, the score distribution and the flag rate, data quality, and fast proxy signals such as OTP failure rates or early customer disputes. When labels arrive, compute true precision and recall by transaction date.

**Q:** Why do recommendation systems use candidate generation before ranking?

Scoring every item with a heavy model for every request is far too slow. A cheap retrieval stage narrows millions of items to hundreds, then an expensive ranker with rich features orders those few accurately within the latency budget.

**Q:** How would you safely deploy a new model version?

Validate it offline against the current model on the same time-based holdout, run it in shadow mode on live traffic to compare scores and latency, then roll out to a small canary or A/B group while watching business and system metrics, with an instant rollback path.

## Further reading

- [Rules of Machine Learning (Google)](https://developers.google.com/machine-learning/guides/rules-of-ml)
- [Google Machine Learning Crash Course: production ML systems](https://developers.google.com/machine-learning/crash-course)
- [Google Cloud: MLOps continuous delivery and automation pipelines](https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning)
