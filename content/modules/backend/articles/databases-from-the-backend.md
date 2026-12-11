---
title: Databases from the backend - pools, ORMs, migrations and locking
summary: What a backend engineer must get right when talking to a database - connection pools, the N+1 query problem, safe migrations, transactions in application code, and optimistic versus pessimistic locking.
level: intermediate
minutes: 15
---
The database course teaches SQL, indexes and isolation levels. This article is about the other side: the application code that talks to the database. Most production database incidents are caused here, not inside the database: exhausted connections, an ORM firing thousands of queries per page, a migration that locked a table at peak time, two requests overwriting each other's update. After this article you will recognise and fix each of these.

## Connection pools

Opening a database connection is expensive. For PostgreSQL it involves a TCP handshake, often TLS, authentication, and the server starting a dedicated backend process for that connection. That can take several milliseconds, longer than many queries. Opening one per request wastes time and, under load, overwhelms the database with connection churn.

A **connection pool** keeps a set of open connections and lends them out. A request borrows one, runs its queries, and returns it.

```flow
title: Requests sharing a connection pool
Request 1 -> Pool: borrow
Request 2 -> Pool: borrow
Request 3 -> Pool: wait, all busy
Pool -> Connection A -> Database
Pool -> Connection B -> Database
note: Request 3 waits briefly for a free connection instead of opening a new one; if it waits too long it fails fast with a timeout.
```

### Sizing the pool

Intuition says "more connections, more throughput". In practice a database does its best work with a fairly small number of active connections, roughly proportional to its CPU cores; beyond that, connections compete for CPU, locks and memory and everything slows down. HikariCP's well-known guidance starts from about `(cores x 2) + effective disk spindles` connections for the database server, then tunes by measuring.

The catch in modern deployments is **multiplication**. If each app instance has a pool of 20 and you autoscale to 30 instances, that is 600 connections. PostgreSQL's default `max_connections` is 100, and every connection costs memory. Plan for:

- `pool_size x max_instances` (plus admin, migration and worker connections) staying below the database limit.
- A **connection pooler** in front of PostgreSQL, such as PgBouncer in transaction pooling mode, when you have many app instances or serverless functions. It multiplexes thousands of client connections onto a few dozen real ones. (Transaction pooling breaks session-level features such as session variables and some prepared statement setups, so check your driver.)

### Pool settings that matter

- **Acquire timeout**: how long a request waits for a connection before failing. Keep it short (a few hundred milliseconds to a couple of seconds) so overload shows up as fast errors, not piles of stuck requests.
- **Max lifetime and idle timeout**: recycle connections periodically so failovers and network changes do not leave dead ones.
- **Always return connections.** Use the language's `with` / try-with-resources / `finally` so an exception cannot leak a connection. A leak slowly drains the pool until every request times out.

> **Common mistake:** Holding a connection while calling a slow external API. The connection sits idle but unavailable; at 50 concurrent requests the pool is empty. Do external calls before borrowing or after returning.

## ORMs and the N+1 problem

ORMs (SQLAlchemy, Hibernate, Django ORM, Prisma, TypeORM) map rows to objects and save a lot of boilerplate. They also make it easy to write code that looks innocent and runs hundreds of queries.

Here is a page listing 50 orders with each customer's name:

```python
orders = session.query(Order).limit(50).all()      # 1 query
for order in orders:
    print(order.id, order.customer.name)           # 1 query per order: 50 more
```

The second line triggers a **lazy load**: each access to `order.customer` runs its own query. One query for the list plus N for the related rows: the **N+1 problem**. At 2 ms each, 51 queries add about 100 ms per page, and under load they multiply database traffic by 50.

What the database actually sees:

```sql
SELECT * FROM orders LIMIT 50;
SELECT * FROM customers WHERE id = 17;
SELECT * FROM customers WHERE id = 4;
SELECT * FROM customers WHERE id = 17;   -- same customer, fetched again
-- ... 47 more
```

The fixes are to load related data together:

```sql
-- Option 1: one JOIN
SELECT o.id, c.name
FROM orders o JOIN customers c ON c.id = o.customer_id
LIMIT 50;

-- Option 2: two queries, batch the related rows
SELECT * FROM orders LIMIT 50;
SELECT * FROM customers WHERE id IN (17, 4, 92, ...);
```

Every ORM can do this with **eager loading**: `joinedload` or `selectinload` in SQLAlchemy, `select_related` / `prefetch_related` in Django, `JOIN FETCH` or entity graphs in Hibernate, `include` in Prisma. GraphQL servers hit the same problem in resolvers and solve it with batching (the DataLoader pattern).

How to catch N+1 before production: log the number of queries per request in development, fail tests when a request exceeds a query budget, and look for repeated identical query shapes in your monitoring.

## Migrations

