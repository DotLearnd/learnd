---
title: Transactions, ACID, isolation levels, locking and MVCC
summary: What ACID really guarantees, the anomalies that appear when transactions overlap, what each isolation level prevents, and how databases implement it with locks and MVCC.
level: intermediate
minutes: 15
---
A payment app moves ₹500 from Asha to Ravi. Two rows change. If the server crashes between the two updates, or if another request reads the balances halfway through, money appears or disappears. Transactions exist to stop that. After this article you will be able to explain ACID precisely, name each concurrency anomaly with an example, say which isolation level prevents which anomaly (and what real databases do by default), and choose between pessimistic locking, optimistic locking and MVCC-based reads.

## A transaction

A transaction groups statements so they succeed or fail as one unit.

```sql
BEGIN;
UPDATE accounts SET balance = balance - 500 WHERE id = 'asha';
UPDATE accounts SET balance = balance + 500 WHERE id = 'ravi';
COMMIT;      -- or ROLLBACK; to undo both
```

`SAVEPOINT name` and `ROLLBACK TO SAVEPOINT name` undo part of a transaction. Without `BEGIN`, each statement is its own transaction (autocommit).

## ACID, one letter at a time

- **Atomicity:** all or nothing. If anything fails before `COMMIT`, every change of the transaction is undone. Databases implement this with an undo mechanism: undo logs in InnoDB and Oracle, or in PostgreSQL by simply never marking the new row versions as committed.
- **Consistency:** a transaction moves the database from one valid state to another, where "valid" means all declared constraints hold (keys, foreign keys, `CHECK (balance >= 0)`). The database enforces the constraints you declare; business rules you did not declare are your application's job.
- **Isolation:** concurrent transactions do not see each other's half-done work, to the degree promised by the isolation level. This is the subtle one and most of this article.
- **Durability:** once `COMMIT` returns, the change survives a crash. Databases write changes to a **write-ahead log (WAL)** (the redo log in InnoDB) and flush it to disk before acknowledging the commit. After a crash they replay the log.

> **Tip:** "Consistency" in ACID is not the same word as in the CAP theorem. In ACID it means constraints hold; in CAP it means every reader sees the latest write. Interviewers sometimes check whether you mix them up.

## What goes wrong when transactions overlap

Run transactions one at a time and nothing goes wrong. Run them concurrently and these anomalies can appear.

### Lost update

Two transactions read the same value, both compute a new value from it, and the second write overwrites the first.

```seq
title: Lost update with read-then-write in application code
actors: T1, Database, T2
T1 -> Database: SELECT stock FROM items WHERE id = 7
Database --> T1: stock = 10
T2 -> Database: SELECT stock FROM items WHERE id = 7
Database --> T2: stock = 10
T1 -> Database: UPDATE items SET stock = 9 (sold 1)
T1 -> Database: COMMIT
T2 -> Database: UPDATE items SET stock = 8 (sold 2)
T2 -> Database: COMMIT
note: Three items were sold but stock fell by only two. T1's update was lost.
```

Fixes: do the arithmetic in the database (`SET stock = stock - 2`), lock the row when reading (`SELECT … FOR UPDATE`), or use optimistic locking (below).

### Dirty read

T1 updates a row but has not committed. T2 reads the uncommitted value. T1 rolls back. T2 acted on data that never officially existed.

### Non-repeatable read

T1 reads a row, T2 updates it and commits, T1 reads it again and gets a different value within the same transaction.

### Phantom read

T1 runs `SELECT COUNT(*) FROM bookings WHERE room = 12 AND day = '2026-12-20'` and gets 0. T2 inserts a booking for that room and day and commits. T1 runs the same query and now sees a new row (a phantom). The difference from a non-repeatable read: the row did not change; a new row appeared that matches the condition.

### Write skew

Two doctors are on call; the rule is that at least one must stay on call. Each transaction checks "is someone else on call?", sees yes, and sets itself off call. Each read was consistent and they updated different rows, so no row-level conflict is detected, yet the rule is broken. Snapshot isolation allows this; only true serializability prevents it.

## Isolation levels

The SQL standard defines four levels by which anomalies they forbid:

