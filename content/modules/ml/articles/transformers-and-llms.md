---
title: Transformers and large language models
summary: How attention works, what tokenisation does, how LLMs are pre-trained and fine-tuned, how text is decoded, and why models hallucinate. With attention and sampling coded in numpy.
level: advanced
minutes: 17
---
Every AI team now asks some version of "explain how an LLM works". A good answer goes beyond "it predicts the next word": you should be able to describe attention, tokenisation, the training stages, decoding settings and the limits. After this article you can explain self-attention with the actual formula, compare encoder and decoder models, describe pre-training versus fine-tuning, choose decoding parameters, and discuss evaluation and hallucination sensibly.

## The problem attention solves

Take the sentence "The bank approved the loan because **it** had enough deposits." To understand "it", a model must link it to "bank", several words back. RNNs carry information forward one step at a time, so distant links fade, and they cannot process positions in parallel.

**Attention** lets every token look directly at every other token and decide how much each one matters to it. The 2017 paper "Attention Is All You Need" built the **transformer** entirely from attention and feed-forward layers, with no recurrence. Training became massively parallel, and that made today's large models possible.

## Self-attention, step by step

Each token starts as a vector, its **embedding**. For every token the layer computes three new vectors by multiplying the embedding by three learned matrices:

- **Query (Q)**: what this token is looking for.
- **Key (K)**: what this token offers, used for matching.
- **Value (V)**: the information this token passes on if chosen.

Then:

Attention(Q, K, V) = softmax(Q·Kᵀ / √dₖ) · V

1. **Q·Kᵀ** gives a score for every pair of tokens: how well token i's query matches token j's key.
2. Divide by **√dₖ** (the key dimension). Without it, dot products grow with dimension, softmax becomes extremely peaked and gradients vanish.
3. **Softmax** each row so the weights for one token sum to 1.
4. Multiply by **V**: each token's output is a weighted average of all tokens' values.

For "it", the weight on "bank" should come out high, so its output vector absorbs information about the bank.

```python
import numpy as np

def softmax(x, axis=-1):
    x = x - x.max(axis=axis, keepdims=True)   # for numerical stability
    e = np.exp(x)
    return e / e.sum(axis=axis, keepdims=True)

def attention(Q, K, V, causal=False):
    d_k = Q.shape[-1]
    scores = Q @ K.T / np.sqrt(d_k)            # (n, n) similarity of every pair
    if causal:                                 # block attention to future tokens
        n = scores.shape[0]
        scores = np.where(np.tril(np.ones((n, n))) == 1, scores, -np.inf)
    weights = softmax(scores)                  # each row sums to 1
    return weights @ V, weights

rng = np.random.default_rng(0)
n, d_model, d_k = 4, 8, 4                      # 4 tokens
X = rng.normal(size=(n, d_model))              # token embeddings
W_q, W_k, W_v = (rng.normal(size=(d_model, d_k)) for _ in range(3))
out, w = attention(X @ W_q, X @ W_k, X @ W_v, causal=True)
print(np.round(w, 2))                          # lower-triangular weights
```

### Multi-head attention

One attention computation can only capture one kind of relationship at a time. **Multi-head attention** runs several (say 8 to 128) smaller attention heads in parallel, each with its own Q, K, V matrices, then concatenates and projects their outputs. One head might track grammar, another which noun a pronoun refers to.

### Position

Attention by itself treats the input as a bag of tokens: shuffle the words and the scores are the same. Transformers add **positional information**: the original paper used fixed sine and cosine patterns, some models learn position embeddings, and many modern LLMs use **rotary position embeddings (RoPE)**, which rotate Q and K by an angle that depends on position so that scores reflect relative distance.

### The transformer block

A block is: multi-head attention, then a position-wise **feed-forward network** (two linear layers with an activation like GELU), each wrapped with a **residual connection** and **layer normalisation**. Models stack dozens of these blocks. Many researchers think of attention as moving information between tokens and the feed-forward layers as storing much of the model's knowledge.

### Cost

Attention compares every token with every other, so compute and memory grow as **O(n²)** in sequence length n. Doubling the context roughly quadruples attention cost. This is why long context windows are expensive and why so much engineering (efficient attention kernels, sparse or sliding-window attention, KV caching) targets this term.

## Three families of transformers

| Family | Attention | Trained to | Good at | Classic examples |
|---|---|---|---|---|
| Encoder-only | Bidirectional: every token sees all others | Fill in masked words | Classification, embeddings, search | BERT |
| Decoder-only | Causal: each token sees only earlier tokens | Predict the next token | Text generation, chat, code | GPT family and most modern LLMs |
| Encoder-decoder | Encoder bidirectional, decoder causal plus cross-attention | Map input text to output text | Translation, summarisation | Original transformer, T5 |