Your schema changes with your code, so schema changes must be versioned, reviewed and applied by tools (Alembic, Flyway, Liquibase, Django migrations, Prisma Migrate), never by hand on production.

The hard part is changing the schema **while the old and new versions of the app are both running**, which is always true during a rolling deploy. A migration that is fine on a laptop can lock a 200-million-row table for minutes in production.

### Expand and contract

To rename `users.phone` to `users.mobile` without downtime:

1. **Expand**: add the new column `mobile` (nullable). Deploy code that writes to both columns and reads from the old one.
2. **Migrate data**: backfill `mobile` from `phone` in small batches, so no single statement locks the table for long.
3. **Switch reads**: deploy code that reads from `mobile`.
4. **Contract**: once no running code uses `phone`, stop writing it, then drop it in a later release.

Each step is backward compatible with the code running beside it. It takes several deploys, which is the price of zero downtime.

### Operations to handle with care (PostgreSQL examples)

```sql
-- Building an index normally blocks writes to the table while it runs.
-- CONCURRENTLY avoids that (slower, and cannot run inside a transaction block).
CREATE INDEX CONCURRENTLY idx_orders_customer ON orders (customer_id);

-- Fail fast instead of queueing behind a long transaction and blocking everyone else.
SET lock_timeout = '3s';
ALTER TABLE orders ADD COLUMN coupon_code text;
```

- Adding a nullable column, or (since PostgreSQL 11) a column with a constant default, is fast. Adding a constraint that must check every row can be split: add it as `NOT VALID`, then `VALIDATE CONSTRAINT` separately with a weaker lock.
- Long backfills run in batches from a script or job, not inside the migration transaction.
- Destructive changes (dropping columns or tables) come last, after the code no longer needs them.

## Transactions in application code

A transaction groups statements so they all succeed or all fail. Transferring money between two wallets is the textbook case: debit and credit must happen together.

```python
def transfer(db, from_id, to_id, amount):
    with db.transaction():                          # BEGIN ... COMMIT, or ROLLBACK on error
        db.execute("UPDATE wallets SET balance = balance - %s WHERE id = %s AND balance >= %s",
                   (amount, from_id, amount))
        if db.rowcount != 1:
            raise InsufficientFunds()               # exception triggers ROLLBACK
        db.execute("UPDATE wallets SET balance = balance + %s WHERE id = %s", (amount, to_id))
```

```cpp
void transfer(Db& db, long fromId, long toId, long amount) {
    Transaction tx(db);                             // BEGIN; rolls back in destructor unless committed
    long n = tx.execute("UPDATE wallets SET balance = balance - $1 WHERE id = $2 AND balance >= $1",
                        amount, fromId);
    if (n != 1) throw InsufficientFunds();
    tx.execute("UPDATE wallets SET balance = balance + $1 WHERE id = $2", amount, toId);
    tx.commit();
}
```

```java
void transfer(Connection conn, long fromId, long toId, long amount) throws SQLException {
    conn.setAutoCommit(false);
    try (PreparedStatement debit = conn.prepareStatement(
             "UPDATE wallets SET balance = balance - ? WHERE id = ? AND balance >= ?");
         PreparedStatement credit = conn.prepareStatement(
             "UPDATE wallets SET balance = balance + ? WHERE id = ?")) {
        debit.setLong(1, amount); debit.setLong(2, fromId); debit.setLong(3, amount);
        if (debit.executeUpdate() != 1) throw new InsufficientFundsException();
        credit.setLong(1, amount); credit.setLong(2, toId);
        credit.executeUpdate();
        conn.commit();
    } catch (Exception e) {
        conn.rollback();
        throw e;
    }
}
```

```javascript
async function transfer(pool, fromId, toId, amount) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const r = await client.query(
      'UPDATE wallets SET balance = balance - $1 WHERE id = $2 AND balance >= $1', [amount, fromId]);
    if (r.rowCount !== 1) throw new Error('insufficient funds');
    await client.query('UPDATE wallets SET balance = balance + $1 WHERE id = $2', [amount, toId]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();                               // always return the connection to the pool
  }
}
```

Notice the debit checks the balance **inside the UPDATE** (`AND balance >= amount`). Reading the balance first and checking it in application code would leave a gap where another request could spend the same money.

Rules of thumb:

- Keep transactions **short**. Locks are held until commit; a transaction that waits on a network call or user input blocks others.
- **No external side effects inside** a transaction (emails, payment API calls). If the transaction rolls back, the email is already sent. Use the outbox pattern instead.
- Know your isolation level. PostgreSQL defaults to Read Committed, which does **not** stop lost updates in read-modify-write code. Use atomic updates, locks or a stricter level.
- Be ready to **retry** on serialization failures and deadlocks; at stricter isolation levels the database aborts one transaction on purpose and expects you to retry it.

## Optimistic vs pessimistic locking

