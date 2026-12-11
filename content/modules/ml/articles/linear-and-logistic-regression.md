---
title: Linear and logistic regression with gradient descent
summary: The two models every ML interview starts from. Fit them by hand with gradient descent, understand their loss functions, read their coefficients, and code both in numpy.
level: beginner
minutes: 14
---
Linear and logistic regression are the "hello world" of machine learning, and interviewers use them to check whether you understand how training really works. By the end of this article you will be able to run gradient descent by hand on a tiny dataset, explain why logistic regression uses cross-entropy instead of squared error, interpret coefficients in plain English, and write both models from scratch in numpy.

## Linear regression: a straight line through data

You have three houses. Size in hundreds of square feet is x, price in lakhs is y:

| x | y |
|---|---|
| 1 | 2 |
| 2 | 4 |
| 3 | 6 |

Linear regression predicts ŷ = w·x + b, where w is the **weight** (slope) and b the **bias** (intercept). With many features it becomes ŷ = w₁x₁ + w₂x₂ + … + b, or in vector form ŷ = Xw + b.

To say how wrong a line is, we use **mean squared error (MSE)**:

MSE = (1/n) Σ (ŷᵢ − yᵢ)²

Squaring makes all errors positive and punishes big errors much more than small ones. It also gives a smooth bowl-shaped (convex) loss surface for linear regression, so there is one minimum and gradient descent will find it.

## Gradient descent, worked by hand

Gradient descent repeats one idea: compute the slope of the loss with respect to each parameter, then take a small step downhill.

For MSE the gradients are:

- ∂L/∂w = (2/n) Σ (ŷᵢ − yᵢ) · xᵢ
- ∂L/∂b = (2/n) Σ (ŷᵢ − yᵢ)

The update rule, with **learning rate** η, is w ← w − η · ∂L/∂w and b ← b − η · ∂L/∂b.

```flow
title: One gradient descent loop
Parameters -> Predict: ŷ = w·x + b
Predict -> Loss: compare with y
Loss -> Gradients: slope for w and b
Gradients -> Update: step against the slope
Update -> Parameters: repeat until loss stops falling
note: Every training algorithm for these models, and for neural networks, is a version of this loop.
```

Start at w = 0, b = 0, with η = 0.05.

**Step 1.** Predictions are 0, 0, 0. Errors (ŷ − y) are −2, −4, −6. Loss = (4 + 16 + 36) / 3 ≈ 18.67.

- ∂L/∂w = (2/3)(−2·1 − 4·2 − 6·3) = (2/3)(−28) ≈ −18.67
- ∂L/∂b = (2/3)(−2 − 4 − 6) = −8

Update: w = 0 − 0.05 × (−18.67) ≈ 0.933, b = 0 − 0.05 × (−8) = 0.4.

**Step 2.** Predictions are 1.33, 2.27, 3.2. Errors are −0.67, −1.73, −2.8. Loss ≈ 3.76. The loss dropped from 18.67 to 3.76 in one step. The next step brings it to about 0.81, and after a few hundred steps w approaches 2 and b approaches 0, which is the true line y = 2x.

Notice that the gradient is negative, so subtracting it *increases* w. The minus sign in the update always moves you downhill.

### The learning rate

- **Too small**: progress is painfully slow.
- **Too large**: each step overshoots the bottom of the bowl and the loss grows instead of shrinking (divergence). Try η = 0.5 on the example above and watch it blow up.
- **Just right**: loss falls quickly, then flattens.

### Batch, stochastic and mini-batch

- **Batch gradient descent** uses all n rows to compute each step. Accurate but slow on big data.
- **Stochastic gradient descent (SGD)** uses one row per step. Noisy but cheap, and the noise can help escape poor regions.
- **Mini-batch** uses 32 to a few thousand rows per step. This is what almost everyone uses, because it is fast on GPUs and reasonably stable.

