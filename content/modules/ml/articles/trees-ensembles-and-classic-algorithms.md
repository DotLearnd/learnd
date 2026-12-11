---
title: Trees, ensembles and the classic algorithms
summary: How decision trees split, why random forests and gradient boosting beat single trees, and the intuition behind k-NN, k-means, PCA and SVMs, with the trade-offs interviewers ask about.
level: intermediate
minutes: 16
---
Deep learning gets the headlines, but most machine learning on business data, such as credit risk, churn, pricing and fraud, still runs on trees and the classic algorithms. Interviewers expect you to explain how each one works in a few sentences, when you would pick it, and what can go wrong. After this article you can compute a tree split by hand, explain bagging versus boosting, and describe k-NN, k-means, PCA and SVMs without hand-waving.

## Decision trees

A decision tree asks a sequence of yes-or-no questions about the features: "Is income below 5 lakh?", then "Has the applicant missed a payment?", and so on, until it reaches a **leaf** that gives a prediction (the majority class, or the average value for regression).

### How a split is chosen

Training is greedy. At each node the algorithm tries every feature and every threshold and picks the split that makes the child nodes most "pure". For classification the usual impurity measure is **Gini impurity**:

Gini = 1 − Σ pₖ², where pₖ is the fraction of class k in the node.

Worked example: 10 emails, 6 spam and 4 not spam.

- Parent Gini = 1 − (0.6² + 0.4²) = 1 − 0.52 = **0.48**.
- Split on "contains the word *free*". Left child: 5 emails, all spam, Gini = 0. Right child: 5 emails, 1 spam and 4 not, Gini = 1 − (0.2² + 0.8²) = **0.32**.
- Weighted child impurity = 0.5 × 0 + 0.5 × 0.32 = **0.16**.
- Impurity decrease = 0.48 − 0.16 = **0.32**. The tree compares this number across all candidate splits and keeps the best.

**Entropy** (−Σ pₖ log₂ pₖ) is the alternative; the drop in entropy is called **information gain**. The two usually choose nearly the same splits. For regression trees, the criterion is the reduction in variance (MSE) of the target.

### Strengths and weaknesses

Trees need no feature scaling, handle mixed numeric and categorical data, capture interactions automatically, and are easy to explain. But a fully grown tree memorises the training data: it has low bias and very high variance. Change a few rows and you get a different tree. You control this with **max depth**, **minimum samples per leaf** and **pruning**, but the much better fix is to combine many trees.

## Random forests: bagging plus random features

**Bagging** (bootstrap aggregating) trains many models on different **bootstrap samples**, random samples of the training rows drawn *with replacement*, and averages their predictions. Averaging many high-variance, low-bias models cancels out much of the variance.

Random forests add one more trick: at each split, a tree may only consider a random subset of features (often about √d for classification). This stops every tree from splitting on the same dominant feature first, so the trees are less correlated, and averaging less-correlated models reduces variance more.

```flow
title: How a random forest predicts
Training data -> Bootstrap 1 -> Tree 1
Training data -> Bootstrap 2 -> Tree 2
Training data -> Bootstrap 3 -> Tree 3
Tree 1 -> Vote: fraud
Tree 2 -> Vote: fraud
Tree 3 -> Vote: genuine
Vote -> Prediction: majority says fraud
note: Each tree sees different rows and, at each split, a random subset of features. Real forests use hundreds of trees.
```

Useful facts:

- Each bootstrap sample leaves out about 37% of rows (the chance a row is never picked in n draws tends to 1/e). Scoring each tree on its left-out rows gives a free **out-of-bag** error estimate.
- More trees never makes a random forest overfit more; it just costs time. Returns flatten after a few hundred.
- Trees are independent, so training parallelises perfectly.

## Gradient boosting

**Boosting** builds trees *sequentially*. Each new tree is small (often depth 3 to 8) and is trained to fix the mistakes of the ensemble so far.

For squared error the idea is easy to see:

1. Start with a constant prediction, the mean of y.
2. Compute the **residuals**: y minus the current prediction.
3. Fit a small tree to predict those residuals.
4. Add that tree's output, scaled by a **learning rate** such as 0.1, to the prediction.
5. Repeat for hundreds or thousands of rounds.

In general, each tree fits the **negative gradient** of the loss with respect to the current predictions, which is why it is called *gradient* boosting. For squared error that negative gradient is exactly the residual.

Bagging mainly reduces variance; boosting mainly reduces bias. Because boosting keeps chasing errors, it can overfit, so you tune the number of rounds (with early stopping on a validation set), the learning rate, tree depth, and subsampling of rows and columns.