Two admins edit the same product. Both load price 500. One sets 450, the other changes the description and saves the whole row with price 500. The discount silently disappears: a **lost update**. Two cures:

### Pessimistic locking

Lock the row when you read it, so others must wait:

```sql
BEGIN;
SELECT * FROM seats WHERE show_id = 9 AND seat_no = 'F7' FOR UPDATE;
-- Any other transaction doing SELECT ... FOR UPDATE on this row now waits.
UPDATE seats SET booked_by = 42 WHERE show_id = 9 AND seat_no = 'F7' AND booked_by IS NULL;
COMMIT;
```

Good when conflicts are **likely** and the critical section is short: booking the last seats, decrementing scarce stock. Costs: waiting, and possible deadlocks if transactions lock rows in different orders (always lock in a consistent order). `FOR UPDATE SKIP LOCKED` lets many workers each grab different unlocked rows, which is how PostgreSQL-backed job queues hand out jobs.

### Optimistic locking

Do not lock. Add a `version` column, and make every update conditional on the version you read:

```sql
-- Read
SELECT id, price, description, version FROM products WHERE id = 7;   -- version = 12

-- Write: succeeds only if nobody changed the row since we read it
UPDATE products
SET price = 450, version = version + 1
WHERE id = 7 AND version = 12;
-- 1 row updated: success.  0 rows updated: someone else won; reload and retry or show a conflict.
```

```seq
title: Two editors, optimistic locking
actors: Admin A, Admin B, Database
Admin A -> Database: SELECT product 7 (version 12)
Admin B -> Database: SELECT product 7 (version 12)
Admin A -> Database: UPDATE ... WHERE version = 12
Database --> Admin A: 1 row updated, now version 13
Admin B -> Database: UPDATE ... WHERE version = 12
Database --> Admin B: 0 rows updated
note: Admin B's stale write is rejected instead of silently erasing A's change. B reloads and reapplies.
```

Good when conflicts are **rare**: profile edits, admin forms, documents. No locks held between read and write, so it works even across HTTP requests (send the version to the client; REST APIs often use an `ETag` with `If-Match` for exactly this). Many ORMs support it with a version field.

| | Pessimistic | Optimistic |
|---|---|---|
| Mechanism | Lock rows on read (`FOR UPDATE`) | Version check on write |
| Best when | Conflicts are frequent, section is short | Conflicts are rare |
| Cost | Waiting, deadlock risk | Retries or user-visible conflicts |
| Spans user think time | No (never hold locks that long) | Yes |

## Interview questions

**Q:** Why use a connection pool, and how big should it be?

Opening a connection costs a handshake, authentication and server-side setup, so reusing open connections cuts latency and load. Bigger is not better: databases perform best with a modest number of active connections, roughly tied to CPU cores. I would size per instance so that pool size times the maximum number of instances stays under the database's limit, and add PgBouncer if there are many instances.

**Q:** What is the N+1 query problem and how do you fix it?

Loading a list with one query and then lazily loading a related object for each item, causing N extra queries. It is fixed by eager loading: a JOIN, or a second query with WHERE id IN (...) for all related rows. Query counting in tests and monitoring helps catch it.

**Q:** How do you rename a column without downtime?

Use expand and contract: add the new column, write to both, backfill in batches, switch reads to the new column, then stop writing and drop the old column in a later release. Each step stays compatible with the version of the code running beside it during rolling deploys.

**Q:** Why should you not call a payment API inside a database transaction?

The transaction holds locks and a connection for the duration of the slow external call, hurting concurrency. Worse, if the transaction later rolls back, the external charge has still happened and cannot be undone by the database. Record the intent in the database (for example via an outbox) and call the external system outside the transaction, idempotently.

**Q:** Optimistic or pessimistic locking for seat booking?

Popular shows have many users competing for the same seats, so conflicts are frequent and pessimistic locking with SELECT FOR UPDATE, or a single conditional UPDATE, gives a clear winner without retries. For editing a user profile, where conflicts are rare and edits span user think time, optimistic locking with a version column is better.

**Q:** Two requests read a counter, add one and write it back. What goes wrong and how do you fix it?

Both read the same value, so one increment is lost. Fix it with an atomic update in SQL (SET count = count + 1), a row lock with SELECT FOR UPDATE, or an optimistic version check with retry. Read-modify-write in application code is unsafe at the default Read Committed isolation level.

## Further reading

- [Explicit locking (PostgreSQL docs)](https://www.postgresql.org/docs/current/explicit-locking.html)
- [Transaction isolation (PostgreSQL docs)](https://www.postgresql.org/docs/current/transaction-iso.html)
- [CREATE INDEX, including CONCURRENTLY (PostgreSQL docs)](https://www.postgresql.org/docs/current/sql-createindex.html)
- [About pool sizing (HikariCP wiki)](https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing)