> **Tip:** Linear regression also has a closed-form solution, the **normal equation** w = (XᵀX)⁻¹Xᵀy. It is exact but needs inverting a d × d matrix, which costs roughly O(d³). With millions of features, or for models with no closed form, gradient descent is the only practical option.

### Feature scaling

If one feature is "salary in rupees" (values around 500,000) and another is "years of experience" (values around 5), the loss bowl is a long narrow valley, and gradient descent zig-zags across it. **Standardising** each feature to mean 0 and standard deviation 1 makes the bowl rounder and training much faster. Compute the mean and standard deviation on the training set only, then apply the same numbers to validation and test data, otherwise you leak information.

## Linear regression in numpy

```python
import numpy as np

def fit_linear(X, y, lr=0.05, epochs=1000):
    n, d = X.shape
    w, b = np.zeros(d), 0.0
    for _ in range(epochs):
        y_hat = X @ w + b
        err = y_hat - y
        grad_w = (2 / n) * (X.T @ err)
        grad_b = (2 / n) * err.sum()
        w -= lr * grad_w
        b -= lr * grad_b
    return w, b

X = np.array([[1.0], [2.0], [3.0]])
y = np.array([2.0, 4.0, 6.0])
w, b = fit_linear(X, y)
print(w, b)  # close to [2.] and 0
```

`X.T @ err` computes Σ errᵢ·xᵢ for every feature at once, which is why vectorised numpy is far faster than a Python loop.

## Reading linear coefficients

If a model of salary has weight 1.8 on "years of experience" (salary in lakhs), the interpretation is: **holding every other feature fixed**, one more year of experience is associated with 1.8 lakh more predicted salary. Two warnings interviewers love:

1. **Association, not causation.** The model only describes patterns in the data.
2. **Multicollinearity.** If two features are highly correlated (say "years of experience" and "age"), their individual weights become unstable and can even flip sign, even though predictions stay fine. L2 regularisation helps stabilise them.

Classical linear regression for *statistical inference* (p-values, confidence intervals) also assumes a linear relationship, independent errors, constant error variance (homoscedasticity) and roughly normal residuals. For pure prediction, you mostly care that the validation error is good.

## Logistic regression: predicting a probability

Now you want to predict whether a loan applicant will default: yes (1) or no (0). A straight line can output 7 or −3, which makes no sense as a probability. Logistic regression passes the linear score through the **sigmoid** function:

p = σ(z) = 1 / (1 + e⁻ᶻ), where z = w·x + b

The sigmoid squashes any number into the range 0 to 1. z = 0 gives 0.5; large positive z gives nearly 1; large negative z gives nearly 0. To classify, you pick a **threshold**, commonly 0.5, though in practice you tune it for the business (see the evaluation metrics article).

The set of points where z = 0 is the **decision boundary**. Because z is linear in x, logistic regression draws a straight line (or flat plane) between the classes. It can only separate curved patterns if you add features such as x² or interactions.

### Why not use squared error?

With the sigmoid inside, MSE becomes a non-convex loss with flat regions where gradients vanish, so training can stall. Instead we use **binary cross-entropy**, also called **log loss**:

L = −(1/n) Σ [ yᵢ log pᵢ + (1 − yᵢ) log(1 − pᵢ) ]

Read it case by case. If the true label is 1, the loss is −log p: predicting 0.99 costs 0.01, predicting 0.01 costs about 4.6. Confident wrong answers are punished hard. This loss comes from maximum likelihood: minimising it is the same as finding the parameters that make the observed labels most probable. For logistic regression it is convex, so there is a single global minimum.

The gradient turns out to be beautifully simple:

∂L/∂w = (1/n) Xᵀ(p − y)

It has the same shape as linear regression's gradient: features times error.

## Logistic regression in numpy

