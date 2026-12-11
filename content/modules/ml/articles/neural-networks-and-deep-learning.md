---
title: Neural networks and deep learning
summary: From a single perceptron to CNNs and RNNs. How backpropagation really works, why activations and optimisers matter, and what dropout and batch normalisation fix, with a small network coded in numpy.
level: intermediate
minutes: 16
---
Deep learning interviews rarely ask you to derive a paper. They ask whether you understand what a network computes, how it learns, and why the standard tricks exist. After this article you can trace a forward and backward pass, explain backpropagation with the chain rule, choose activations and optimisers, describe what convolutions and recurrent layers are for, and say exactly what dropout and batch normalisation do.

## The perceptron

A single artificial neuron takes inputs x₁…xₙ, multiplies each by a weight, adds a bias, and passes the total through an **activation function**:

output = f(w₁x₁ + w₂x₂ + … + b)

The original **perceptron** (Rosenblatt, 1958) used a step function: output 1 if the sum is positive, else 0. It can learn AND and OR, but famously not **XOR** (output 1 when exactly one input is 1), because no single straight line separates XOR's classes. A neuron with a sigmoid activation is just logistic regression.

The fix is to stack neurons in **layers**. A **multi-layer perceptron (MLP)** has an input layer, one or more **hidden layers**, and an output layer. Each hidden layer transforms the data into a new representation where the next layer's job is easier. With non-linear activations and enough hidden units, an MLP can approximate any continuous function on a bounded region (the **universal approximation theorem**), though that says nothing about how easy it is to train.

## Why activations must be non-linear

If every layer were linear, the whole network would collapse into one linear function: W₂(W₁x) = (W₂W₁)x. Non-linear activations are what give depth its power.

| Activation | Formula | Where used | Watch out for |
|---|---|---|---|
| Sigmoid | 1 / (1 + e⁻ᶻ) | Output for binary probability | Saturates; gradient at most 0.25 |
| Tanh | (eᶻ − e⁻ᶻ) / (eᶻ + e⁻ᶻ) | Older hidden layers, RNNs | Also saturates, but zero-centred |
| ReLU | max(0, z) | Default for hidden layers | "Dead" neurons stuck at 0 |
| Leaky ReLU | max(0.01z, z) | Fixes dead ReLUs | Extra hyperparameter |
| GELU | z · Φ(z) | Transformers | Slightly costlier |
| Softmax | e^{zᵢ} / Σ e^{zⱼ} | Multi-class output | Use with cross-entropy |

ReLU became the default because its gradient is exactly 1 for positive inputs, so signals do not shrink as they pass back through many layers.

## Backpropagation, step by step

Training a network is the same gradient descent loop as linear regression: predict, measure loss, compute gradients, update. The only hard part is computing the gradient of the loss with respect to millions of weights. **Backpropagation** does it efficiently by applying the **chain rule** from the output backwards, reusing each layer's result for the layer before it.

```seq
title: One training step through a two-layer network
actors: Input, Hidden, Output, Loss
Input -> Hidden: x times W1, then activation
Hidden -> Output: h times W2, then sigmoid
Output -> Loss: compare prediction with label
note: The forward pass stores every intermediate value; backprop needs them.
Loss --> Output: dL/dp
Output --> Hidden: dL/dh = dL/dz2 times W2
note: Each layer multiplies the incoming gradient by its own local derivative. That is the chain rule.
Hidden --> Input: dL/dW1 uses x and the activation's derivative
Input -> Input: update every weight: w = w - lr * gradient
```

A tiny worked example. One input x = 2, one weight w = 0.5, ReLU activation, target y = 3, squared-error loss.

- Forward: z = w·x = 1, a = ReLU(1) = 1, L = (a − y)² = 4.
- Backward: ∂L/∂a = 2(a − y) = −4. ∂a/∂z = 1 (since z > 0). ∂z/∂w = x = 2.
- Chain rule: ∂L/∂w = −4 × 1 × 2 = **−8**.
- Update with learning rate 0.05: w = 0.5 + 0.4 = 0.9. New prediction 1.8, new loss 1.44.

