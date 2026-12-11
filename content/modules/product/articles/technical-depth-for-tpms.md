---
title: Technical depth for TPMs - the web, APIs, system design, estimation, tech debt and releases
summary: The technical knowledge a technical product or program manager is expected to speak to - how a web request travels, what APIs are and how they break, system design trade-offs, estimating engineering effort, managing technical debt, and running a release train.
level: intermediate
minutes: 16
---
A technical product manager or technical program manager (TPM) does not write production code every day, but they must follow an architecture discussion, ask the question that exposes a risk, and explain a technical trade-off to a non-technical leader. Interviews test this directly: "Explain what happens when a user opens our app", "How would you estimate this project?", "How do you handle tech debt?". After this article you can answer each of these with the right vocabulary and a concrete example.

## How the web works, at the level a TPM needs

A user in Pune opens a shopping app and taps "My orders". Here is the journey of that request, simplified.

```seq
title: One request from a phone to the database and back
actors: App, DNS, CDN, Load balancer, API server, Database
App -> DNS: where is api.shop.example?
DNS --> App: IP address of the nearest edge
App -> CDN: GET /v1/orders (over HTTPS)
note: Static files such as images are served from the CDN edge close to the user. Personal data like orders is not cached there.
CDN -> Load balancer: forward to origin
Load balancer -> API server: pick a healthy server
API server -> Database: SELECT orders for user 42
Database --> API server: rows
API server --> App: 200 OK with JSON
note: Every hop adds latency and is a place things can fail. Most incidents live at one of these arrows.
```

What each piece means for product decisions:

- **DNS** turns a name into an address. Misconfigured DNS can take a whole product offline.
- **HTTPS** encrypts the connection with TLS; certificates expire, and an expired certificate is a classic outage.
- **CDN** (content delivery network) caches static content close to users. It is why images load fast in Guwahati even if servers are in Mumbai.
- **Load balancer** spreads traffic over many servers and removes unhealthy ones.
- **Application (API) servers** run the business logic. They are usually **stateless**, so you can add more to handle more traffic.
- **Database** stores the data; it is usually the hardest part to scale.
- **Cache** (such as Redis) keeps frequently read data in memory to avoid hitting the database.

Being able to draw this from memory and say where a given problem lives ("checkout is slow only for users with many saved addresses, so probably a database query, not the CDN") is what "technical depth" looks like in practice.

## APIs

An **API** (application programming interface) is a contract for how one piece of software asks another for something. When the app shows your order history, it calls the orders API; when you pay, the payments service calls a payment gateway's API.

Styles you should recognise:

- **REST over HTTP**: resources as URLs (`/orders/1042`) and verbs as HTTP methods (GET reads, POST creates, PUT/PATCH update, DELETE removes), JSON bodies, status codes such as 200, 404 and 500. The most common style for public and mobile APIs.
- **GraphQL**: the client asks for exactly the fields it needs in one query. Useful when many screens need different shapes of data.
- **gRPC**: fast binary calls between internal services, with strict schemas.
- **Webhooks**: the provider calls *you* when something happens ("payment succeeded"), instead of you polling.
- **Events and queues**: services publish events ("order placed") to a queue such as Kafka or SQS, and other services react later. This decouples teams.

API concepts that create product and schedule risk:

- **Versioning and backward compatibility.** Old app versions stay installed on phones for months. If the API removes a field, old apps break. That is why breaking changes need a new version and a deprecation plan.
- **Rate limits** protect services from overload and abuse; a partner hitting your rate limit looks like "the integration is broken".
- **Authentication and authorisation**: who is calling (API keys, OAuth tokens) and what they may do.
- **Idempotency**: sending the same request twice should not charge a customer twice. Payment APIs use idempotency keys for this.
- **Latency and timeouts**: if service A calls B, C and D in sequence, their latencies add up.

> **Tip:** when a team proposes integrating with a third-party API, ask about rate limits, sandbox quality, SLA, pricing per call, and what happens when it is down. These questions catch most integration surprises.

## System design basics a TPM must speak to

You will not be asked to design the database schema, but you must understand the trade-offs engineers debate.

