---
title: CRM data, APIs and SQL for GTM
summary: How CRM data is shaped (accounts, contacts, leads, deals, activities), how to deduplicate and keep it clean, how to work with CRM APIs, webhooks and rate limits, and the SQL questions GTM engineers answer.
level: intermediate
minutes: 14
---
The CRM is the centre of every go-to-market system. Reps live in it, leaders report from it, and every automation you build reads from or writes to it. If its data is wrong, every downstream tool is wrong too. This article covers the data model, keeping it clean, working with CRM APIs safely, and the SQL a GTM engineer writes every week.

## The core objects

Most CRMs share the same shape, even if names differ:

| Object | What it is | Key fields |
| --- | --- | --- |
| Account (company) | An organisation | name, domain, industry, size, owner |
| Contact | A person at an account | name, email, title, account |
| Lead | A person not yet tied to an account or qualified | email, company name, source, status |
| Opportunity (deal) | A potential sale | account, amount, stage, close date, owner |
| Activity | Emails, calls, meetings | type, date, who, related records |

Relationships matter: an account has many contacts and many opportunities; an opportunity has a stage history; activities connect to contacts and deals. Many companies also sync **product data** (sign-ups, usage) and **marketing data** (campaigns, form fills) into the CRM or the warehouse.

## Keys and deduplication

Duplicates are the most common CRM problem. The same company appears as "Acme", "Acme Inc." and "ACME Corporation"; the same person signs up twice with different capitalisation.

Good keys:

- **Company**: the normalised website domain (`acme.com`), not the name.
- **Person**: the lower-cased email address.

```python
from urllib.parse import urlparse

def normalise_domain(url_or_email: str) -> str | None:
    text = url_or_email.strip().lower()
    if "@" in text:
        text = text.split("@", 1)[1]
    if "://" not in text:
        text = "http://" + text
    host = urlparse(text).hostname or ""
    if host.startswith("www."):
        host = host[4:]
    return host or None

FREE_MAIL = {"gmail.com", "yahoo.com", "outlook.com", "hotmail.com"}

def company_key(email: str) -> str | None:
    domain = normalise_domain(email)
    return None if domain in FREE_MAIL else domain   # free mail says nothing about the company
```

Note the free-mail check: a lead with a personal address doesn't tell you their company, so don't merge everyone at gmail.com into one account.

**Merging rules** need decisions, written down: which record survives, which fields win (newest, most complete, or a trusted source), and how activities move over. Always keep an audit trail and test merges on a copy first, because a bad merge is painful to undo.

## Working with CRM APIs

The patterns from any API integration apply, with a few CRM specifics:

- **Authentication**: usually OAuth for apps acting on behalf of a user, or private app tokens with limited scopes for internal automation. Use the smallest scopes that work.
- **Rate limits**: CRMs limit calls per second and per day. Batch endpoints (update 100 records in one call) save a lot.
- **Pagination**: read pages until the API says there are no more, using its cursor.
- **Upserts by key**: create or update by email or domain so re-runs don't duplicate.
- **Field types and picklists**: writing a value that isn't in a dropdown's allowed list fails. Validate before writing.
- **Don't overwrite what reps typed.** Decide which fields automation owns and which humans own. Only fill empty fields, or keep enrichment in separate fields.

```python
def upsert_contacts(people):
    batch = []
    for p in people:
        batch.append({
            "idProperty": "email",
            "id": p["email"].lower(),
            "properties": {"jobtitle": p.get("title"), "enrichment_source": p["source"]},
        })
        if len(batch) == 100:
            call_with_retries(lambda: crm.contacts.batch_upsert(batch))
            batch = []
    if batch:
        call_with_retries(lambda: crm.contacts.batch_upsert(batch))
```

## Webhooks

Webhooks let the CRM tell your system when something happens: a new lead, a deal moving stage. Handle them properly:

1. **Verify the signature** so only the CRM can call your endpoint.
2. **Respond fast** (acknowledge, then process in a queue), since slow handlers cause retries.
3. **Expect duplicates and out-of-order events**, and make processing idempotent using the event id.
4. **Fetch the latest record** when order matters, rather than trusting the event's snapshot.
5. **Reconcile on a schedule** to catch missed events.

## The warehouse and SQL

Bigger teams copy CRM, product and marketing data into a warehouse, where SQL answers questions the CRM's reports can't. Queries GTM engineers write often:

**Conversion by lead source:**

```sql
SELECT
  l.source,
  COUNT(*)                                            AS leads,
  COUNT(*) FILTER (WHERE l.status = 'qualified')      AS qualified,
  ROUND(100.0 * COUNT(*) FILTER (WHERE l.status = 'qualified') / COUNT(*), 1) AS qualified_pct
FROM leads l
WHERE l.created_at >= DATE '2026-01-01'
GROUP BY l.source
ORDER BY qualified_pct DESC;
```

**Accounts using the product heavily that have no open deal** (a classic signal):

```sql
SELECT a.domain, a.name, SUM(u.events) AS events_30d
FROM accounts a
JOIN product_usage u ON u.domain = a.domain
LEFT JOIN opportunities o ON o.account_id = a.id AND o.stage NOT IN ('closed_won', 'closed_lost')
WHERE u.day >= CURRENT_DATE - INTERVAL '30 days'
  AND o.id IS NULL
GROUP BY a.domain, a.name
HAVING SUM(u.events) > 500
ORDER BY events_30d DESC;
```

Other common ones: time from lead to first meeting, win rate by segment, pipeline created per month, duplicate detection (`GROUP BY lower(email) HAVING COUNT(*) > 1`). **Reverse ETL** tools then push results such as scores back into the CRM where reps see them.

## Data quality habits

- Track **fill rates** of important fields and alert when they drop.
- Record **where each value came from** (`enrichment_source`, `updated_by_automation`).
- **Standardise** values: countries, industries, job levels.
- Run a **weekly duplicate report**.
- Write down **field ownership**: which fields automation writes, which reps write.

## Interview questions

1. **How would you deduplicate companies in a CRM?** Use normalised domain as the key, ignore free-mail domains, decide merge rules for surviving records and fields, test on a copy and keep an audit trail.
2. **Your enrichment job overwrote job titles reps had corrected. How do you prevent it?** Define field ownership, only fill empty fields or write to separate enrichment fields, and record the source.
3. **How do you handle duplicate webhook deliveries?** Verify the signature, acknowledge fast, process idempotently using the event id, and reconcile on a schedule.
4. **Write SQL to find accounts with high product usage but no open deal.** Join usage to accounts, left join open opportunities, keep rows where the opportunity is null, filter by usage.
5. **The CRM API allows 100 calls per 10 seconds and you need to update 50,000 contacts. How?** Batch endpoints with 100 records per call, backoff on limits, spread the job out, and only send changed records.

## Further reading

- [HubSpot CRM API documentation](https://developers.hubspot.com/docs/api/crm/understanding-the-crm).
- [Salesforce developer documentation](https://developer.salesforce.com/docs).
- [Mode SQL tutorial](https://mode.com/sql-tutorial/).