In a deep network, the gradient reaching early layers is a product of many local derivatives. If those are mostly below 1 (sigmoid's never exceed 0.25), the product shrinks towards zero: the **vanishing gradient** problem, so early layers barely learn. If they are mostly above 1, gradients explode. ReLU, careful weight initialisation (Xavier/Glorot, He), normalisation layers, residual connections and gradient clipping are the standard defences.

## A network that learns XOR, in numpy

```python
import numpy as np

rng = np.random.default_rng(0)
X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=float)
y = np.array([[0], [1], [1], [0]], dtype=float)

W1 = rng.normal(0, 1, (2, 8)); b1 = np.zeros(8)
W2 = rng.normal(0, 1, (8, 1)); b2 = np.zeros(1)
sigmoid = lambda z: 1 / (1 + np.exp(-z))
lr = 0.5

for step in range(5000):
    # forward pass
    h = np.tanh(X @ W1 + b1)          # hidden layer
    p = sigmoid(h @ W2 + b2)          # output probability
    # backward pass (binary cross-entropy + sigmoid gives p - y)
    dz2 = (p - y) / len(X)
    dW2, db2 = h.T @ dz2, dz2.sum(0)
    dh = dz2 @ W2.T
    dz1 = dh * (1 - h ** 2)           # derivative of tanh
    dW1, db1 = X.T @ dz1, dz1.sum(0)
    # update
    W1 -= lr * dW1; b1 -= lr * db1
    W2 -= lr * dW2; b2 -= lr * db2

print(np.round(p.ravel(), 3))  # close to [0, 1, 1, 0]
```

Frameworks such as PyTorch and JAX do the backward pass for you with **automatic differentiation**, but every line above is what they compute.

## Optimisers

Plain gradient descent uses one learning rate for every weight and follows the current gradient only. Improvements:

- **SGD with momentum** keeps a running average of past gradients, like a ball rolling downhill. It speeds up along consistent directions and damps zig-zagging.
- **RMSProp** divides each weight's step by a running average of its squared gradients, so weights with large, noisy gradients take smaller steps.
- **Adam** combines momentum and RMSProp-style scaling, with bias correction for the first steps. It is the common default because it works well with little tuning.
- **AdamW** fixes how Adam applies weight decay (L2 regularisation), decoupling it from the adaptive scaling. It is the usual choice for training transformers.

**Learning rate schedules** matter as much as the optimiser. A common recipe is a short **warm-up** (rising from near zero) followed by **cosine** or step decay. Well-tuned SGD with momentum still often generalises slightly better on image tasks; Adam-family optimisers dominate for transformers.

## Regularising deep networks

### Dropout

During training, **dropout** randomly zeroes each hidden unit with probability p (often 0.1 to 0.5) on every forward pass. The network cannot rely on any single unit, so it learns redundant, more general features; it behaves somewhat like averaging many thinned networks. At inference dropout is switched off. Modern "inverted dropout" scales the surviving activations by 1/(1 − p) during training so nothing needs rescaling at test time.

> **Common mistake:** Forgetting to switch the model to evaluation mode (for example `model.eval()` in PyTorch) before inference. Dropout stays active, predictions become random, and batch norm uses the wrong statistics.

### Batch normalisation

**Batch norm** normalises each feature's activations across the mini-batch to mean 0 and variance 1, then applies a learned scale (γ) and shift (β). It allows higher learning rates, makes training less sensitive to initialisation, and adds a mild regularising effect from batch noise. At inference it uses running averages of the mean and variance collected during training, not the statistics of the current batch.

Batch norm depends on batch statistics, so it misbehaves with very small batches and for variable-length sequences. **Layer normalisation** normalises across the features of each single example instead, which is why transformers use it.

### Others

Weight decay (L2), early stopping on validation loss, and data augmentation (random crops, flips, colour jitter for images; noise for audio) are used almost everywhere.

## Convolutional neural networks (CNNs)

Feed a 224 × 224 colour image into a fully connected layer of 64 units and you need 224 × 224 × 3 × 64 ≈ 9.6 million weights for one layer, and the network has no idea that neighbouring pixels are related.

A **convolutional layer** slides small **filters** (say 3 × 3) across the image. Each filter computes a weighted sum over a small patch at every position, producing a **feature map** that lights up wherever its pattern appears. The key ideas:

- **Local connectivity**: each output looks at a small neighbourhood.
- **Weight sharing**: the same filter is used at every position, so an edge detector works anywhere in the image. 64 filters of 3 × 3 over 3 colour channels need only 3 × 3 × 3 × 64 + 64 = **1,792** parameters.
- **Stride and padding** control how far the filter moves and whether the borders are kept.
- **Pooling** (such as 2 × 2 max pooling) shrinks the feature map, adds a little translation tolerance and cuts computation.

Stacking layers builds a hierarchy: early layers detect edges, middle layers textures and parts, deep layers whole objects. **ResNet** introduced **residual (skip) connections**, output = F(x) + x, which let gradients flow straight through and made networks with 100+ layers trainable. Vision transformers now compete with CNNs on large datasets, but CNNs remain common, especially on phones and edge devices.

## Recurrent neural networks (RNNs)

Text, speech and sensor readings are **sequences**. An RNN processes one step at a time and carries a **hidden state** forward: hₜ = f(W·xₜ + U·hₜ₋₁ + b). The same weights are reused at every step, so it handles any length.

Training unrolls the network through time (**backpropagation through time**), and the long product of derivatives makes vanishing gradients severe: a plain RNN struggles to remember anything more than a few dozen steps back. **LSTMs** and **GRUs** add **gates**, small learned switches that decide what to keep, forget and output, plus a cell state that carries information with little decay.

RNNs have a second limit: step t cannot start until step t − 1 finishes, so training cannot be parallelised across the sequence. Transformers removed both problems with attention, which is why they replaced RNNs for most language tasks (see the next article).

## Interview questions

**Q:** Why can't a single perceptron learn XOR?

A perceptron draws one linear decision boundary, and XOR's positive and negative points cannot be separated by a single straight line. Adding a hidden layer with a non-linear activation lets the network build intermediate features that make XOR separable.

**Q:** Explain backpropagation in simple terms.

After a forward pass computes the loss, backpropagation applies the chain rule from the output layer backwards. Each layer receives the gradient of the loss with respect to its output, multiplies by its own local derivative, and passes the result back, collecting gradients for its weights along the way. Gradient descent then uses those gradients to update every weight.

**Q:** What is the vanishing gradient problem and how is it addressed?

Gradients for early layers are products of many local derivatives; if those are small, the product approaches zero and early layers stop learning. ReLU-family activations, good initialisation, batch or layer normalisation, residual connections and gated units like LSTMs all help.

**Q:** Why is ReLU preferred over sigmoid in hidden layers?

ReLU's gradient is 1 for positive inputs, so it does not shrink gradients the way sigmoid does, and it is cheap to compute. Its downside is dead units that output zero for every input, which Leaky ReLU or GELU mitigate.

**Q:** What does dropout do, and what changes at inference time?

During training it randomly zeroes hidden units, forcing the network to learn redundant features and reducing overfitting. At inference dropout is turned off; with inverted dropout the activations were already scaled during training, so no adjustment is needed.

**Q:** How does batch normalisation behave differently in training and inference?

In training it normalises using the current mini-batch's mean and variance and updates running averages. In inference it uses those stored running averages, so a single example's prediction does not depend on other examples in the batch.

**Q:** Why do CNNs need far fewer parameters than fully connected layers for images?

Each filter connects only to a small local patch and the same filter weights are shared across every position. The parameter count depends on filter size and number of filters, not on image size.

**Q:** Adam versus SGD with momentum?

Adam adapts a per-parameter step size using running averages of the gradient and its square, so it converges quickly with little tuning. SGD with momentum is simpler and, when well tuned, sometimes generalises a little better on vision tasks. For transformers, AdamW with warm-up and decay is the standard.

## Further reading

- [3Blue1Brown: Neural networks series](https://www.3blue1brown.com/topics/neural-networks)
- [Andrej Karpathy: Neural Networks, Zero to Hero](https://karpathy.ai/zero-to-hero.html)
- [CS231n: Convolutional Neural Networks for Visual Recognition notes](https://cs231n.github.io/)
- [Deep Learning book by Goodfellow, Bengio and Courville (free online)](https://www.deeplearningbook.org/)