| Level | Dirty read | Non-repeatable read | Phantom read |
|---|---|---|---|
| Read uncommitted | possible | possible | possible |
| Read committed | prevented | possible | possible |
| Repeatable read | prevented | prevented | possible (per standard) |
| Serializable | prevented | prevented | prevented |

Serializable means the outcome equals some serial order of the transactions, which also rules out lost updates and write skew.

Real databases differ from the standard table in important ways (as of 2026; check the docs for your version):

| Database | Default | Notes |
|---|---|---|
| PostgreSQL | Read committed | Read uncommitted behaves like read committed. Repeatable read is snapshot isolation and does not show phantoms; a conflicting concurrent update makes it fail with a serialization error. Serializable uses Serializable Snapshot Isolation (SSI) and prevents write skew. |
| MySQL (InnoDB) | Repeatable read | Plain `SELECT` reads a snapshot; locking reads (`FOR UPDATE`) and writes use next-key locks that block inserts into the scanned range. |
| Oracle | Read committed | Offers read committed and serializable (snapshot-based). |
| SQL Server | Read committed | Lock-based by default; snapshot isolation options exist. |

```sql
-- Per transaction (PostgreSQL syntax; MySQL sets it before START TRANSACTION)
BEGIN ISOLATION LEVEL SERIALIZABLE;
…
COMMIT;
```

> **Common mistake:** Assuming a higher isolation level makes everything safe for free. At `SERIALIZABLE`, PostgreSQL may abort a transaction with a serialization failure (SQLSTATE `40001`). Your application must catch that error and retry the whole transaction.

## How databases implement isolation

### Locking

The classic approach uses two lock modes:

- **Shared (S) lock** for reading. Many transactions can hold S locks on the same row.
- **Exclusive (X) lock** for writing. Only one holder, and it conflicts with both S and X.

**Two-phase locking (2PL)** says a transaction acquires locks in a growing phase and releases them in a shrinking phase, never acquiring after releasing. **Strict 2PL**, used in practice, holds all write locks until commit or rollback, which prevents dirty reads and cascading aborts. 2PL guarantees serializability but readers and writers block each other, and it can deadlock.

Databases lock at different granularities: rows, pages, tables. Intention locks on the table let the engine check quickly whether anyone holds row locks inside it. To stop phantoms, a lock must cover the *gap* where a new row could be inserted, not just existing rows; InnoDB's next-key locks and predicate locks in other systems do this.

Explicit row locks from SQL:

```sql
BEGIN;
SELECT stock FROM items WHERE id = 7 FOR UPDATE;   -- X lock on the row; others wait
UPDATE items SET stock = stock - 2 WHERE id = 7;
COMMIT;                                            -- lock released
```

`FOR SHARE` takes a shared lock instead. `FOR UPDATE SKIP LOCKED` skips rows other transactions have locked, the standard way to build a job queue in PostgreSQL or MySQL 8 where many workers each grab a different pending job.

### Deadlocks in the database

T1 locks row A then wants row B; T2 locks row B then wants row A. Each waits for the other forever. Databases detect this by finding a cycle in the wait-for graph and abort one transaction (the victim) with a deadlock error. Prevent most deadlocks by touching rows in a consistent order (for example, always lock the lower account id first in a transfer) and keeping transactions short.

### MVCC: readers do not block writers

**Multi-version concurrency control** keeps several versions of a row. A writer creates a new version instead of overwriting in place. Each transaction (or each statement, in read committed) reads from a **snapshot**: it sees the latest version committed before the snapshot was taken and ignores newer or uncommitted ones.

```seq
title: MVCC snapshot read during a concurrent update
actors: Reader T1, Row versions, Writer T2
Reader T1 -> Row versions: snapshot taken, read balance
Row versions --> Reader T1: v1 balance = 1000
Writer T2 -> Row versions: UPDATE creates v2 balance = 500 (uncommitted)
Reader T1 -> Row versions: read balance again
Row versions --> Reader T1: still v1 = 1000, v2 is not in T1's snapshot
Writer T2 -> Row versions: COMMIT
note: In repeatable read, T1 keeps seeing v1 for the rest of its transaction. In read committed, T1's next statement takes a new snapshot and sees 500.
```

