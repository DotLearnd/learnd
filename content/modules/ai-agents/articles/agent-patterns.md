---
title: Agent patterns - workflows, loops and memory
summary: The difference between a fixed LLM workflow and an agent, the common patterns (chaining, routing, parallel calls, orchestrator and workers, evaluator and optimizer), the agent loop, memory and when not to build an agent.
level: intermediate
minutes: 15
---
"Agent" is the most overused word in AI right now. In an interview, the strongest answer is a precise one: an agent is a system where a model **decides its own next steps**, usually by calling tools in a loop, until it judges the task done. Many good products are not agents at all; they are **workflows**, where the steps are fixed in code and the model fills in each step. Knowing when to use which is what separates an AI engineer from someone who has watched a demo.

## Workflows versus agents

| | Workflow | Agent |
| --- | --- | --- |
| Who decides the steps | Your code | The model |
| Predictability | High | Lower |
| Cost and latency | Known in advance | Varies per task |
| Best for | Well-understood tasks with clear steps | Open-ended tasks where the steps can't be known ahead |
| Testing | Test each step | Test outcomes over many runs |

Start with the simplest thing that works: a single well-prompted call with retrieval and a couple of tools solves a surprising share of problems. Add workflow steps when one call isn't enough, and reach for an agent only when the path genuinely varies from task to task.

## Workflow patterns

### Prompt chaining

Break a task into steps, where each call works on the previous call's output, with checks in between.

```flow
title: Prompt chaining with a gate
Draft -> Check: outline
Check -> Write: passes
Check -> Draft: fails, retry
Write -> Polish: draft
```

Example: write an outline, check in code that it covers every required section, then write the full text, then translate. Each step is easier than the whole, and the gate catches errors early.

### Routing

Classify the input first, then send it to a specialised prompt, tool set or model. A support system might route refund questions to a flow with order tools, technical questions to one with documentation search, and easy greetings to a small cheap model.

### Parallelisation

Run independent calls at the same time and combine them. Two flavours:

- **Sectioning**: split the work, such as reviewing each file of a pull request separately.
- **Voting**: ask the same question several times or with different prompts, then combine, for example flagging content if two of three checks say it breaks a rule.

### Orchestrator and workers

One model plans the subtasks at runtime and hands them to worker calls, then combines the results. Unlike sectioning, the subtasks are not known ahead of time. A coding assistant changing a feature across many files works this way: the orchestrator decides which files need changes, then workers edit each one.

### Evaluator and optimizer

One call produces an answer, another critiques it against clear criteria, and the first revises. This works when you can state what "good" means and the critique really improves the result, such as translating with a checklist of terminology, or tightening a summary to a word limit.

## The agent loop

An agent puts the model in charge of the loop:

```seq
title: The agent loop
actors: User, Agent, Tools
User -> Agent: goal
Agent -> Agent: decide next step
Agent -> Tools: call tool
Tools -> Agent: result
Agent -> Agent: check progress, repeat or stop
Agent -> User: result or question
```

In code, it's the tool-calling loop with three important additions:

1. **A clear goal and stopping condition.** The model needs to know what done looks like.
2. **Limits.** A maximum number of steps, a token or money budget and a time limit. Agents can get stuck repeating a failing action.
3. **Checkpoints with a person.** Before anything risky or irreversible (sending an email, paying, deleting), the agent stops and asks. Good agents also stop and ask when they are unsure what the user wants.

Agents work best on tasks with **feedback from the environment**: code that compiles or fails tests, a search that returns results or nothing, a page that shows an error. The feedback lets the agent notice mistakes and correct course. Tasks with no feedback, where the agent can't tell whether it's right, are where agents drift.

## Planning

Some agents write a plan first and then work through it, updating it as they learn. Writing the plan down (in the context or a scratch file) helps on long tasks and makes the agent's behaviour easier to inspect. A plan should be revisable: the second step's result often changes the third.

## Memory

A model call has no memory, so agents build it:

- **Short-term memory** is the conversation and tool results in the context window. On long tasks it fills up, so agents trim old tool results, summarise earlier steps, or keep notes.
- **Long-term memory** lives outside the model: a database, files or a vector store of past facts, user preferences or earlier work. The agent reads relevant pieces back in when needed, much like retrieval.
- **Working notes**: a file the agent writes as it goes ("tried X, failed because Y; next try Z") so a fresh session can continue without starting over.

Two cautions: memory can store wrong things, so mark where facts came from; and anything read back from memory or from a tool is data, not instructions.

## Multi-agent systems

Several agents with different roles (researcher, writer, reviewer) can split big tasks and work in parallel, each with a fresh context. The cost is coordination: more tokens, harder debugging and new failure modes such as agents repeating each other's work. Use multiple agents when the task naturally splits into independent parts that would overflow one context, not because it sounds impressive.

## Choosing a framework

Frameworks such as LangGraph, the OpenAI Agents SDK, the Claude Agent SDK or CrewAI save boilerplate for loops, state and tracing. They also hide what's happening. A good interview answer: you can build the core loop in plain code in under a hundred lines, you'd use a framework once you need its state handling, tracing or integrations, and you'd still want to see the exact prompts and tool calls it sends.

## A worked example

**Task**: "Find why the nightly sales report is empty and fix it."

A workflow can't do this, because the steps depend on what you find. An agent with tools for reading logs, querying the database and editing code might:

1. Read last night's job log and see "0 rows inserted".
2. Query the source table and find rows exist for yesterday.
3. Read the job's SQL and notice a date filter using UTC while the data is stored in local time.
4. Propose a fix, run the job against a test copy, and see rows appear.
5. Stop and ask a person before changing production.

Each step uses feedback from the previous one, the risky step waits for approval, and a step limit stops it if it goes in circles.

## Interview questions

1. **What's the difference between a workflow and an agent?** Who decides the steps. In a workflow your code does; in an agent the model does, in a loop with tools.
2. **When would you not build an agent?** When the steps are known, when predictability, cost or latency matter most, or when there's no feedback for the agent to check its work. A workflow or a single call is cheaper and easier to test.
3. **How do you stop an agent looping forever?** Step, token, money and time limits; helpful error messages from tools; detection of repeated identical calls; and handing back to a person.
4. **How would you give an agent memory across sessions?** Store facts, preferences and notes outside the model with their source, retrieve the relevant ones per task, and treat them as data rather than instructions.
5. **Describe the orchestrator-workers pattern.** A model breaks a task into subtasks it decides at runtime, delegates them to worker calls and merges the results.

## Further reading

- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) from Anthropic, which describes these patterns.
- [LangGraph documentation](https://langchain-ai.github.io/langgraph/) for graph-based agent workflows.
- [OpenAI Agents SDK](https://openai.github.io/openai-agents-python/).
- [ReAct: synergizing reasoning and acting in language models](https://arxiv.org/abs/2210.03629), the paper behind the think-act-observe loop.