**XGBoost**, **LightGBM** and **CatBoost** are the popular libraries. XGBoost added explicit L1/L2 regularisation on leaf weights, a second-order (gradient and Hessian) approximation of the loss, built-in handling of missing values, and fast parallel split finding. LightGBM grows trees leaf-wise and bins features into histograms for speed; CatBoost has strong built-in handling of categorical features. On tabular data, a tuned gradient-boosted model is the usual benchmark to beat.

> **Common mistake:** Trusting a tree model's default "feature importance" blindly. Impurity-based importance is biased towards features with many unique values, such as IDs. Permutation importance on a validation set, or SHAP values, give a more reliable picture.

## k-nearest neighbours (k-NN)

k-NN has no training step at all. To classify a new point, find the k closest training points and take a majority vote (or the average, for regression). It is called a **lazy** learner because all the work happens at prediction time.

```python
import math
from collections import Counter

def knn_predict(points, labels, query, k):
    dists = sorted((math.dist(p, query), lab) for p, lab in zip(points, labels))
    votes = Counter(lab for _, lab in dists[:k])
    return votes.most_common(1)[0][0]

points = [(1, 1), (1, 2), (2, 1), (6, 6), (7, 6), (6, 7)]
labels = ["A", "A", "A", "B", "B", "B"]
print(knn_predict(points, labels, (2, 2), 3))  # A
```

```cpp
#include <algorithm>
#include <cmath>
#include <iostream>
#include <map>
#include <string>
#include <vector>
using namespace std;

string knnPredict(const vector<pair<double, double>>& pts, const vector<string>& labels,
                  pair<double, double> q, int k) {
    vector<pair<double, string>> d;
    for (size_t i = 0; i < pts.size(); i++)
        d.push_back({hypot(pts[i].first - q.first, pts[i].second - q.second), labels[i]});
    sort(d.begin(), d.end());
    map<string, int> votes;
    for (int i = 0; i < k; i++) votes[d[i].second]++;
    return max_element(votes.begin(), votes.end(),
                       [](auto& a, auto& b) { return a.second < b.second; })->first;
}

int main() {
    vector<pair<double, double>> pts = {{1, 1}, {1, 2}, {2, 1}, {6, 6}, {7, 6}, {6, 7}};
    vector<string> labels = {"A", "A", "A", "B", "B", "B"};
    cout << knnPredict(pts, labels, {2, 2}, 3) << "\n";  // A
}
```

```java
import java.util.*;

public class Knn {
    static String predict(double[][] pts, String[] labels, double[] q, int k) {
        Integer[] idx = new Integer[pts.length];
        for (int i = 0; i < idx.length; i++) idx[i] = i;
        Arrays.sort(idx, Comparator.comparingDouble(i -> Math.hypot(pts[i][0] - q[0], pts[i][1] - q[1])));
        Map<String, Integer> votes = new HashMap<>();
        for (int i = 0; i < k; i++) votes.merge(labels[idx[i]], 1, Integer::sum);
        return Collections.max(votes.entrySet(), Map.Entry.comparingByValue()).getKey();
    }

    public static void main(String[] args) {
        double[][] pts = {{1, 1}, {1, 2}, {2, 1}, {6, 6}, {7, 6}, {6, 7}};
        String[] labels = {"A", "A", "A", "B", "B", "B"};
        System.out.println(predict(pts, labels, new double[]{2, 2}, 3)); // A
    }
}
```

```javascript
function knnPredict(points, labels, query, k) {
  const dists = points
    .map((p, i) => [Math.hypot(p[0] - query[0], p[1] - query[1]), labels[i]])
    .sort((a, b) => a[0] - b[0]);
  const votes = {};
  for (const [, lab] of dists.slice(0, k)) votes[lab] = (votes[lab] || 0) + 1;
  return Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
}

const points = [[1, 1], [1, 2], [2, 1], [6, 6], [7, 6], [6, 7]];
const labels = ["A", "A", "A", "B", "B", "B"];
console.log(knnPredict(points, labels, [2, 2], 3)); // A
```

What to say in an interview:

- **Small k** means a jagged boundary and high variance; **large k** means a smooth boundary and high bias. Use an odd k for two classes to avoid ties.
- **Scale features**, because distance is dominated by whichever feature has the biggest numbers.
- Prediction costs O(n·d) per query with brute force. KD-trees help in low dimensions; for high-dimensional embeddings, approximate nearest-neighbour indexes are used (see the LLM applications article).
- The **curse of dimensionality**: in hundreds of dimensions, distances between random points become nearly equal, so "nearest" loses meaning.

## k-means clustering

k-means splits unlabelled data into k clusters:

1. Pick k initial centroids.
2. Assign every point to its nearest centroid.
3. Move each centroid to the mean of its assigned points.
4. Repeat steps 2 and 3 until assignments stop changing.

