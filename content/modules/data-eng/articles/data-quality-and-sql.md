---
title: Data quality, CDC and SQL for data engineers
summary: How to test data like code, remove duplicates reliably, capture changes from source databases with CDC, and solve the window-function SQL tasks that data engineering interviews love.
level: intermediate
minutes: 15
---
A pipeline that runs on time but produces wrong numbers is worse than one that fails loudly, because people make decisions on it. After this article you can describe the dimensions of data quality, add tests to a pipeline, deduplicate with window functions, explain change data capture, and write the SQL patterns that come up again and again in data engineering rounds.

## What "good data" means

Data quality is usually broken into a few measurable dimensions:

| Dimension | Question | Example check |
|---|---|---|
| Completeness | Is anything missing? | `customer_id` is never null; yesterday has rows for all 30 cities |
| Uniqueness | Is anything duplicated? | `order_id` is unique in `fact_orders` |
| Validity | Do values follow the rules? | `amount >= 0`; `status` is one of five known values |
| Consistency | Do related datasets agree? | Every `fact_orders.customer_key` exists in `dim_customer` |
| Timeliness | Is it fresh enough? | Latest `event_time` is under 2 hours old |
| Accuracy | Does it match reality? | Daily revenue matches the finance ledger within 0.1% |

Accuracy is the hardest to automate, which is why reconciliation against a trusted source (finance, the payments provider) is so valuable.

## Testing data like code

Software engineers test code; data engineers must also test data, because the code can be right while the input is wrong. Tests run at three points:

1. **At ingestion**: schema checks (expected columns and types), row count not zero, no unexpected nulls in keys. Catch source problems before they spread.
2. **After transformation**: uniqueness of primary keys, referential integrity, accepted values, business rules such as "refund never exceeds payment".
3. **Before publishing**: compare with history. If today's order count is 60% below the 4-week average for this weekday, stop and alert, even if every row is individually valid.

A useful pattern is **write-audit-publish**: write the new data to a staging table or branch, run checks against it, and only then swap it into the table readers use. Bad data never reaches dashboards.

```flow
title: Write, audit, publish
Daily job -> Staging table: write new partition
Staging table -> Quality checks: unique keys, nulls, row count vs history
Quality checks -> Production table: all pass, swap in
Quality checks -> On-call alert: any fail, block publish
note: Readers only ever see data that passed the checks.
```

Tools you will hear about: **dbt tests** (`unique`, `not_null`, `accepted_values`, `relationships`, plus custom SQL tests), **Great Expectations** and **Soda** for declarative checks, and data observability products that learn normal volumes and alert on anomalies. In an interview, the tool matters less than saying what you check, where, and what happens on failure (block, quarantine bad rows, or warn).

Any data test can be written as a query that should return zero rows:

```sql
-- Fails if any order_id appears more than once
SELECT order_id, COUNT(*) AS n
FROM fact_orders
GROUP BY order_id
HAVING COUNT(*) > 1;

-- Fails if any order points to a missing customer
SELECT f.order_id
FROM fact_orders f
LEFT JOIN dim_customer c ON c.customer_key = f.customer_key
WHERE c.customer_key IS NULL;
```

## Deduplication

Duplicates arrive from at-least-once delivery, retried API calls and overlapping extracts. The standard fix: number the rows within each key in a chosen order and keep the first.

```sql
WITH ranked AS (
  SELECT *,
         ROW_NUMBER() OVER (
           PARTITION BY order_id
           ORDER BY updated_at DESC, ingested_at DESC
         ) AS rn
  FROM raw_orders
)
SELECT * FROM ranked WHERE rn = 1;
```

Points interviewers check:

- Use `ROW_NUMBER`, not `RANK`. If two rows tie on `updated_at`, `RANK` gives both rank 1 and you keep both duplicates. Add a tie-breaker column so the result is deterministic.
- `SELECT DISTINCT` only removes rows identical in *every* column. Two copies of an order with different `ingested_at` values survive it.
- Many warehouses support `QUALIFY rn = 1` (BigQuery, Snowflake, Databricks) to skip the CTE.

## Change data capture

You need the `customers` table from the production database in the warehouse, kept up to date. Copying the whole table every night is simple but slow for large tables, and it misses intermediate changes. **Change data capture (CDC)** copies only what changed.

**Query-based CDC** polls with a timestamp: `WHERE updated_at > :last_run`. It is easy but has gaps. It cannot see hard deletes (the row is gone), it misses changes if a developer forgets to update `updated_at`, and it puts query load on the source.

**Log-based CDC** reads the database's own transaction log: the write-ahead log in PostgreSQL, the binlog in MySQL. Every insert, update and delete is already recorded there in commit order. A tool such as **Debezium** reads the log and publishes one event per change, usually to Kafka, containing the operation type and the before and after values. It captures deletes, adds little load to the source, and preserves order per row.

```flow
title: Log-based CDC into a warehouse
PostgreSQL WAL -> Debezium -> Kafka topic: one event per change, keyed by id
Kafka topic -> Staging changes: land raw c, u, d events
Staging changes -> MERGE job: latest change per id
MERGE job -> dim_customer: insert, update or delete
```

Applying a batch of changes is a dedup followed by a `MERGE`:

```sql
MERGE INTO dim_customer t
USING (
  SELECT * FROM (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY lsn DESC) AS rn
    FROM staging_customer_changes
  ) x WHERE rn = 1
) s
ON t.customer_id = s.customer_id
WHEN MATCHED AND s.op = 'd' THEN DELETE
WHEN MATCHED THEN UPDATE SET name = s.name, city = s.city, updated_at = s.updated_at
WHEN NOT MATCHED AND s.op <> 'd' THEN INSERT (customer_id, name, city, updated_at)
  VALUES (s.customer_id, s.name, s.city, s.updated_at);
```