```python
import numpy as np

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

def fit_logistic(X, y, lr=0.1, epochs=2000, l2=0.0):
    n, d = X.shape
    w, b = np.zeros(d), 0.0
    for _ in range(epochs):
        p = sigmoid(X @ w + b)
        grad_w = X.T @ (p - y) / n + l2 * w
        grad_b = (p - y).mean()
        w -= lr * grad_w
        b -= lr * grad_b
    return w, b

def log_loss(y, p, eps=1e-12):
    p = np.clip(p, eps, 1 - eps)
    return -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))

X = np.array([[0.5], [1.0], [1.5], [2.0], [3.0], [3.5], [4.0], [5.0]])  # hours studied
y = np.array([0, 0, 0, 0, 1, 1, 1, 1])                          # passed the exam?
w, b = fit_logistic(X, y)
p = sigmoid(X @ w + b)
print(np.round(p, 2), round(log_loss(y, p), 3))
```

The `l2` argument adds ridge regularisation, which matters a lot for logistic regression: on perfectly separable data like this, the weights would otherwise grow without limit as the model tries to push probabilities to exactly 0 and 1. The `np.clip` in the loss prevents `log(0)`.

## Reading logistic coefficients

The linear score z is the **log-odds**: z = log(p / (1 − p)). So a weight of 0.7 on "number of missed EMIs" means each extra missed payment adds 0.7 to the log-odds of default. Exponentiate it to get an **odds ratio**: e^0.7 ≈ 2.0, so each missed EMI roughly doubles the odds of default, holding other features fixed. Odds are not probabilities: doubling odds from 1:9 (10%) gives 2:9, about 18%.

This interpretability is why banks and insurers still use logistic regression heavily: regulators and customers can be told *why* a decision was made.

## More than two classes

For k classes, **softmax regression** (multinomial logistic regression) computes one score per class and converts them to probabilities that sum to 1: pₖ = e^{zₖ} / Σⱼ e^{zⱼ}. The loss is categorical cross-entropy. The alternative is **one-vs-rest**: train k binary classifiers and pick the most confident.

## Interview questions

**Q:** Walk me through one step of gradient descent for linear regression.

Compute predictions with the current weights, compute the errors ŷ − y, then the gradients (2/n)·Xᵀ·error for the weights and (2/n)·Σerror for the bias. Move each parameter a small step opposite to its gradient, scaled by the learning rate, and repeat until the loss stops improving.

**Q:** Why does logistic regression use log loss instead of MSE?

With a sigmoid output, MSE produces a non-convex loss with flat regions where gradients nearly vanish, so training can get stuck. Log loss comes from maximum likelihood, is convex for logistic regression, and heavily penalises confident wrong predictions, giving strong useful gradients.

**Q:** Is logistic regression a classification or regression algorithm?

It is used for classification, but it models a continuous quantity, the probability (or log-odds) of the positive class, as a linear function of the features. A threshold on that probability turns it into a class label.

**Q:** What happens if the learning rate is too large?

Each step overshoots the minimum, so the loss oscillates or grows and the parameters diverge. The usual fix is to lower the learning rate, scale the features, or use a schedule that decays the rate over time.

**Q:** How do you interpret a logistic regression coefficient of 0.7?

A one-unit increase in that feature adds 0.7 to the log-odds of the positive class, holding other features constant. Equivalently, it multiplies the odds by e^0.7, roughly 2.

**Q:** When would you use the normal equation instead of gradient descent?

For linear regression with a modest number of features, the normal equation gives the exact answer in one shot with no learning rate to tune. With very many features, inverting XᵀX becomes too expensive and can be numerically unstable, so gradient descent or a library solver is preferred.

**Q:** Can logistic regression learn a non-linear decision boundary?

Not on raw features, because its boundary is where a linear score equals zero. You can add engineered features such as squares or products of features, which makes the boundary curved in the original space.

## Further reading

- [Google ML Crash Course: linear and logistic regression modules](https://developers.google.com/machine-learning/crash-course)
- [scikit-learn user guide: linear models](https://scikit-learn.org/stable/modules/linear_model.html)
- [CS231n notes: optimisation and linear classifiers](https://cs231n.github.io/)