The **causal mask** in the code above is what makes a decoder: setting scores to −∞ for future positions forces their weights to zero.

## Tokenisation

Models do not read characters or whole words; they read **tokens**. Most LLMs use subword schemes such as **byte-pair encoding (BPE)**: start from bytes or characters and repeatedly merge the most frequent adjacent pair into a new token, until the vocabulary reaches a target size (tens of thousands to a few hundred thousand). Common words become one token, rare words split into pieces: "unbelievably" might become "un", "believ", "ably".

Why interviewers care:

- **Cost and limits are in tokens.** For English, one token is roughly three-quarters of a word. Text in Hindi, Tamil and many other languages often needs noticeably more tokens for the same meaning, which costs more and uses more of the context window.
- **Odd failures** such as miscounting letters in a word or struggling with long numbers partly come from the model seeing chunks, not characters.
- The **context window** is the maximum number of tokens (prompt plus output) the model can handle at once.

## How LLMs are trained

```flow
title: From raw text to an assistant
Web text and code -> Pre-training: predict the next token
Pre-training -> Base model
Base model -> Supervised fine-tuning: instruction and answer pairs
Supervised fine-tuning -> Preference tuning: RLHF or DPO
Preference tuning -> Chat model
Chat model -> Your fine-tuning: optional, domain data
note: Pre-training costs by far the most compute; later stages shape behaviour, format and safety.
```

1. **Pre-training.** A decoder model reads trillions of tokens and learns to predict the next token. This is **self-supervised**: the text supplies its own labels. The result, a **base model**, knows a great deal of language and facts but simply continues text; ask it a question and it might answer with more questions.
2. **Supervised fine-tuning (SFT)** on curated examples of instructions and good responses teaches it to follow instructions and to answer in a helpful format.
3. **Preference tuning.** Humans (or AI feedback guided by written principles) compare pairs of responses. **RLHF** trains a reward model on those comparisons and then optimises the LLM against it with reinforcement learning; **DPO** (direct preference optimisation) skips the separate reward model and learns from the preference pairs directly. This stage improves helpfulness, honesty and safety.

### Fine-tuning for your own use

Full fine-tuning updates every weight, which for billions of parameters needs a lot of GPU memory. **Parameter-efficient fine-tuning** such as **LoRA** freezes the original weights and learns small low-rank matrices added to some layers, often well under 1% of the parameters. QLoRA does the same on a quantised (compressed) base model to save more memory.

> **Tip:** In interviews, say you would try **prompting** first, then **retrieval (RAG)** if the model lacks knowledge, and **fine-tuning** when you need a consistent style, format or a narrow skill that prompting cannot reliably produce. Fine-tuning is a poor way to inject frequently changing facts.

## Embeddings

An **embedding** is a vector that represents meaning, so similar things end up close together. Inside an LLM, each token has an embedding. Separately, **embedding models** (often encoder-style) map a whole sentence or paragraph to one vector, typically a few hundred to a few thousand numbers. You compare them with **cosine similarity**. "How do I reset my UPI PIN?" and "Forgot UPI PIN, what to do" land close together even with few shared words. This powers semantic search, clustering, recommendations and RAG.

## Decoding: turning scores into text

At each step the model outputs a **logit** (score) for every token in the vocabulary. Softmax turns these into probabilities, and a decoding strategy picks one token, appends it, and repeats.

- **Greedy**: always take the most likely token. Deterministic, but prone to dull or repetitive text.
- **Beam search**: keep the k best partial sequences. Good for translation, rarely used for open chat.
- **Temperature**: divide logits by T before softmax. T < 1 sharpens the distribution (more focused); T > 1 flattens it (more random). T near 0 behaves like greedy.
- **Top-k**: sample only from the k most likely tokens.
- **Top-p (nucleus)**: sample from the smallest set of tokens whose probabilities add up to p, such as 0.9. The set grows when the model is unsure and shrinks when it is confident.

```python
import numpy as np

def sample(logits, temperature=1.0, top_p=1.0, rng=np.random.default_rng()):
    if temperature == 0:
        return int(np.argmax(logits))          # greedy
    z = np.asarray(logits) / temperature
    p = np.exp(z - z.max()); p /= p.sum()
    order = np.argsort(p)[::-1]                # most likely first
    keep = np.cumsum(p[order]) - p[order] < top_p   # smallest set reaching top_p
    p_kept = np.zeros_like(p); p_kept[order[keep]] = p[order[keep]]
    return int(rng.choice(len(p), p=p_kept / p_kept.sum()))

logits = [2.0, 1.0, 0.5, -1.0]                 # scores for 4 candidate tokens
print(sample(logits, temperature=0))           # always 0
print(sample(logits, temperature=0.7, top_p=0.9))
```