- **Vertical vs horizontal scaling**: a bigger machine (simple, has a ceiling) versus more machines (scales further, needs stateless services and load balancing).
- **Caching**: faster reads and less database load, at the cost of possibly stale data. "Why does my updated profile photo take a minute to show?" is often a cache.
- **Replication**: copies of the database for reads and for failover. Replicas can lag slightly behind the primary.
- **Sharding (partitioning)**: splitting data across databases, for example by user ID. Scales writes, but cross-shard queries and re-sharding are hard and expensive. A project that needs sharding is a big project.
- **Asynchronous processing with queues**: sending emails or generating invoices in the background keeps the user-facing request fast, but adds eventual consistency and retry logic.
- **Consistency vs availability**: in a distributed system, during a network partition you must choose between refusing some requests and serving possibly stale data. Bank balances lean towards consistency; a social feed leans towards availability.
- **SLI, SLO, SLA**: a service level **indicator** is a measurement (share of requests under 300 ms); an **objective** is the internal target (99.9% of requests succeed each month); an **agreement** is a contract with customers, with penalties. 99.9% monthly availability allows about 43 minutes of downtime in a 30-day month; 99.99% allows about 4.3 minutes. Each extra nine costs a lot more engineering.

Interview move: when asked "Should we build X?", mention the scale (users, requests per second, data size) and the non-functional requirements (latency, availability, consistency, security, cost). That is what engineers think about first.

## Estimating engineering effort

Estimates are always wrong; the goal is to be usefully wrong and to know by how much.

1. **Break the work down** into pieces small enough to estimate (a few days each): API changes, database migration, Android screen, iOS screen, web, analytics events, QA, rollout. Large tasks hide surprises.
2. **Let the people doing the work estimate.** A TPM facilitates and challenges; they do not dictate.
3. **Use relative sizing** when absolute time is hard: story points or T-shirt sizes (S, M, L, XL), calibrated against past work and the team's measured velocity.
4. **Use ranges, not single numbers.** A three-point (PERT) estimate takes optimistic O, most likely M and pessimistic P: expected = (O + 4M + P) / 6. With O = 4, M = 6 and P = 14 days, that gives (4 + 24 + 14) / 6 = 7 days. Note that it is above the most likely value, because things rarely go better than expected by much but can go much worse.
5. **Add the forgotten work**: code review, testing, bug fixing, app-store review, security review, documentation, on-call interruptions, holidays and leave.
6. **Identify the unknowns** and reduce them early with a short time-boxed investigation (a **spike**), for example "two days to check whether the payment gateway supports partial refunds".
7. **Communicate uncertainty**: "6 to 9 weeks, with the main risk being the bank integration; we will know more after the spike next week." Early estimates are uncertain; they narrow as work progresses (the "cone of uncertainty").

> **Common mistake:** turning an engineer's rough guess in a hallway into a committed launch date in a leadership deck. Always label an estimate's confidence.

## Managing technical debt

**Technical debt** is the future cost of shortcuts or outdated design: like financial debt, taking it can be sensible, but you pay interest (slower development, more bugs, incidents) until you repay it. Martin Fowler's **technical debt quadrant** separates *deliberate* from *inadvertent* and *prudent* from *reckless* debt. "We ship now with a simple design and refactor after the festival sale" is deliberate and prudent. "We did not know about database indexes" is inadvertent.

How TPMs manage it:

- **Make it visible.** Keep a tech-debt backlog with the *business* cost of each item: "the old checkout code causes about 30% of our payment incidents and makes every checkout change take twice as long".
- **Tie repayment to goals.** Pay down debt in the area you are about to build in, so it speeds up the planned work.
- **Reserve capacity.** Many teams reserve a fixed share of each sprint or quarter, often somewhere around 10 to 20%, for debt and reliability, rather than waiting for a "cleanup quarter" that never comes.
- **Watch the signals**: rising incident counts, slowing delivery in one area, long onboarding time for new engineers, fear of touching a module.
- **Prefer incremental migrations** (for example, routing traffic gradually from an old service to a new one) over big-bang rewrites, which often overrun badly.

