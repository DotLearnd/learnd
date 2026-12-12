---
title: Building and debugging in a customer's environment
summary: The practical engineering of FDE work - integrations with customer systems, handling messy data, working within security rules, debugging systems you didn't build, and handing over work that keeps running.
level: intermediate
minutes: 14
---
Once the scope is agreed, the FDE has to make it work inside someone else's world: their APIs, their data, their network rules, their deployment process. This is where general engineering skill meets patience. This article covers the patterns that come up again and again, and the habits that keep a customer project from turning into a fragile pile of scripts.

## Integration patterns

Most customer integrations are one of four shapes:

1. **API pull**: your code calls the customer's API on a schedule or on demand. Simple, but you depend on their rate limits and uptime.
2. **Webhooks or events**: their system tells yours when something changes. Fresher data, but you must handle duplicates, out-of-order events and missed events.
3. **Database or warehouse access**: you read from a replica, a warehouse table or a view they create for you. Good for bulk data; ask for read-only access to a view rather than raw production tables.
4. **File drops**: CSV or JSON files in a shared bucket or SFTP folder. Old-fashioned but common, especially in large enterprises.

```flow
title: A typical customer integration
Customer API -> Ingest job: pull every 15 min
Webhook -> Ingest job: change events
Ingest job -> Validate: raw records
Validate -> Store: clean records
Validate -> Quarantine: bad records
Store -> Product: ready to use
```

Whichever shape, build these in from day one:

- **Idempotency**: re-running a job must not create duplicates. Use stable keys from the source and upserts.
- **Retries with backoff** for network errors and rate limits.
- **Checkpoints**: remember the last successful sync time or cursor so a failure resumes rather than starts over.
- **A quarantine** for records that fail validation, so one bad row doesn't stop the whole load, and someone can look at them.
- **Logging and alerts** that tell you before the customer does.

```python
def sync_cases(since):
    cursor = since
    while True:
        page = call_with_retries(lambda: api.get_cases(updated_after=cursor, limit=200))
        for raw in page.items:
            try:
                case = Case.from_api(raw)          # validation and type conversion
                store.upsert(case, key=case.source_id)
            except ValidationError as err:
                quarantine.add(raw, reason=str(err))
        if not page.next_cursor:
            break
        cursor = page.next_cursor
    checkpoint.save(cursor)
```

## Messy data

Real customer data is never as clean as the sample they sent. Expect:

- **Different formats for the same thing**: dates as `03/04/2025`, `2025-04-03` and `3 Apr 25` in one column.
- **Duplicates** with slightly different spellings of names or addresses.
- **Missing values** that mean different things: unknown, not applicable, or "the system crashed".
- **Codes only one team understands**, such as status `7` meaning "on hold pending finance".
- **Hidden business rules**: "orders over a limit always go to manual review".

The habit that saves time: **profile the data before building**. Count rows, nulls per column, distinct values, min and max, and look at 20 random rows. Then ask the data owner about everything surprising. Write down what you learn as a data dictionary; it becomes part of the handover.

## Security and access

Customers trust you with their systems, and their security team will check that trust.

- Ask for **least privilege**: read-only where possible, only the tables and fields you need.
- Keep **credentials in a secrets manager**, never in code, chat or spreadsheets, and rotate them when the project ends.
- Know the **data rules**: where data may be stored, whether personal data may leave their network, retention periods.
- Use **their approved processes** for deployment and changes, even when they're slow. Going around them damages trust far more than a delay does.
- For AI features, confirm **what data may be sent to which model provider**, and whether logs may contain customer data.

## Debugging systems you didn't build

A large part of FDE life is "it doesn't work" in a system you've never seen. A reliable approach:

1. **Reproduce it.** Get the exact input, time and user. A bug you can trigger is half solved.
2. **Find the boundary.** Is the problem in their system, the network, your integration or your product? Check logs on each side of each hop: did the request leave, did it arrive, what came back?
3. **Change one thing at a time** and write down what you tried.
4. **Read the code and the docs**, but trust the logs and the data more than the docs.
5. **Ask the right person** early. A five-minute question to the engineer who owns the API can save a day of guessing. Come with what you've already checked.
6. **Fix the cause and add a guard**: a validation, an alert or a test so it can't silently happen again.

Common culprits: time zones, character encodings, pagination that silently stops, expired tokens, firewall rules, rate limits, and a field whose meaning changed in an upstream release.

## Building fast without making a mess

Pilots need speed, but customers live with what you leave behind. Balance the two:

- **Prototype in notebooks or scripts, deliver in services.** Move code into a proper repository with configuration, tests and logging once it's going to run regularly.
- **Configuration over code changes** for things that differ per customer: field mappings, thresholds, schedules.
- **Reuse your company's platform** wherever possible, and keep custom code at the edges.
- **Test the parts that break**: data parsing, mappings and business rules.

## Handover

A good handover means the work keeps running after you leave:

- **Runbook**: what runs, when, how to check it's healthy, what to do when common errors happen.
- **Data dictionary and mappings**.
- **Owners**: who on the customer side owns each piece, and who to contact at your company.
- **Monitoring and alerts** routed to the right people.
- **A walkthrough session** with the people taking over, and time for their questions.

## Interview questions

1. **A nightly sync started creating duplicate records. How do you debug and fix it?** Check whether the job was retried or ran twice, whether source keys changed, and whether upserts use a stable key; fix with idempotent upserts and add a check that alerts on duplicate keys.
2. **The customer's API allows 60 requests a minute and you need 100,000 records. What do you do?** Ask for a bulk export or a warehouse view, otherwise paginate with large pages, respect limits with backoff, sync only changes after the first load, and run it off-peak.
3. **How do you handle records that fail validation?** Quarantine them with the reason, continue loading the rest, alert, and review patterns with the data owner.
4. **What do you ask the security team before building?** Allowed access methods, least-privilege credentials, where data may be stored and processed, retention, and the change process.
5. **What's in a good handover?** Runbook, data dictionary, owners, monitoring and a walkthrough with the people taking over.

## Further reading

- [Designing Data-Intensive Applications](https://dataintensive.net/) by Martin Kleppmann, for idempotency, events and data systems.
- [Google SRE book](https://sre.google/books/), for monitoring, alerting and runbooks.
- [OWASP API Security Top 10](https://owasp.org/API-Security/).
