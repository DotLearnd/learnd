---
title: Evaluation metrics and choosing the right one
summary: Confusion matrix, precision, recall, F1, ROC-AUC, PR curves and regression metrics, worked through on a fraud example, plus how to handle class imbalance and pick a metric the business actually cares about.
level: intermediate
minutes: 15
---
"Our model is 99% accurate" is one of the most dangerous sentences in machine learning, and interviewers know it. After this article you will be able to build a confusion matrix, compute precision, recall and F1 by hand, explain what ROC-AUC really measures, know when a PR curve is the better picture, choose regression metrics, and turn business costs into a metric and a threshold.

## Why accuracy misleads

A payments company sees 10,000 transactions a day, of which 100 are fraud. A "model" that labels every transaction genuine is right 9,900 times: **99% accuracy**, and it catches zero fraud. When classes are imbalanced, accuracy mostly measures how common the majority class is.

## The confusion matrix

Now take a real model. It flags 150 transactions as fraud. Of those, 80 really are fraud. Every prediction falls into one of four boxes:

| | Predicted fraud | Predicted genuine |
|---|---|---|
| **Actually fraud** | True positive (TP) = 80 | False negative (FN) = 20 |
| **Actually genuine** | False positive (FP) = 70 | True negative (TN) = 9,830 |

"Positive" means the class you are hunting for, here fraud. Every metric below is a different ratio of these four numbers.

- **Accuracy** = (TP + TN) / total = 9,910 / 10,000 = **99.1%**. Barely better than the useless model.
- **Precision** = TP / (TP + FP) = 80 / 150 = **53.3%**. Of the transactions we flagged, how many were fraud? Low precision means analysts waste time and genuine customers get blocked.
- **Recall** (sensitivity, true positive rate) = TP / (TP + FN) = 80 / 100 = **80%**. Of all the fraud, how much did we catch? Low recall means money lost.
- **Specificity** = TN / (TN + FP) = 9,830 / 9,900 ≈ **99.3%**.
- **False positive rate (FPR)** = FP / (FP + TN) = 70 / 9,900 ≈ **0.71%**, which is 1 − specificity.

> **Tip:** Memorise the denominators. Precision divides by what you *predicted* positive. Recall divides by what is *actually* positive.

### F1 score

Precision and recall pull against each other, so we often want one number that rewards being good at both. **F1** is their harmonic mean:

F1 = 2 × P × R / (P + R) = 2 × 0.533 × 0.8 / 1.333 ≈ **0.64**

The harmonic mean is dragged down by the smaller value: a model with precision 1.0 and recall 0.01 has F1 of about 0.02, while the plain average would be a flattering 0.5. When recall matters more than precision, the **F-beta** score with β > 1 (F2 is common) weights recall higher.

Here is the arithmetic in code, which is the same in any language:

```python
def metrics(y_true, y_pred):
    tp = sum(t == 1 and p == 1 for t, p in zip(y_true, y_pred))
    fp = sum(t == 0 and p == 1 for t, p in zip(y_true, y_pred))
    fn = sum(t == 1 and p == 0 for t, p in zip(y_true, y_pred))
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return precision, recall, f1

print(metrics([1, 1, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0]))  # each is about 0.667
```

```cpp
#include <cstdio>
#include <vector>

void metrics(const std::vector<int>& yt, const std::vector<int>& yp) {
    int tp = 0, fp = 0, fn = 0;
    for (size_t i = 0; i < yt.size(); i++) {
        if (yt[i] == 1 && yp[i] == 1) tp++;
        else if (yt[i] == 0 && yp[i] == 1) fp++;
        else if (yt[i] == 1 && yp[i] == 0) fn++;
    }
    double p = tp + fp ? (double)tp / (tp + fp) : 0, r = tp + fn ? (double)tp / (tp + fn) : 0;
    double f1 = p + r ? 2 * p * r / (p + r) : 0;
    std::printf("%.3f %.3f %.3f\n", p, r, f1);
}

int main() { metrics({1, 1, 0, 0, 1, 0}, {1, 0, 0, 1, 1, 0}); }
```

```java
public class Metrics {
    public static void main(String[] args) {
        int[] yt = {1, 1, 0, 0, 1, 0}, yp = {1, 0, 0, 1, 1, 0};
        int tp = 0, fp = 0, fn = 0;
        for (int i = 0; i < yt.length; i++) {
            if (yt[i] == 1 && yp[i] == 1) tp++;
            else if (yt[i] == 0 && yp[i] == 1) fp++;
            else if (yt[i] == 1 && yp[i] == 0) fn++;
        }
        double p = tp + fp > 0 ? (double) tp / (tp + fp) : 0, r = tp + fn > 0 ? (double) tp / (tp + fn) : 0;
        double f1 = p + r > 0 ? 2 * p * r / (p + r) : 0;
        System.out.printf("%.3f %.3f %.3f%n", p, r, f1);
    }
}
```

