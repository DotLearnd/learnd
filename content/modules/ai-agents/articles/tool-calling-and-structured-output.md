---
title: Tool calling and structured output
summary: How a model asks your code to run a function, how you describe tools well, how the call-and-result loop works, and how to get reliable JSON out of a model.
level: intermediate
minutes: 14
---
A model on its own can only produce text. **Tool calling** (also called function calling) is what lets it look up an order, query a database, send a message or run code. It is the single most important building block of agents, and interviewers for AI engineer roles expect you to explain it clearly, including what can go wrong.

## The idea in one sentence

You describe some functions to the model; when it decides one would help, it replies with a structured request naming the function and its arguments; your code runs the function and sends the result back; the model then continues with that new information.

The model never runs anything itself. Your code is always the one that executes, which is exactly why your code is also where safety checks belong.

```flow
title: One tool call round trip
User -> App: question
App -> Model: messages + tool definitions
Model -> App: tool request (name, arguments)
App -> Tool: run with checked arguments
Tool -> App: result
App -> Model: tool result
Model -> App: final answer
App -> User: answer
```

## Describing a tool

A tool definition has three parts: a name, a description and a schema for its inputs, usually written as JSON Schema.

```python
get_order_status = {
    "name": "get_order_status",
    "description": (
        "Look up the current status of one customer order by its order id. "
        "Use this when the user asks where an order is or whether it shipped. "
        "Returns status, carrier and estimated delivery date."
    ),
    "input_schema": {
        "type": "object",
        "properties": {
            "order_id": {
                "type": "string",
                "description": "The order id, like 'A-10293'. Ask the user if you don't have it.",
            }
        },
        "required": ["order_id"],
    },
}
```

The description is a prompt. The model decides whether and how to call a tool almost entirely from the name and description, so write them like documentation for a new colleague:

- Say **what it does**, **when to use it** and **what it returns**.
- Say **when not to use it**, if there is a similar tool.
- Describe every parameter, its format and an example.
- Keep names specific: `search_help_articles` beats `search`.
- Prefer a few well-designed tools over dozens of tiny overlapping ones. Too many similar tools confuse the model and fill the context window.

## The loop

A single question may need several tool calls. The standard loop is:

```python
messages = [{"role": "user", "content": question}]

while True:
    response = client.messages.create(model=MODEL, tools=TOOLS, messages=messages, max_tokens=1000)
    messages.append({"role": "assistant", "content": response.content})

    calls = [block for block in response.content if block.type == "tool_use"]
    if not calls:
        break                      # the model answered in text; we're done

    results = []
    for call in calls:
        output = run_tool(call.name, call.input)   # your code, with checks
        results.append({"type": "tool_result", "tool_use_id": call.id, "content": output})
    messages.append({"role": "user", "content": results})

print(final_text(response))
```

Notice the details interviewers like to probe:

- Each tool result is linked back to the request by an **id**, because the model may request several tools in one turn (parallel tool calls).
- The loop needs a **maximum number of steps** so a confused model can't loop forever.
- Errors are sent back as results too. If the order id doesn't exist, return a clear message such as "No order found with id A-99. Ask the user to check it." The model can then recover, ask the user, or try something else.

## Validating arguments

The model produces arguments; it does not guarantee they are valid or safe. Treat them like user input from the internet:

1. **Validate against the schema** (types, required fields, allowed values). Libraries such as Pydantic in Python or Zod in TypeScript make this short.
2. **Check permissions in code.** If the user may only see their own orders, the tool must check that the order belongs to the signed-in user. Never rely on the prompt saying "only look up the user's own orders".
3. **Limit side effects.** Read-only tools are low risk. Tools that send, pay, delete or change data should require confirmation, run with the narrowest permissions possible, and be idempotent so a retry does not repeat the action.
4. **Bound the output.** A tool that returns 50,000 rows will blow up the context window. Paginate, summarise or truncate, and say in the result that you did.

## Structured output

Often you don't need a tool at all; you need the model's answer in a precise shape, such as JSON matching a schema, so your program can use it. Ways to get it, from weakest to strongest:

1. **Ask in the prompt** and give an example. Works surprisingly often, fails occasionally with extra prose or a missing field.
2. **Use the provider's JSON or structured-output mode**, which constrains generation to valid JSON or to your schema.
3. **Use a tool definition as the schema** and force the model to call that tool. The arguments are your structured output.
4. **Always validate in code**, and on failure retry once with the validation error included ("field `amount` must be a number"). If it still fails, fall back gracefully.

```python
from pydantic import BaseModel, ValidationError

class Ticket(BaseModel):
    category: str          # one of: billing, bug, account, other
    urgency: int           # 1 to 3
    summary: str

def parse_ticket(raw_json: str) -> Ticket | None:
    try:
        return Ticket.model_validate_json(raw_json)
    except ValidationError as err:
        log.warning("bad model output: %s", err)
        return None
```

Two design tips make structured output more reliable. Use **enums** for categories rather than free text, so the model picks from a fixed list. And if you want reasoning, add a `reasoning` field **before** the answer field so the model thinks first and then commits, rather than justifying an answer it already chose.

## Choosing between a tool and plain text

Use a tool when the model needs **fresh or private data** (orders, calendar, database), needs to **take an action**, or needs **exact computation** (dates, money, maths). Let the model answer directly when the task is language: summarising, rewriting, classifying, explaining. A common mistake is asking the model to do arithmetic or look up a price from memory; give it a calculator or a pricing tool instead.

## Common failure modes

| Problem | Likely cause | Fix |
| --- | --- | --- |
| Model never calls the tool | Vague description, or it thinks it knows the answer | Say when to use it; say facts must come from the tool |
| Wrong tool chosen | Overlapping tools | Merge them or say clearly when to use each |
| Invented arguments | Missing info | Tell it to ask the user when a required value is missing |
| Endless loop | Errors with no guidance | Return helpful error text; cap steps |
| Huge tool result | No limits | Paginate, truncate, summarise |
| Unsafe action | Trusting the prompt | Permission checks and confirmation in code |

## Interview questions

1. **Walk me through what happens when a model "calls a function".** It returns a structured request; your code validates and runs it, sends back the result with the matching id, and the model continues. The model never executes code itself.
2. **How do you stop a support agent from reading another customer's orders?** Authorisation in the tool itself, using the signed-in user's identity from your session, not from the model's arguments or the prompt.
3. **The model returns invalid JSON 2% of the time. What do you do?** Use structured-output mode or a forced tool call, validate with a schema library, retry once with the error, and log failures to find patterns.
4. **How would you design tools for an agent that manages a calendar?** A small set with clear names (`find_free_slots`, `create_event`, `move_event`), precise schemas, read-only tools separated from writes, and confirmation before anything that invites other people.
5. **Why put a reasoning field before the answer in a schema?** Generation is left to right, so the model reasons before it commits to an answer, which tends to improve accuracy.

## Further reading

- [Anthropic tool use documentation](https://docs.anthropic.com/en/docs/build-with-claude/tool-use/overview).
- [OpenAI function calling guide](https://platform.openai.com/docs/guides/function-calling).
- [JSON Schema getting started](https://json-schema.org/learn/getting-started-step-by-step).
- [Pydantic documentation](https://docs.pydantic.dev/).