Use low temperature for extraction, classification and code; higher for brainstorming. Generating token by token is why output is slow compared with reading the prompt: the prompt is processed in parallel, but each output token needs a forward pass. A **KV cache** stores the keys and values of earlier tokens so each new step only computes attention for the newest token.

## Prompting

- **Zero-shot**: just give the instruction.
- **Few-shot**: include a few input-output examples; the model copies the pattern (in-context learning, no weights change).
- **Ask for reasoning**: asking the model to work step by step (chain of thought) improves multi-step problems; many 2026-era models are trained to reason before answering.
- **Be specific**: state the role, audience, format and constraints, and give the relevant context. Ask for structured output such as JSON when code will parse it.
- **System prompts** set persistent behaviour for a conversation.

## Evaluating LLMs

Public **benchmarks** (multiple-choice knowledge tests, maths and coding sets) give a rough comparison, but suffer from **contamination**: test questions may have leaked into the training data. For a product, build your own **evaluation set** from real user tasks with expected answers or grading rubrics. Grade with exact checks where possible (does the JSON parse, does the code pass tests), **LLM-as-judge** for open-ended answers (check it agrees with human graders), and human review for a sample. Re-run the eval every time you change the prompt, the model or the retrieval.

## Hallucination

A **hallucination** is fluent, confident output that is false or unsupported, such as an invented citation or a wrong API parameter. It happens because the model is trained to produce plausible continuations, not to check facts; knowledge from training may be missing, outdated or blurred together; and training that rewards answering over saying "I don't know" encourages guessing.

Mitigations: ground answers in retrieved documents (RAG) and ask for citations; tell the model it may say it does not know; lower the temperature for factual tasks; validate outputs with code, schemas or a second check; keep humans in the loop for high-stakes decisions. None of these removes the risk entirely, so design the product assuming some answers will be wrong.

## Interview questions

**Q:** Explain self-attention.

Each token is projected into a query, key and value. Scores between every query and every key, scaled by √dₖ and softmaxed, give weights saying how much each token should attend to each other token. Each token's output is the weighted sum of the values, so it mixes in information from the relevant parts of the sequence.

**Q:** Why divide by √dₖ in attention?

Dot products of random vectors grow in magnitude with their dimension. Large scores push softmax into a nearly one-hot region where gradients are tiny; scaling keeps the scores in a range where training is stable.

**Q:** What is the difference between BERT-style and GPT-style models?

BERT is encoder-only with bidirectional attention and is trained by predicting masked words, so it is strong for understanding tasks and embeddings. GPT-style models are decoder-only with a causal mask and are trained to predict the next token, so they generate text.

**Q:** What do temperature and top-p control?

Temperature rescales the logits: lower makes the model pick likely tokens more consistently, higher adds randomness. Top-p restricts sampling to the smallest set of tokens whose cumulative probability reaches p, cutting off the unlikely tail.

**Q:** When would you fine-tune instead of prompting or using RAG?

When you need consistent behaviour that prompting cannot reliably produce, such as a strict output style, a domain-specific skill, or a smaller cheaper model matching a larger one on a narrow task. For knowledge that changes, RAG is usually better because you can update documents without retraining.

**Q:** Why do LLMs hallucinate and how do you reduce it?

They generate statistically plausible text rather than verified facts, and training often rewards confident answers. Grounding with retrieval, asking for citations, allowing "I don't know", lowering temperature and validating outputs all reduce it.

**Q:** Why is a long context window expensive?

Self-attention compares every token with every other, so compute and memory grow quadratically with sequence length, and the KV cache grows linearly with it for every request. Longer prompts also cost more because pricing is per token.

**Q:** What is LoRA?

A parameter-efficient fine-tuning method that freezes the pre-trained weights and learns small low-rank update matrices for selected layers. It needs far less memory and storage, and you can keep many task-specific adapters for one base model.

## Further reading

- [Attention Is All You Need (original paper)](https://arxiv.org/abs/1706.03762)
- [The Illustrated Transformer by Jay Alammar](https://jalammar.github.io/illustrated-transformer/)
- [Hugging Face Learn: free courses on transformers and LLMs](https://huggingface.co/learn)
- [Andrej Karpathy: Neural Networks, Zero to Hero (builds a GPT from scratch)](https://karpathy.ai/zero-to-hero.html)