```javascript
function metrics(yTrue, yPred) {
  let tp = 0, fp = 0, fn = 0;
  yTrue.forEach((t, i) => {
    const p = yPred[i];
    if (t === 1 && p === 1) tp++;
    else if (t === 0 && p === 1) fp++;
    else if (t === 1 && p === 0) fn++;
  });
  const precision = tp + fp ? tp / (tp + fp) : 0;
  const recall = tp + fn ? tp / (tp + fn) : 0;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  return [precision, recall, f1];
}

console.log(metrics([1, 1, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0]));
```

## Thresholds: one model, many confusion matrices

Most classifiers output a score or probability, not a label. You turn it into a label with a **threshold**. Lower the threshold and you flag more transactions: recall rises, precision usually falls. Raise it and the reverse happens. So "the" precision of a model does not exist; there is a precision at each threshold.

```flow
title: From model score to business outcome
Transaction -> Model: features
Model -> Score: 0.83
Score -> Threshold: compare with 0.6
Threshold -> Flag for review: score above 0.6
Threshold -> Approve: score below 0.6
Flag for review -> Outcome: TP or FP
Approve -> Outcome: TN or FN
note: Moving the threshold trades false positives against false negatives without retraining the model.
```

## ROC curve and ROC-AUC

Sweep the threshold from 1 down to 0 and, at each value, plot **true positive rate** (recall) against **false positive rate**. That is the **ROC curve**. A perfect model shoots straight up to TPR = 1 at FPR = 0; random guessing is the diagonal line.

**ROC-AUC** is the area under that curve, from 0.5 (random) to 1.0 (perfect). It has a lovely interpretation: **AUC is the probability that a randomly chosen positive gets a higher score than a randomly chosen negative.** That makes it threshold-independent and a good measure of how well the model *ranks*.

```python
import numpy as np

def roc_auc(y_true, scores):
    y_true, scores = np.asarray(y_true), np.asarray(scores)
    pos, neg = scores[y_true == 1], scores[y_true == 0]
    wins = (pos[:, None] > neg[None, :]).sum() + 0.5 * (pos[:, None] == neg[None, :]).sum()
    return wins / (len(pos) * len(neg))

print(roc_auc([1, 1, 0, 0, 1, 0], [0.9, 0.4, 0.35, 0.8, 0.7, 0.1]))  # 0.778
```

This pairwise version is O(P × N) and only for understanding; libraries sort the scores once for O(n log n).

## Precision-recall curves

With heavy imbalance, ROC can look rosy. In our example there are 9,900 genuine transactions, so even 990 false positives is only an FPR of 10%, a point that looks fine on a ROC plot. Yet 990 false alarms against 100 frauds means precision below 10%, which would bury the fraud team.

The **precision-recall (PR) curve** plots precision against recall as the threshold moves, and **average precision** (roughly the area under it) summarises it. Because precision uses FP directly, the PR view exposes exactly the problem ROC hides. A random model's PR baseline is the positive rate (1% here), not 0.5. For rare-event problems such as fraud, defects, disease screening or ad clicks, report PR alongside ROC.

## Other classification measures

- **Log loss** judges the probabilities themselves, not just their ranking. Use it when probabilities feed decisions, such as expected-loss calculations.
- **Calibration**: if a model says 0.2 for a thousand loans, about 200 should default. Boosted trees and neural networks are often miscalibrated; Platt scaling or isotonic regression on a validation set fixes this.
- **Multi-class averaging**: **macro** averaging computes the metric per class and takes the plain mean, so rare classes count equally. **Micro** averaging pools all decisions first, so frequent classes dominate (for single-label multi-class problems, micro-F1 equals accuracy). Weighted averaging weights each class by its frequency.

## Regression metrics

Predicting delivery time in minutes for five orders, with errors of 2, −3, 1, 0 and 20:

