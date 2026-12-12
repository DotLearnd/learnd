---
title: What forward deployed engineers do
summary: The forward deployed engineer role explained - where it came from, how it differs from software, solutions and support engineering, what a typical week looks like and which skills companies hire for.
level: beginner
minutes: 12
---
A **forward deployed engineer (FDE)** is a software engineer who works directly with a customer to make a product actually solve that customer's problem. Instead of building one feature for millions of users from a distance, an FDE sits close to a few important customers, learns their systems and goals, and writes the code, integrations and workflows that get real value out of the product. The title was made famous by Palantir and has spread fast through AI companies, because getting an AI product to work inside a real company is mostly about messy data, existing systems and changing requirements.

## Why the role exists

Powerful platforms rarely work out of the box. A bank buying an AI platform still needs it connected to its document stores, its permissions model and its approval process. A hospital needs it to respect its data rules and fit how clinicians already work. Somebody has to bridge the gap between "the product can do this in a demo" and "this team uses it every day and trusts it". That bridge is the FDE.

Done well, FDE work also feeds the product. The FDE sees the same integration built for the fifth customer and pushes the core product team to make it a feature, so the sixth customer gets it for free.

## How it compares to nearby roles

| Role | Main focus | Writes production code? | Works with customers? |
| --- | --- | --- | --- |
| Software engineer | Core product for all users | Yes, most of the day | Rarely |
| Forward deployed engineer | Making the product succeed at specific customers | Yes, often a lot | Constantly |
| Solutions or sales engineer | Demos, technical questions during sales | Some, mostly prototypes | Before the sale |
| Support engineer | Fixing problems users report | Sometimes | After issues appear |
| Consultant | Advice and process | Sometimes | Constantly |

The FDE is the one who is both deeply technical and accountable for the customer's outcome. You're judged on whether the customer gets results, not only on whether your code is clean.

## A typical week

- **Monday**: call with the customer's operations lead to review last week's pilot results; agree the next two priorities.
- **Tuesday**: build a connector that pulls their case data from an internal API into the platform, with their security team reviewing access.
- **Wednesday**: debug why the extraction pipeline fails on scanned documents from one region; find a different encoding and fix the parser.
- **Thursday**: run a working session with five end users, watch how they use the tool, and change the workflow based on what confused them.
- **Friday**: write up what you built, file two product requests with the core team, and plan next week.

Some weeks are spent on site with the customer, some fully remote. Expect context switching between code, meetings and writing.

## Skills companies hire for

1. **Strong general engineering.** You'll write backend services, data pipelines, scripts and some frontend, often in Python and TypeScript, with SQL everywhere. Interviews usually include standard coding rounds.
2. **Learning unfamiliar systems quickly.** Every customer has a different stack, and you'll read their code, logs and docs to find your way.
3. **Data handling.** Cleaning, joining and validating real-world data is a large share of the work.
4. **Communication.** Explaining trade-offs to non-engineers, writing clear updates, saying no or "not yet" politely and with a reason.
5. **Product sense and judgement.** Deciding what to build now, what to fake for a pilot, what to push into the core product, and what not to do at all.
6. **Ownership under ambiguity.** Requirements are vague and change. FDEs who thrive turn a fuzzy goal into a small first version, ship it, and improve it with feedback.
7. **For AI companies:** prompting, retrieval, tool calling and evaluation, because much FDE work today is getting LLM features to work reliably on the customer's data.

## The FDE mindset

- **Outcome over output.** A clever integration nobody uses is a failure. Measure what changed for the customer: hours saved, cases closed, errors caught.
- **Start small and visible.** Get one workflow working end to end for one team before scaling.
- **Leave things maintainable.** Customers outlive your engagement. Document what you built, test it and hand it over properly.
- **Be the customer's advocate inside your company, and your company's advocate with the customer.** Both sides need to trust you.

## Pros and cons of the role

Pros: fast learning across many systems and industries, visible impact, close to the business, a strong path into product management, founding a company or senior engineering. Cons: travel and context switching, pressure from customer deadlines, and code that is sometimes one-off rather than reusable. Some people love the variety; others prefer deep, long-term work on one system.

## How interviews usually look

- A **coding round** at the level of a normal software engineering interview.
- A **decomposition or case round**: "A logistics company wants to predict late deliveries using our platform. How would you approach the first month?"
- A **debugging round** in unfamiliar code or data.
- A **customer or communication round**, sometimes role-played: explaining a delay, pushing back on a request, or running discovery.
- **Behavioural questions** focused on ownership, ambiguity and working with difficult stakeholders.

The fde-interviews article in this subject goes through each of these in detail.

## Interview questions

1. **How is an FDE different from a solutions engineer?** Solutions engineers mainly support the sale with demos and prototypes; FDEs build production solutions after (and sometimes during) the sale and own the customer's outcome.
2. **What would you do in your first week with a new customer?** Meet the stakeholders, learn their goal and how success will be measured, map their systems and data, find one workflow to deliver end to end, and agree a short plan.
3. **How do you decide whether to build something custom or ask the product team for a feature?** If several customers need it and it fits the product's direction, push it to the product; if it's unique and urgent, build it at the edge cleanly, and document it.
4. **Tell me about a time you learned a system quickly.** Use STAR: the situation, what made it unfamiliar, how you read code, logs and docs, who you asked, and the result.
5. **What makes a customer engagement successful?** A clear measurable goal, early working results, users who actually adopt it, and a maintainable handover.

## Further reading

- [Palantir careers page for forward deployed software engineers](https://www.palantir.com/careers/), for the original description of the role.
- [The Pragmatic Engineer](https://newsletter.pragmaticengineer.com/), which has covered how forward deployed teams work at AI companies.
- [Y Combinator Startup School](https://www.startupschool.org/), for the product and customer thinking FDEs use daily.