Readers never wait for writers and writers never wait for readers. Writers still lock rows against other writers. In PostgreSQL old versions stay in the table and are cleaned up later by **VACUUM** (autovacuum); long-running transactions keep old versions alive and cause table bloat. InnoDB stores old versions in undo logs and rebuilds older versions from them on demand.

Read committed takes a new snapshot per statement, so you may see different data in two statements. Repeatable read (in PostgreSQL and InnoDB) takes one snapshot for the whole transaction.

## Optimistic versus pessimistic locking

**Pessimistic locking** assumes conflicts are likely: lock first (`SELECT … FOR UPDATE`), then work. Good for hot rows like a popular item's stock during a flash sale.

**Optimistic locking** assumes conflicts are rare: read without locking, then update only if nobody changed the row in between, using a version column.

```sql
-- read: SELECT id, stock, version FROM items WHERE id = 7;  -> stock 10, version 42
UPDATE items
SET stock = 8, version = version + 1
WHERE id = 7 AND version = 42;
-- 1 row updated: success. 0 rows updated: someone else won; re-read and retry.
```

JPA/Hibernate's `@Version` implements exactly this. It suits a user editing a form for minutes, where holding a lock that long is unacceptable.

| | Pessimistic | Optimistic |
|---|---|---|
| Conflicts expected | often | rarely |
| Cost when no conflict | lock overhead, waiting | almost none |
| Cost on conflict | other transactions wait | retry the work |
| Long user think time | bad (locks held) | good |

## Interview questions

**Q:** Explain ACID with an example.

In a bank transfer, atomicity means both the debit and the credit happen or neither does; consistency means constraints like non-negative balance still hold after commit; isolation means another transaction never sees the money missing from both accounts mid-transfer; durability means once the app is told "success", a crash cannot undo it, because the change is in the write-ahead log on disk.

**Q:** What is the difference between a non-repeatable read and a phantom read?

A non-repeatable read is reading the same row twice and seeing different values because another transaction updated it. A phantom read is running the same range query twice and seeing new or missing rows because another transaction inserted or deleted rows that match the condition.

**Q:** What is the default isolation level in PostgreSQL and in MySQL?

PostgreSQL defaults to read committed; MySQL's InnoDB defaults to repeatable read. PostgreSQL's repeatable read is snapshot isolation and does not show phantoms, unlike the minimum the SQL standard requires.

**Q:** What is MVCC and why is it useful?

Multi-version concurrency control keeps multiple versions of rows so each transaction reads a consistent snapshot. Readers do not block writers and writers do not block readers, which greatly improves concurrency. The cost is storing and later cleaning up old versions (VACUUM in PostgreSQL, undo log purge in InnoDB).

**Q:** How do you prevent a lost update?

Make the update atomic in SQL (`SET stock = stock - 1`), lock the row when reading with `SELECT … FOR UPDATE`, use optimistic locking with a version column and retry on zero rows updated, or run at an isolation level that detects the conflict and retry on the resulting error.

**Q:** What is write skew and which isolation level prevents it?

Two transactions read overlapping data, each makes a decision based on what it read, and each updates a different row, so together they break an invariant (both on-call doctors go off call). Snapshot isolation allows it; serializable isolation (for example PostgreSQL's SSI) prevents it, or you can lock the rows you read with `FOR UPDATE`.

**Q:** How does a database handle deadlocks?

It detects a cycle in the graph of which transaction waits for which, aborts one victim so the others can proceed, and returns a deadlock error to that client, which should retry. Applications reduce deadlocks by acquiring locks in a consistent order and keeping transactions short.

**Q:** When would you choose optimistic locking over pessimistic locking?

When conflicts are rare or when there is long user think time between read and write, such as editing a profile form. Optimistic locking holds no locks and only pays a retry on the rare conflict. For heavily contended rows, pessimistic locking avoids repeated retries.

## Further reading

- [PostgreSQL docs: Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html)
- [PostgreSQL docs: Explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html)
- [MySQL 8.0 manual: InnoDB transaction isolation levels](https://dev.mysql.com/doc/refman/8.0/en/innodb-transaction-isolation-levels.html)
- [Wikipedia: Isolation (database systems)](https://en.wikipedia.org/wiki/Isolation_%28database_systems%29)