- **MAE** (mean absolute error) = (2 + 3 + 1 + 0 + 20) / 5 = **5.2 minutes**. Easy to explain; every minute counts the same.
- **MSE** = (4 + 9 + 1 + 0 + 400) / 5 = **82.8**. In squared minutes, hard to explain; heavily driven by the one big miss.
- **RMSE** = √82.8 ≈ **9.1 minutes**. Same units as the target, but still punishes large errors more than MAE. Use it when a 20-minute miss is much worse than four 5-minute misses.
- **R²** = 1 − (model's squared error / squared error of always predicting the mean). 1 is perfect, 0 is no better than the mean, and it can go negative on new data.
- **MAPE** (mean absolute percentage error) reads nicely ("off by 8% on average") but explodes when true values are near zero and penalises over-prediction and under-prediction asymmetrically.

## Class imbalance: what actually helps

1. **Pick the right metric first** (PR-AUC, recall at a fixed precision, cost).
2. **Tune the threshold** on a validation set. Often this alone fixes "the model never predicts the rare class".
3. **Class weights**: make each rare-class mistake cost more in the loss. Most libraries support this directly.
4. **Resampling**: undersample the majority or oversample the minority (SMOTE creates synthetic minority points). Resample only the training set, never validation or test, or your scores will lie.
5. **More positive data** or better features usually beat any trick.

## Choosing a metric for the business

Start from the cost of each mistake. Suppose each missed fraud loses ₹5,000 on average and each false alarm costs ₹50 of analyst time plus some customer annoyance. Then a false negative is about 100 times worse than a false positive. At a given threshold:

expected cost = 5,000 × FN + 50 × FP

Our model: 5,000 × 20 + 50 × 70 = ₹1,03,500 per day. Lowering the threshold might give FN = 10 and FP = 400: 50,000 + 20,000 = ₹70,000, which is better even though precision got worse. Pick the threshold that minimises cost on validation data, subject to operational limits like "the team can review at most 500 cases a day".

| Problem | Usually optimise | Why |
|---|---|---|
| Cancer screening | Recall (at acceptable precision) | Missing a case is far worse than a follow-up test |
| Spam filter | Precision | Losing a real email hurts more than seeing some spam |
| Search ranking, recommendations | Ranking metrics (NDCG, recall@k), then online A/B tests | Order of results matters more than labels |
| Credit default probabilities | Log loss, calibration, AUC | Probabilities feed pricing and limits |
| Demand forecasting | MAE or a weighted error | Errors map directly to stock and money |

Finally, offline metrics are proxies. The real test is an online **A/B test** on the business metric: fraud losses, click-through, revenue, complaints.

## Interview questions

**Q:** Why is accuracy a poor metric for fraud detection?

Fraud is rare, so predicting "not fraud" for everything gives very high accuracy while catching nothing. Accuracy hides the minority class; precision, recall, PR-AUC or an explicit cost function tell you how well you find fraud and at what false alarm rate.

**Q:** Explain precision and recall with an example.

For a fraud model, precision is the fraction of flagged transactions that really were fraud, and recall is the fraction of all fraud that got flagged. High precision means few false alarms; high recall means few missed frauds. They trade off as the threshold moves.

**Q:** What does an ROC-AUC of 0.85 mean?

If you pick a random positive and a random negative example, there is an 85% chance the model scores the positive higher. It measures ranking quality across all thresholds, independent of any one threshold.

**Q:** When would you prefer a PR curve over an ROC curve?

When the positive class is rare and you care about it. ROC uses the false positive rate, which stays small when negatives are huge in number even if false alarms swamp the true positives; precision exposes that directly.

**Q:** Why is F1 a harmonic mean rather than an arithmetic mean?

The harmonic mean is pulled towards the smaller of the two values, so a model cannot get a good F1 by being excellent at one and terrible at the other. It rewards balance between precision and recall.

**Q:** RMSE or MAE: how do you choose?

RMSE squares errors before averaging, so it penalises large errors more and suits problems where big misses are especially costly. MAE treats all errors linearly, is more robust to outliers and is easier to explain to stakeholders.

**Q:** Your classifier never predicts the minority class. What do you try?

First check the threshold, because a default of 0.5 may be far too high for a rare class; tune it on validation data. Then try class weights, resampling the training set, better features, and judge everything with a metric suited to imbalance such as PR-AUC.

**Q:** How would you pick the threshold for a fraud model?

Estimate the cost of a missed fraud and of a false alarm, compute expected cost at each threshold on a validation set, and choose the minimum, subject to constraints like review capacity. Then confirm with an online experiment.

## Further reading

- [scikit-learn: metrics and scoring](https://scikit-learn.org/stable/modules/model_evaluation.html)
- [Google ML Crash Course: classification](https://developers.google.com/machine-learning/crash-course/classification)
- [Precision and recall (Wikipedia)](https://en.wikipedia.org/wiki/Precision_and_recall)
- [Receiver operating characteristic (Wikipedia)](https://en.wikipedia.org/wiki/Receiver_operating_characteristic)
