---
title: LLM calls for engineers - tokens, context, sampling and cost
summary: What actually happens when your code calls a large language model, how tokens and context windows limit you, what temperature does, why calls are slow and how to keep them cheap.
level: beginner
minutes: 13
---
An AI engineer's day is mostly code that calls a model, reads what comes back and decides what to do next. Before agents, retrieval or evals, you need a clear picture of that single call: what goes in, what comes out, what it costs and what can go wrong. After this article you can explain tokens, context windows, sampling settings, streaming, rate limits and cost to an interviewer, and reason about them when designing a feature.

## What a model call is

A chat model is a function that takes a list of messages and returns new text. Most provider APIs look roughly like this:

```python
response = client.messages.create(
    model="some-model-name",
    max_tokens=800,            # upper limit on the reply length
    system="You are a support assistant for Acme. Answer only from the policy text.",
    messages=[
        {"role": "user", "content": "Can I return shoes after 40 days?"},
    ],
)
print(response.content)        # the generated text
print(response.usage)          # input and output token counts
```

Three parts matter:

1. **System prompt.** Standing instructions: role, rules, tone, output format. It applies to the whole conversation.
2. **Messages.** The conversation so far, alternating `user` and `assistant` turns. The model has no memory between calls: if you want it to remember turn 1 in turn 5, you send turn 1 again in turn 5.
3. **Parameters.** Which model, how long the reply may be, how random the sampling is, and whether tools are allowed.

The statelessness surprises people. A chatbot "remembers" only because your code resends the history each time. That is why long conversations get slower and more expensive: every new turn pays again for everything before it.

## Tokens

Models do not read characters or words. Text is split into **tokens**, pieces that are often a whole short word, part of a longer word, a space plus a word, or a punctuation mark. As a rough rule for English, one token is about three quarters of a word, so 1,000 tokens is roughly 750 words. Code, numbers and many non-English scripts use more tokens per word.

Tokens matter for three reasons:

- **Limits.** The context window is measured in tokens.
- **Cost.** Providers charge per million input tokens and per million output tokens, and output tokens usually cost several times more than input tokens.
- **Speed.** The model generates output one token at a time, so a long answer takes longer than a short one.

Always read the token counts the API returns rather than guessing, and log them for every call. They are your cost meter.

## The context window

The **context window** is the most tokens a model can consider at once: system prompt, all messages, any documents you paste in, tool definitions and tool results, plus the reply it is writing. Current models offer large windows, but three things still push you to keep context small:

1. **Cost and latency grow** with input size.
2. **Quality can drop** when the one fact the model needs is buried in a huge prompt. Models tend to use information near the start and end of the context more reliably than the middle.
3. **Everything you add is something the model may follow.** Irrelevant or untrusted text can pull the answer off course.

Good engineers treat context as a budget. They send the instructions, the few documents that matter and a trimmed history, not everything they have. When a conversation grows too long, common fixes are to summarise older turns, drop tool results that are no longer needed, or store facts outside the model and fetch them when relevant.

## Sampling: temperature and friends

At each step the model produces a probability for every possible next token. **Sampling** picks one.

- **Temperature** reshapes those probabilities. Near 0, the most likely token almost always wins, so output is focused and repeatable. Higher values flatten the distribution, so less likely tokens get picked more often, which reads as more varied or creative.
- **Top-p** (nucleus sampling) keeps only the smallest set of tokens whose probabilities add up to p, and samples from those.
- **Max tokens** caps the reply length. If the model hits it, the answer is cut off mid-sentence, and the API tells you the stop reason was the length limit.
- **Stop sequences** end generation when a given string appears.

For extraction, classification or code, use low temperature. For brainstorming, higher. Low temperature does not make the model correct: it just makes it consistently say the same thing, right or wrong.

## Why calls are slow, and streaming

