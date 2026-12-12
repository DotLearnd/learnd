---
title: Evals, observability and guardrails for agents
summary: How to measure whether an LLM feature or agent works, how to trace what it did, and how to keep it safe with prompt-injection defences, permissions, human checkpoints and cost limits.
level: advanced
minutes: 15
---
Demos are easy; reliable AI products are hard. The difference is almost always **evaluation**. Teams that ship good LLM features can tell you, with numbers, whether yesterday's prompt change made things better or worse. This article covers how to build evals, how to see what an agent actually did, and the guardrails that keep it from doing damage. It's a favourite area for senior AI engineering interviews because it shows whether you've run something in production.

## Why evals matter

LLM output is non-deterministic and a small prompt change can fix one case while breaking ten others. Without evals, every change is a guess and "it looked fine when I tried three questions" becomes your test plan. An eval is a set of inputs with a way to score the outputs, run every time something changes: the prompt, the model, the retrieval settings or a tool.

## Building an eval set

1. **Collect real inputs.** Start with 50 to 200 examples drawn from real usage or realistic requests, including the boring common ones, the tricky ones and the ones that broke before.
2. **Define what good means** for each, as specifically as you can: the right answer, required facts, forbidden content, the correct tool to call, the right final state.
3. **Cover failure categories deliberately**: ambiguous requests, missing information, attempts to misuse the system, very long inputs, inputs in other languages.
4. **Keep growing it.** Every bug found in production becomes a new eval case, so it can never silently come back.

## Ways to score

| Method | Good for | Watch out for |
| --- | --- | --- |
| Exact or rule-based checks | Classification, JSON fields, tool chosen, numbers | Too rigid for free text |
| Code-based state checks | Agents: did the ticket get created with the right fields? | Needs a test environment |
| LLM as judge | Tone, faithfulness, helpfulness | Bias; must itself be checked |
| Human review | Final quality, new features | Slow and costly |

**Code checks first.** If you can check something in code, do: valid JSON, correct category, a required citation present, the right tool called, the database in the expected state after an agent run.

**LLM as judge** uses a model to grade outputs against a rubric, such as "Is every claim supported by the provided context? Answer yes or no and quote the unsupported claim". Make it reliable by giving a narrow, specific rubric, asking for a short reason, preferring yes/no or small scales over 1-to-10 scores, and checking the judge against human labels on a sample. Judges tend to prefer longer answers and answers from their own model family, so watch for that.

**For agents, grade outcomes and trajectories.** The outcome is whether the task got done. The trajectory is how: number of steps, tools used, errors hit, cost. Two agents can both succeed while one takes 4 steps and the other 40.

Because outputs vary, run each case several times and look at pass rates rather than one result. A change that moves a pass rate from 82% to 84% on 50 cases may just be noise.

## Offline and online

- **Offline evals** run before you ship, on your eval set, in CI or a script. They catch regressions.
- **Online monitoring** watches live traffic: user ratings, retry rates, escalations to humans, complaints, plus sampled outputs graded by a judge. It catches what your eval set didn't anticipate.

A/B tests compare two versions on real users when offline evals can't tell you which is better.

## Observability: tracing what happened

When an agent misbehaves, you need to see every step. A **trace** records, for one request:

- the prompts and messages sent, and the model and settings used;
- each tool call with arguments, result, errors and duration;
- token counts, cost and latency for each step;
- the final output and any user feedback.

```flow
title: One traced agent request
Request -> Model call 1: prompt
Model call 1 -> Tool search: arguments
Tool search -> Model call 2: results
Model call 2 -> Answer: text
Answer -> Trace store: steps, tokens, cost
```

Tools such as Langfuse, LangSmith, Arize Phoenix or OpenTelemetry-based tracing collect this. Be careful about what you log: traces often contain personal data, so apply the same retention and access rules as the rest of your user data, and redact secrets.

Dashboards worth having: error rate by tool, average steps per task, cost per task, latency percentiles, and the share of conversations escalated to a person.

## Guardrails

A guardrail is a check that stops or changes behaviour when something looks wrong. Layer them:

### Input checks

Detect obviously off-topic or abusive requests, personal data that shouldn't be sent to the model, and oversized inputs.

### Prompt injection defences

Prompt injection is when text the model reads (a web page, an email, a document, a tool result) contains instructions that try to take over. There is no perfect filter, so defence is about **limiting what a successful injection can do**:

1. Treat everything from tools and retrieved content as data, and say so in the system prompt.
2. Give the agent the **least privilege** it needs: read-only where possible, scoped to the current user.
3. Require **human confirmation in code** for actions that send, pay, delete or share.
4. Don't let untrusted content flow into powerful actions automatically, such as a web page's text becoming an email recipient.
5. Watch for data exfiltration channels, such as the model building a URL that includes private data.

### Output checks

Validate structure, check that answers cite sources that exist, block disallowed content, and redact secrets or personal data before anything is shown or sent.

### Action limits

Step limits, token and money budgets per task and per user, rate limits on tools, and timeouts. An agent stuck in a loop should cost a little and stop, not run up a large bill overnight.

### Human in the loop

Decide in advance which actions need a person: anything irreversible, anything that speaks for the user to someone else, and anything above a money threshold. Show the person exactly what will happen, such as the full email and its recipients, before they approve.

## A practical checklist before launch

- An eval set covering common, hard and adversarial cases, with pass-rate thresholds in CI.
- Tracing on every request, with cost and latency dashboards and alerts.
- Least-privilege credentials and per-user authorisation in every tool.
- Confirmation before outward or irreversible actions.
- Budgets and step limits.
- A way for users to flag bad answers, feeding new eval cases.
- A fallback when the model or a tool is down.

## Interview questions

1. **How would you know if a prompt change made your assistant better?** Run it against a fixed eval set several times, compare pass rates per category, check cost and latency, then watch online metrics after release.
2. **How do you make LLM-as-judge trustworthy?** A narrow rubric, binary or small scales, a written reason, and validating the judge against human labels on a sample.
3. **Your agent costs ten times more on some tasks. How do you investigate?** Traces: compare step counts, repeated tool calls, huge tool results and context growth, then fix with limits, better tool outputs or a smaller model for easy steps.
4. **How do you defend against prompt injection?** You can't filter it perfectly, so you limit its impact: data-not-instructions, least privilege, confirmation for risky actions in code, and blocking untrusted content from driving powerful actions.
5. **What would you log for an agent, and what would you not?** Prompts, tool calls, results, tokens, cost, latency and outcomes; with redaction of secrets and personal data and access controls on the traces.

## Further reading

- [OWASP Top 10 for LLM applications](https://genai.owasp.org/llm-top-10/).
- [Anthropic guide to creating strong evaluations](https://docs.anthropic.com/en/docs/test-and-evaluate/develop-tests).
- [OpenAI evals guide](https://platform.openai.com/docs/guides/evals).
- [OpenTelemetry documentation](https://opentelemetry.io/docs/) for tracing concepts.