## Release management and the release train

On mobile, you cannot hot-fix an app instantly: each release goes through app-store review and users update slowly. Many teams therefore run a **release train**: releases leave on a fixed schedule (say every two weeks), and features that are ready ride the train; features that are not ready wait for the next one. The date never moves; scope does.

```flow
title: A two-week mobile release train
Feature work -> Main branch: merged daily, unfinished work behind flags
Main branch -> Branch cut: every other Monday
Branch cut -> Release candidate: only bug fixes cherry-picked
Release candidate -> Regression and sign-off: go / no-go meeting
Regression and sign-off -> Store review
Store review -> Staged rollout: 1%, 10%, 50%, 100%
Staged rollout -> Full release: crash rate and key metrics healthy
Staged rollout -> Halt and fix: crash rate above threshold
Late feature -> Main branch: stays behind a flag and rides the next train
note: The train leaves on time. A late feature does not delay everyone else.
```

The building blocks a TPM coordinates:

- **Feature flags** separate deploying code from releasing a feature. Code ships dark and is switched on for a percentage of users, a city or internal staff, and can be switched off without a new release.
- **Branch cut and stabilisation**: after the cut, only fixes go into the release branch.
- **Go / no-go criteria**: regression passed, no open critical bugs, performance and crash-rate checks, sign-off from QA and owners.
- **Staged (phased) rollout and canary releases**: expose the release to a small share of users first and watch crash-free rate, errors and business metrics. Both major app stores support phased or staged rollouts, and server-side canaries do the same for backend changes.
- **Rollback plan**: for backend, deploy the previous version; for mobile, halt the rollout and switch the flag off, because you cannot un-install an app version.
- **Change freezes** around high-risk periods such as a festival sale.
- **Release notes and communication** to support, marketing and partners.

## Interview questions

**Q:** Explain what happens when a user opens a screen in our app.

The app resolves the API's domain via DNS, opens an HTTPS connection, and sends a request that may pass through a CDN and a load balancer to an application server. The server applies business logic, reads from a cache or database, and returns a JSON response that the app renders. Each hop adds latency and is a potential point of failure.

**Q:** Why do mobile teams care so much about API backward compatibility?

Old app versions stay installed for months, and they keep calling the API in the old way. Removing or renaming a field breaks those users, so breaking changes need a new API version and a deprecation period.

**Q:** How would you estimate a large project?

Break it into small tasks with the engineers who will do them, size them relatively or with three-point estimates, add the often-forgotten work such as testing and reviews, and run spikes on the biggest unknowns. Then communicate a range with the main risks and update it as uncertainty shrinks.

**Q:** How do you convince leadership to invest in technical debt?

Translate it into business cost: incidents caused, slower delivery of planned features, customer impact. Propose repaying it where it unblocks upcoming roadmap work, and ask for a steady capacity allocation rather than a one-off cleanup.

**Q:** What is a release train and why use one?

Releases leave on a fixed schedule; ready features ride it and late ones wait for the next. It makes releases predictable, keeps one late feature from delaying everything, and pairs well with feature flags so unfinished code can ship switched off.

**Q:** What is the difference between an SLO and an SLA?

An SLO is an internal reliability target, such as 99.9% of requests succeeding in a month. An SLA is an external contract with customers that usually carries penalties. SLOs are typically set tighter than SLAs to leave a safety margin.

**Q:** Why use feature flags?

They separate deploying code from releasing a feature, allowing gradual rollouts, quick kill switches without a new deploy, and testing in production with internal users. The cost is complexity: old flags must be cleaned up or they become technical debt themselves.

## Further reading

- [MDN: An overview of HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview)
- [Google SRE book: Release engineering](https://sre.google/sre-book/release-engineering/)
- [Martin Fowler: Technical Debt Quadrant](https://martinfowler.com/bliki/TechnicalDebtQuadrant.html)
- [Martin Fowler's site: Feature Toggles (aka Feature Flags)](https://martinfowler.com/articles/feature-toggles.html)
- [The System Design Primer on GitHub](https://github.com/donnemartin/system-design-primer)