Ordering by the log position (`lsn`) rather than a timestamp guarantees the true last change wins. Instead of deleting, many teams apply a **soft delete** (`is_deleted = true`) so history is kept, or feed the changes into a Type 2 dimension.

> **Tip:** The first load of a CDC pipeline is a full snapshot, after which the stream of changes takes over. Debezium handles this hand-over for you; if you build it yourself, record the log position at snapshot time so no change falls in the gap.

## Window-function patterns

Window functions compute across related rows without collapsing them like `GROUP BY` does. Five patterns cover most interview tasks.

**Top N per group** (the second highest salary per department):

```sql
SELECT department, employee, salary
FROM (
  SELECT department, employee, salary,
         DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS dr
  FROM employees
) t
WHERE dr = 2;
```

`DENSE_RANK` makes "second highest" mean the second distinct salary even when two people tie for first.

**Running totals and moving averages**:

```sql
SELECT order_date, revenue,
       SUM(revenue) OVER (ORDER BY order_date) AS running_revenue,
       AVG(revenue) OVER (ORDER BY order_date
                          ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS avg_7d
FROM daily_revenue;
```

`ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` is a 7-row frame. It equals 7 days only if no dates are missing; fill gaps with a calendar table first.

**Compare with the previous row** (`LAG`) to detect changes, such as price changes per product:

```sql
SELECT product_id, changed_at, price,
       price - LAG(price) OVER (PARTITION BY product_id ORDER BY changed_at) AS diff
FROM price_history;
```

**Gaps and islands** (longest streak of consecutive login days). Subtracting a row number from each date gives a constant for every run of consecutive days:

```sql
WITH days AS (
  SELECT DISTINCT user_id, login_date FROM logins
), grp AS (
  SELECT user_id, login_date,
         login_date - CAST(ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) AS INT) AS island
  FROM days
)
SELECT user_id, MIN(login_date) AS streak_start, COUNT(*) AS streak_days
FROM grp
GROUP BY user_id, island
ORDER BY streak_days DESC;
```

The date subtraction syntax shown is PostgreSQL's (date minus integer gives a date); other databases use `DATE_SUB` or `DATEADD`.

**Sessionisation**: mark a new session when the gap since the previous event exceeds 30 minutes, then take a running sum of those markers to number the sessions.

```sql
WITH marked AS (
  SELECT user_id, event_time,
         CASE WHEN event_time - LAG(event_time) OVER w > INTERVAL '30 minutes'
                OR LAG(event_time) OVER w IS NULL THEN 1 ELSE 0 END AS new_session
  FROM events
  WINDOW w AS (PARTITION BY user_id ORDER BY event_time)
)
SELECT user_id, event_time,
       SUM(new_session) OVER (PARTITION BY user_id ORDER BY event_time) AS session_no
FROM marked;
```

> **Common mistake:** Filtering on a window function in `WHERE`. Window functions are computed after `WHERE`, so wrap the query in a subquery or CTE (or use `QUALIFY`) and filter outside.

## Interview questions

**Q:** How would you make sure a daily pipeline does not publish bad data?

I would add checks at ingestion for schema and key nulls, after transformation for uniqueness, referential integrity and business rules, and before publishing for volume anomalies compared with history. I would use write-audit-publish so data lands in staging, is checked, and only then is swapped into the production table, with alerts on failure.

**Q:** How do you remove duplicates from a table, keeping the latest record per key?

Use ROW_NUMBER partitioned by the key and ordered by the update timestamp descending, with a tie-breaker, and keep rows where it equals 1. DISTINCT is not enough because duplicates often differ in metadata columns. Writing the result with MERGE or a partition overwrite keeps the job idempotent.

**Q:** What is CDC and why is log-based CDC preferred over polling an updated_at column?

CDC copies only changed rows from a source database. Log-based CDC reads the transaction log, so it captures every insert, update and delete in commit order, including hard deletes, with little load on the source. Polling misses deletes, depends on updated_at being maintained, and adds query load.

**Q:** What is the difference between ROW_NUMBER, RANK and DENSE_RANK?

All number rows within a partition by an order. ROW_NUMBER gives unique numbers even for ties. RANK gives ties the same number and leaves gaps (1, 1, 3), while DENSE_RANK gives ties the same number without gaps (1, 1, 2).

**Q:** Find users who logged in on at least 3 consecutive days.

Deduplicate to one row per user per day, subtract ROW_NUMBER ordered by date from the date so each consecutive run shares a group value, then group by user and that value and keep groups with COUNT(*) of 3 or more. This is the gaps-and-islands pattern.

**Q:** How would you handle deletes coming from a CDC stream in the warehouse?

Apply them with MERGE, either deleting the row or, more often, setting an is_deleted flag and a deleted_at timestamp so history and audits still work. For Type 2 dimensions, a delete closes the current version. Order changes by log position so a delete is not overwritten by an older update.

## Further reading

- [PostgreSQL tutorial: window functions](https://www.postgresql.org/docs/current/tutorial-window.html)
- [PostgreSQL reference: window functions](https://www.postgresql.org/docs/current/functions-window.html)
- [Debezium documentation](https://debezium.io/documentation/)
- [dbt documentation: data tests](https://docs.getdbt.com/docs/build/data-tests)
