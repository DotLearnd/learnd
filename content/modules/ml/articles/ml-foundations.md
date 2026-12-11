---
title: Machine learning foundations
summary: What it means for a model to learn, the three kinds of learning, why we split data three ways, and how bias, variance, overfitting and regularisation fit together.
level: beginner
minutes: 12
---
Almost every ML interview, whether for a data scientist, an ML engineer or a backend engineer on an AI team, opens with the same handful of ideas. After this article you will be able to explain what a model actually learns, pick between supervised, unsupervised and reinforcement learning for a problem, split data correctly, and diagnose overfitting with the bias-variance trade-off and fix it with regularisation and cross-validation.

## What "learning" means

Suppose you want to predict the price of a used car in Pune. You could write rules by hand: start at the showroom price, subtract 10% per year, subtract more for high kilometres. That works until you meet a car your rules never imagined.

Machine learning flips this around. You collect thousands of past sales, each with **features** (age, kilometres, brand, fuel type) and a **label** (the price it sold for). You choose a **model**, a function with adjustable numbers called **parameters**, and an algorithm tunes those parameters so the model's predictions match the labels as closely as possible. "As closely as possible" is measured by a **loss function**, such as the average squared error.

So learning is optimisation: find the parameters that minimise loss on the examples you have. The catch, and the reason the rest of this article exists, is that you do not care about the examples you have. You care about the next car, the one the model has never seen. Doing well on new data is called **generalisation**.

## Three kinds of learning

| Kind | What you give it | What it learns | Example |
|---|---|---|---|
| Supervised | Inputs with correct labels | A mapping from input to label | Spam or not, house price |
| Unsupervised | Inputs only | Structure in the data | Customer segments, anomaly detection |
| Reinforcement | An environment and a reward signal | A policy: which action to take in each state | Game playing, robot control, ad bidding |

**Supervised learning** splits further. If the label is a number (price, delivery time) it is **regression**. If it is a category (fraud or genuine, which of 10 digits) it is **classification**.

**Unsupervised learning** has no answer key. Clustering groups similar customers; dimensionality reduction squeezes 500 columns into 20 that keep most of the information; anomaly detection flags transactions that look unlike the rest.

**Reinforcement learning (RL)** learns by trial and error. An agent takes an action, the environment returns a new state and a reward, and the agent adjusts its policy to collect more reward over time. The hard part is that rewards are often delayed: a chess move pays off twenty moves later.

> **Tip:** You will also hear **self-supervised learning**. The labels come from the data itself, for example "predict the next word" for a language model. It is how large language models are pre-trained, and it sits between supervised and unsupervised.

## Train, validation and test sets

If you judge a model on the same data it learned from, you are letting a student mark their own exam after seeing the answers. So you split the data:

- **Training set** (often 60 to 80%): the model fits its parameters here.
- **Validation set** (10 to 20%): you compare models and tune **hyperparameters** here. Hyperparameters are settings you choose rather than learn, such as tree depth or learning rate.
- **Test set** (10 to 20%): touched once, at the very end, to estimate real-world performance.

```flow
title: Where each split is used
Raw data -> Split
Split -> Training set: fit parameters
Split -> Validation set: compare and tune
Split -> Test set: locked away
Training set -> Candidate models
Candidate models -> Validation set: score each
Validation set -> Best model: pick hyperparameters
Best model -> Test set: one final check
note: If you keep checking the test set while tuning, it quietly becomes a second validation set and your final score is too optimistic.
```

Two splitting rules matter in practice:

1. **Time-ordered data must be split by time.** For fraud or demand forecasting, train on January to September, validate on October, test on November. A random split lets the model peek at the future.
2. **Group-related rows together.** If one patient has five scans, all five go in the same split, otherwise the model memorises the patient rather than learning the disease.

Using information at training time that will not exist at prediction time is called **data leakage**. A classic example is a "refund issued" column in a fraud dataset: it is only filled after fraud is confirmed, so the model looks brilliant offline and useless in production.