Latency has two parts. **Time to first token** depends on the input length and the provider's load. **Generation time** grows with the number of output tokens. A 2,000-token answer can take many seconds even when the first token arrives quickly.

**Streaming** sends tokens to your code as they are generated, so a user sees the answer appear instead of staring at a spinner. It does not make the total faster, but it makes the wait feel much shorter. In a backend, you stream with server-sent events or a similar mechanism and forward chunks to the browser.

Other latency levers:

- Use a **smaller, faster model** for easy steps such as classification or routing, and the larger model only where it earns its cost.
- **Ask for shorter outputs.** "Answer in at most three sentences" saves real time.
- **Run independent calls in parallel** rather than one after another.
- **Cache.** Many providers can cache a long, repeated prompt prefix (for example the same system prompt and documents on every call) so later calls are cheaper and faster. Your own application can also cache whole answers for repeated questions.

## Rate limits and failures

Providers limit requests per minute and tokens per minute per account. When you exceed a limit you get an HTTP 429 error. Servers also return occasional 5xx errors or time out under load. Production code needs:

- **Retries with exponential backoff and jitter**: wait a little, then longer, with randomness so many clients don't retry in lockstep.
- **Timeouts**, so one stuck call does not hold a user request forever.
- **A fallback**: a different model, a cached answer, or an honest "try again" message.
- **Idempotency** where a call triggers side effects, so a retry does not do something twice.

```python
import random, time

def call_with_retries(fn, attempts=5):
    for i in range(attempts):
        try:
            return fn()
        except RateLimitError:
            time.sleep(min(30, 2 ** i) + random.random())  # backoff with jitter
        except ServerError:
            time.sleep(1 + random.random())
    raise RuntimeError("model unavailable, give the user a clear message")
```

## Cost in practice

Work out cost per feature, not per call. Suppose a support assistant sends a 3,000-token prompt (instructions plus retrieved policy text) and gets a 300-token answer, and you handle 20,000 questions a day. That is 60 million input tokens and 6 million output tokens daily. Multiply by your provider's prices and you have a number to put in a design doc. Then look for the big wins: a smaller model for simple questions, shorter retrieved context, prompt caching for the fixed instructions, and caching answers to the most common questions.

## Hallucinations

A model generates likely-sounding text. When it lacks the facts, it can produce a confident, wrong answer: an invented API parameter, a fake citation, a policy that does not exist. This is called **hallucination**. You reduce it, you do not eliminate it:

- Give the model the source material (retrieval) and tell it to answer only from it and say "I don't know" otherwise.
- Ask for citations to the provided sources, then check that cited passages exist.
- Use tools for facts that change or must be exact: prices, stock, dates, account data.
- Validate outputs in code wherever you can.

## Interview questions

1. **Why does a long chat get slower and more expensive over time?** Because the model is stateless, every new turn resends the whole history, so input tokens keep growing. Summarising or trimming older turns controls it.
2. **When would you set temperature near 0?** For extraction, classification, code and anything you want repeatable. Mention that it improves consistency, not truth.
3. **How would you cut the cost of an LLM feature by half?** Measure tokens first, then route easy requests to a smaller model, shorten retrieved context, cache the fixed prompt prefix, cap output length and cache frequent answers.
4. **The API keeps returning 429 at peak hours. What do you do?** Backoff with jitter, a queue to smooth bursts, per-user limits, a fallback model, and ask the provider for a higher limit if the traffic is real.
5. **What is the context window, and is bigger always better?** The token limit for everything in one call. Bigger helps, but cost, latency and attention to buried details still argue for sending only what matters.

## Further reading

- [Anthropic documentation](https://docs.anthropic.com/) on messages, streaming, prompt caching and token counting.
- [OpenAI API documentation](https://platform.openai.com/docs) for the same ideas in another provider's API.
- [The Illustrated Transformer](https://jalammar.github.io/illustrated-transformer/) by Jay Alammar, if you want to see what happens inside the model.