It minimises the within-cluster sum of squared distances, always converges, but only to a **local** optimum, so results depend on the starting centroids. **k-means++** initialisation spreads the starting centroids out and is the standard default. Run it several times and keep the best.

Choosing k: plot the within-cluster error against k and look for the **elbow**, or use the **silhouette score**, which compares how close each point is to its own cluster versus the next nearest. k-means assumes roughly round clusters of similar size; for odd shapes or noise, DBSCAN or Gaussian mixture models fit better.

## PCA: principal component analysis

PCA finds new axes, the **principal components**, along which the data varies the most. The first component is the direction of maximum variance; the second is the direction of maximum remaining variance at right angles to the first; and so on. Mathematically they are the eigenvectors of the covariance matrix (computed in practice through singular value decomposition), and each eigenvalue tells you how much variance that component captures.

Keeping the top components that explain, say, 95% of the variance compresses the data, removes correlated features, speeds up later models and lets you plot high-dimensional data in 2D. Standardise features first, or a feature measured in rupees will dominate one measured in years. PCA is linear and unsupervised: the directions with the most variance are not guaranteed to be the most useful for predicting your label.

## Support vector machines: the intuition

Many lines can separate two classes. An SVM picks the one with the widest **margin**, the largest gap to the nearest points of each class. Those nearest points are the **support vectors**; move any other point and the boundary does not change.

Real data overlaps, so a **soft margin** allows some violations. The hyperparameter **C** sets the price of a violation: large C means few violations and a narrow margin (risk of overfitting), small C means a wider margin that tolerates mistakes.

For curved boundaries, the **kernel trick** lets the SVM behave as if the data were mapped into a higher-dimensional space where it becomes separable, without ever computing that mapping. It only needs similarities between pairs of points, given by a kernel such as the RBF (Gaussian) kernel. SVMs were state of the art for medium-sized problems before boosting and deep learning, but kernel SVMs scale poorly (training is roughly quadratic or worse in the number of rows), so they are rare on large datasets today.

## Choosing quickly

| Situation | Good first choice |
|---|---|
| Tabular data, want best accuracy | Gradient boosting (XGBoost, LightGBM) |
| Tabular data, want a quick robust baseline | Random forest or logistic regression |
| Need a model a regulator can read | Logistic regression or a shallow tree |
| No labels, want groups | k-means (or DBSCAN for odd shapes) |
| Too many correlated features | PCA, or L1 regularisation |
| Small data, similarity matters | k-NN |

## Interview questions

**Q:** What is the difference between bagging and boosting?

Bagging trains models independently on bootstrap samples and averages them, which mainly reduces variance; random forest is the classic example. Boosting trains models sequentially, each correcting the errors of the ensemble so far, which mainly reduces bias; gradient boosting and XGBoost are examples. Bagging parallelises easily, boosting is sequential and needs more careful tuning to avoid overfitting.

**Q:** Why does a random forest select a random subset of features at each split?

If one feature is very strong, every tree would split on it first and the trees would be highly correlated. Averaging correlated trees removes less variance. Random feature subsets decorrelate the trees, so the average is more stable.

**Q:** How does a decision tree decide where to split?

It tries candidate thresholds on each feature and chooses the split with the largest decrease in impurity, measured by Gini or entropy for classification and variance for regression, weighted by the size of each child. It does this greedily, one node at a time.

**Q:** Why must you scale features for k-NN and k-means but not for decision trees?

k-NN and k-means rely on distances, so a feature with large numeric values dominates the distance. Trees compare one feature at a time against a threshold, so rescaling a feature does not change which split is best.

**Q:** How do you choose k in k-means?

Run it for a range of k and plot the within-cluster sum of squares to look for an elbow, or compare silhouette scores. Ultimately the clusters should also make business sense, such as customer segments a marketing team can act on.

**Q:** What does PCA do, and when would you use it?

It rotates the data onto orthogonal directions ordered by how much variance they capture, then keeps the top few. Use it to compress many correlated features, speed up downstream models, reduce noise or visualise data in two or three dimensions.

**Q:** What are support vectors and what does the C parameter do?

Support vectors are the training points closest to the decision boundary; they alone define the SVM's boundary. C controls the trade-off between a wide margin and classifying training points correctly: high C punishes errors heavily and can overfit, low C allows more errors for a wider, smoother margin.

## Further reading

- [scikit-learn: ensemble methods](https://scikit-learn.org/stable/modules/ensemble.html)
- [XGBoost documentation](https://xgboost.readthedocs.io/en/stable/)
- [scikit-learn: clustering](https://scikit-learn.org/stable/modules/clustering.html)
- [Google ML Crash Course](https://developers.google.com/machine-learning/crash-course)