## Overfitting and underfitting

Fit a curve through 10 noisy points. A straight line misses the obvious bend: training error and validation error are both high. That is **underfitting**. A degree-9 polynomial passes through every point exactly, but wiggles wildly between them: training error is zero, validation error is huge. That is **overfitting**. A degree-2 or 3 curve sits in between and does best on new points.

| Symptom | Training error | Validation error | Diagnosis |
|---|---|---|---|
| Both high | High | High | Underfitting (high bias) |
| Big gap | Low | High | Overfitting (high variance) |
| Both low, close | Low | Low | Good fit |

## The bias-variance trade-off

The expected error of a model on new data can be broken into three parts:

- **Bias**: error from wrong assumptions. A straight line has high bias when the truth is curved. It is wrong in the same way no matter which training sample you give it.
- **Variance**: error from sensitivity to the particular training sample. Train the degree-9 polynomial on a different 10 points and you get a completely different curve.
- **Irreducible noise**: randomness in the labels themselves that no model can remove.

For squared-error loss this is exact: expected error = bias² + variance + noise. Making a model more flexible lowers bias but raises variance. The sweet spot is the complexity where their sum is smallest.

> **Common mistake:** Saying "more data fixes overfitting and underfitting". More data reduces variance, so it helps overfitting. It does nothing for a model that is too simple; for underfitting you need more features or a more flexible model.

## Regularisation

Regularisation means discouraging complexity so the model generalises better. The most common form adds a penalty on the size of the weights to the loss:

- **L2 (ridge)**: loss + λ × Σ w². Shrinks all weights smoothly towards zero. Good default.
- **L1 (lasso)**: loss + λ × Σ |w|. Pushes many weights to exactly zero, so it also does feature selection.
- **Elastic net**: a mix of both, useful when features are correlated.

λ (lambda) is a hyperparameter: λ = 0 means no regularisation, a huge λ forces all weights near zero and underfits. You choose it on the validation set.

Other techniques do the same job in different models: limiting depth and leaf size in trees, **early stopping** (stop training when validation loss starts rising), **dropout** in neural networks, and **data augmentation** (flipping or cropping images to create more varied training examples).

## Cross-validation

With a small dataset, a single validation split is noisy: you might get lucky or unlucky with which rows land there. **k-fold cross-validation** fixes this. Split the training data into k equal folds (k = 5 or 10 is typical). Train k times, each time holding out a different fold for validation, and average the k scores. Every row is used for validation exactly once.

Here is the index logic, which is the same in any language:

```python
def k_fold_indices(n, k):
    folds = []
    fold_size = n // k
    for i in range(k):
        start = i * fold_size
        end = n if i == k - 1 else start + fold_size
        val = list(range(start, end))
        train = list(range(0, start)) + list(range(end, n))
        folds.append((train, val))
    return folds

for train, val in k_fold_indices(10, 3):
    print(len(train), val)
```

```cpp
#include <iostream>
#include <vector>
using namespace std;

vector<pair<vector<int>, vector<int>>> kFoldIndices(int n, int k) {
    vector<pair<vector<int>, vector<int>>> folds;
    int foldSize = n / k;
    for (int i = 0; i < k; i++) {
        int start = i * foldSize;
        int end = (i == k - 1) ? n : start + foldSize;
        vector<int> train, val;
        for (int j = 0; j < n; j++) (j >= start && j < end ? val : train).push_back(j);
        folds.push_back({train, val});
    }
    return folds;
}

int main() {
    for (auto& [train, val] : kFoldIndices(10, 3))
        cout << train.size() << " " << val.front() << ".." << val.back() << "\n";
}
```

```java
import java.util.*;

public class KFold {
    static List<List<List<Integer>>> kFoldIndices(int n, int k) {
        List<List<List<Integer>>> folds = new ArrayList<>();
        int foldSize = n / k;
        for (int i = 0; i < k; i++) {
            int start = i * foldSize;
            int end = (i == k - 1) ? n : start + foldSize;
            List<Integer> train = new ArrayList<>(), val = new ArrayList<>();
            for (int j = 0; j < n; j++) (j >= start && j < end ? val : train).add(j);
            folds.add(List.of(train, val));
        }
        return folds;
    }

    public static void main(String[] args) {
        for (List<List<Integer>> f : kFoldIndices(10, 3))
            System.out.println(f.get(0).size() + " " + f.get(1));
    }
}
```

```javascript
function kFoldIndices(n, k) {
  const folds = [];
  const foldSize = Math.floor(n / k);
  for (let i = 0; i < k; i++) {
    const start = i * foldSize;
    const end = i === k - 1 ? n : start + foldSize;
    const train = [], val = [];
    for (let j = 0; j < n; j++) (j >= start && j < end ? val : train).push(j);
    folds.push([train, val]);
  }
  return folds;
}

for (const [train, val] of kFoldIndices(10, 3)) console.log(train.length, val);
```

In practice you shuffle first (unless the data is time-ordered), and for classification you use **stratified** k-fold so each fold keeps the same class ratio. For time series, use **forward-chaining** splits: train on months 1 to 3 and validate on 4, then train on 1 to 4 and validate on 5, and so on.

Cross-validation costs k times the training time, which is why deep learning projects with huge datasets usually stick to a single validation split.

## The no free lunch idea

No single algorithm is best on every problem. Linear models win when relationships are roughly linear and data is small; gradient-boosted trees dominate most tabular business data; neural networks dominate images, audio and text. Interviewers like candidates who start with a simple **baseline** (predict the average, or a logistic regression), measure it, and only then reach for something complex.

## Interview questions

**Q:** What is the difference between a parameter and a hyperparameter?

Parameters are learned from data during training, such as the weights of a linear model or the split thresholds of a tree. Hyperparameters are chosen before training and control how learning happens, such as learning rate, tree depth or regularisation strength λ. You tune hyperparameters on a validation set or with cross-validation.

**Q:** Why do we need a separate test set if we already have a validation set?

Because we make many decisions using the validation set, it becomes slightly fitted to our choices and its score becomes optimistic. The test set is used once, at the end, to give an unbiased estimate of real-world performance.

**Q:** Your model has 99% training accuracy and 70% validation accuracy. What do you do?

That gap means high variance, or overfitting. I would add regularisation, simplify the model (shallower trees, fewer features), use early stopping, get more training data or augment it, and check for leakage or a mismatch between how the training and validation sets were built.

**Q:** Explain the bias-variance trade-off.

Bias is error from a model that is too simple to capture the pattern; variance is error from a model so flexible it fits the noise in one particular sample. Increasing complexity lowers bias and raises variance, so total error is U-shaped and we pick the complexity at the bottom of the U.

**Q:** What is the difference between L1 and L2 regularisation?

Both add a penalty on weight size to the loss. L2 penalises squared weights and shrinks them smoothly; L1 penalises absolute values and drives many weights to exactly zero, giving a sparse model that doubles as feature selection.

**Q:** How would you split data for a model that forecasts next week's sales?

By time, never randomly. Train on older weeks, validate on the weeks after, and test on the most recent period. For cross-validation I would use forward-chaining folds so the model never trains on data from after the period it is evaluated on.

**Q:** What is data leakage? Give an example.

Leakage is when training data contains information that would not be available at prediction time, so offline scores are inflated. Examples are a column filled in after the outcome is known, normalising using statistics from the whole dataset including the test set, or the same customer appearing in both train and test.

## Further reading

- [Google Machine Learning Crash Course](https://developers.google.com/machine-learning/crash-course)
- [scikit-learn: cross-validation](https://scikit-learn.org/stable/modules/cross_validation.html)
- [Bias-variance tradeoff (Wikipedia)](https://en.wikipedia.org/wiki/Bias%E2%80%93variance_tradeoff)
- [Rules of Machine Learning (Google)](https://developers.google.com/machine-learning/guides/rules-of-ml)
