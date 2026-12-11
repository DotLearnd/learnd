---
title: Indexes and how a database finds rows fast
summary: How B-tree and hash indexes work, how to design composite and covering indexes, how to read EXPLAIN, and when an index makes things slower.
level: intermediate
minutes: 15
---
A query that takes 4 seconds on a table of 20 million orders can take 2 milliseconds with the right index, and the wrong index can slow every insert without helping any read. After this article you will be able to explain how a B-tree index finds a row, design composite and covering indexes for real queries, read the important parts of `EXPLAIN`, and list the situations where an index is ignored or hurts.

## The problem: scanning everything

```sql
SELECT * FROM orders WHERE customer_id = 4821;
```

Without an index the database must read every row of `orders` and test the condition: a **full table scan** (PostgreSQL calls it a Seq Scan). Cost grows linearly with the table. An index is a separate, sorted structure mapping column values to row locations, like a textbook's index.

```sql
CREATE INDEX idx_orders_customer ON orders (customer_id);
```

## The B-tree index

Almost every default index in PostgreSQL, MySQL, Oracle and SQL Server is a **B-tree** (strictly a B+ tree variant). Its shape:

- Keys are kept **sorted**.
- Each node is a disk page (8 KB in PostgreSQL, 16 KB in InnoDB) holding hundreds of keys, so the tree is very wide and very shallow.
- **Inner pages** hold separator keys and pointers to child pages.
- **Leaf pages** hold every key with a pointer to its row (or, in a clustered index, the row itself), and leaves are linked to their neighbours so range scans can walk sideways.
- The tree stays **balanced**: every leaf is at the same depth, and inserts split pages to keep it so.

With a few hundred keys per page, three or four levels cover tens of millions to billions of rows. Finding one key costs a handful of page reads, and the upper levels are almost always cached in memory.

```flow
title: Looking up customer_id = 4821 through a B-tree
Query -> Root page: 4821 is between 4000 and 8000
Root page -> Inner page: 4821 is between 4800 and 4900
Inner page -> Leaf page: find entries for 4821
Leaf page -> Table rows: follow row pointers
Leaf page -> Next leaf page: keep walking for a range like 4821 to 4830
note: Each arrow is roughly one page read; a lookup is O(log n) with a very large base.
```

Because keys are sorted, one B-tree serves many query shapes:

- Equality: `WHERE customer_id = 4821`
- Ranges: `WHERE created_at >= '2026-12-01' AND created_at < '2027-01-01'`
- Prefix matches: `WHERE name LIKE 'Ash%'` (with a suitable collation or operator class)
- Sorting: `ORDER BY created_at DESC LIMIT 20` can read the index backwards and stop after 20 rows, with no sort step
- `MIN` and `MAX`: just read the first or last leaf entry

## Hash indexes

A hash index stores a hash of the key in buckets. It answers only **equality** (`=`) in O(1) average time, and cannot do ranges, sorting or prefix searches. In PostgreSQL you can create one with `USING HASH` (crash-safe since version 10), but a B-tree is usually nearly as fast for equality and far more flexible, so hash indexes are rarely the right choice. InnoDB does not let you create hash indexes on ordinary tables; it builds an internal "adaptive hash index" automatically. In-memory stores and hash joins are where hashing really shines.

## Clustered and secondary indexes

In a **clustered index** the table rows themselves are stored in the index's leaf pages, in key order. A table can have only one. InnoDB always clusters the table by its primary key; SQL Server lets you choose the clustered index.

A **secondary (non-clustered) index** stores the key plus a way to reach the row. In InnoDB that is the primary key value, so a secondary lookup is two B-tree searches: secondary index, then primary key index. That is one reason to keep InnoDB primary keys short, since every secondary index stores a copy. PostgreSQL has no clustered index: all indexes point to row locations in a heap (its `CLUSTER` command reorders the table once but does not keep it ordered).

> **Tip:** In InnoDB, a random UUIDv4 primary key scatters inserts across the whole clustered index, causing page splits and poor cache use. Sequential keys (an auto-increment integer, or a time-ordered ID such as UUIDv7) insert at the right-hand edge.

## Composite indexes and the leftmost prefix rule

A composite index sorts by the first column, then by the second within equal first values, like a phone book sorted by surname then first name.

```sql
CREATE INDEX idx_orders_cust_date ON orders (customer_id, created_at);
```

| Query | Can use the index well? |
|---|---|
| `WHERE customer_id = 7` | Yes, leftmost column |
| `WHERE customer_id = 7 AND created_at > '2026-12-01'` | Yes, equality then range |
| `WHERE customer_id = 7 ORDER BY created_at DESC LIMIT 10` | Yes, and no sort needed |
| `WHERE created_at > '2026-12-01'` | Not efficiently: rows for that date are scattered across all customers |

That last row is the **leftmost prefix rule**: an index on (A, B, C) helps conditions on A, on A and B, or on A, B and C, but not on B or C alone. (Some engines can "skip scan" over a low-cardinality leading column, but do not design around it.)

How to order the columns:

1. Columns compared with **equality** first.
2. Then the column used for a **range** or for **ORDER BY**. After a range condition, later columns cannot be used to narrow the search, only to filter inside the index.
3. Among equality columns, order matters less than many people think; pick the order that also serves your other queries.

## Covering indexes and index-only scans

If an index contains every column the query needs, the database answers from the index alone and never touches the table. PostgreSQL shows this as an **Index Only Scan**; MySQL's `EXPLAIN` shows "Using index".

```sql
-- PostgreSQL 11+: INCLUDE adds non-key columns to the leaf entries
CREATE INDEX idx_orders_cust_cover ON orders (customer_id, created_at) INCLUDE (amount);

SELECT created_at, amount
FROM orders
WHERE customer_id = 7
ORDER BY created_at DESC
LIMIT 10;
```

`INCLUDE` columns are stored but not sorted on, so they make the index cover more queries without affecting its ordering. In MySQL you get the same effect by adding the columns to the key, and remember that every InnoDB secondary index already contains the primary key. In PostgreSQL an index-only scan also depends on the visibility map being up to date, which regular VACUUM maintains.

## Other useful kinds

- **Unique index:** enforces uniqueness; primary keys and `UNIQUE` constraints create one.
- **Partial index** (PostgreSQL, SQLite): indexes only rows matching a condition, e.g. `CREATE INDEX ON orders (created_at) WHERE status = 'PENDING';` is tiny when few orders are pending.
- **Expression index:** `CREATE INDEX ON users (lower(email));` lets `WHERE lower(email) = 'a@b.in'` use an index. MySQL 8 offers functional key parts for the same purpose.
- **GIN, GiST, BRIN** (PostgreSQL): for text search, JSON and arrays, geometric data, and huge naturally ordered tables.

## Reading EXPLAIN

`EXPLAIN` shows the plan the optimiser chose. `EXPLAIN ANALYZE` in PostgreSQL (and MySQL 8.0.18+) actually runs the query and shows real times and row counts, so be careful with it on writes.

```sql
EXPLAIN ANALYZE
SELECT created_at, amount FROM orders WHERE customer_id = 7 ORDER BY created_at DESC LIMIT 10;
```

Illustrative PostgreSQL output (your numbers will differ):

```text
Limit  (cost=0.56..12.40 rows=10 width=14) (actual time=0.031..0.052 rows=10 loops=1)
  ->  Index Only Scan Backward using idx_orders_cust_cover on orders
        (cost=0.56..1520.31 rows=1284 width=14) (actual time=0.030..0.049 rows=10 loops=1)
        Index Cond: (customer_id = 7)
        Heap Fetches: 0
Planning Time: 0.110 ms
Execution Time: 0.071 ms
```

What to look at:

- **Node types:** `Seq Scan` (whole table), `Index Scan` (index then table), `Index Only Scan` (index alone), `Bitmap Heap Scan` (collect many row locations from the index, then read table pages in physical order; good for medium selectivity).
- **Estimated vs actual rows:** a big mismatch (estimated 5, actual 500,000) means stale or missing statistics; run `ANALYZE`, and the planner may then pick a better plan.
- **Sort and Hash nodes** that spill to disk, and **loops** on the inner side of a nested loop.
- `cost=` is in arbitrary planner units, useful only for comparing plans of the same query.

In MySQL, `EXPLAIN` shows a table with columns such as `type` (`ALL` means full scan; `ref`, `range` and `const` use indexes), `key` (the index chosen), `rows` (estimated rows examined) and `Extra` ("Using index", "Using filesort").

## When indexes do not help, or hurt

**The query cannot use it:**

- A function or calculation on the column: `WHERE YEAR(created_at) = 2026` or `WHERE price * 1.18 > 1000`. Rewrite as a range (`created_at >= '2026-01-01' AND created_at < '2027-01-01'`) or create an expression index.
- A leading wildcard: `LIKE '%sharma'` cannot use a B-tree's sort order. Use full-text or trigram indexes.
- Type mismatches that force a conversion on the column, such as comparing a `VARCHAR` phone column to a number in MySQL.
- Skipping the leading column of a composite index.
- `OR` across different columns can prevent a single index scan (some engines combine indexes with bitmap OR or index merge; a `UNION` rewrite is another option).

**The optimiser chooses not to use it:**

- **Low selectivity.** If a condition matches a large fraction of the table (`WHERE status = 'DELIVERED'` matching 90% of rows), reading the index and then jumping to each row is slower than one sequential scan. The planner uses statistics to decide, and it is usually right.
- Tiny tables, which fit in a page or two.

**The index costs more than it saves:**

- **Every write maintains every index.** An `INSERT` into a table with eight indexes updates nine structures. Write-heavy tables (logs, events) should carry only the indexes their queries need.
- Indexes take disk and, more importantly, memory: indexes that do not fit in RAM make every lookup slower.
- Redundant indexes: an index on (A) is redundant if you have one on (A, B), apart from size. Unused indexes still cost writes; PostgreSQL's `pg_stat_user_indexes` shows how often each index is scanned.

> **Common mistake:** "Index every column in the WHERE clause separately." Five single-column indexes are usually worse than one composite index designed for the query, and they slow every write.

## Interview questions

**Q:** How does a B-tree index speed up a lookup?

It keeps keys sorted in a balanced tree of disk pages, each holding hundreds of keys. A lookup goes from the root through a few inner pages to the right leaf, which costs a few page reads, O(log n) with a large base, instead of reading the whole table. Linked leaves also make range scans and ordered reads cheap.

**Q:** What is the difference between a clustered and a non-clustered index?

A clustered index stores the table rows themselves in index order, so there can be only one; InnoDB clusters by primary key. A non-clustered index stores keys with a pointer to the row (in InnoDB, the primary key), so reaching the full row needs a second lookup unless the index covers the query.

**Q:** Explain the leftmost prefix rule.

A composite index on (A, B, C) is sorted by A first, then B, then C. It can efficiently serve conditions on A, A and B, or A, B and C, but not B or C alone, because those values are scattered across the index.

**Q:** What is a covering index?

An index that includes every column a query reads, so the database can answer from the index without touching the table (an index-only scan). In PostgreSQL you can add non-key columns with `INCLUDE`.

**Q:** Why might the database ignore an index you created?

The condition wraps the column in a function or type conversion, the query does not use the index's leading column, the condition matches so many rows that a sequential scan is cheaper, or the statistics are stale and the planner misestimates. `EXPLAIN` shows which.

**Q:** When would you choose a hash index over a B-tree?

Rarely in a relational database: only for pure equality lookups on large keys where you have measured a benefit. B-trees also support ranges, sorting and prefix searches, and are nearly as fast for equality.

**Q:** Why can too many indexes hurt?

Every insert, update and delete must also update each affected index, which slows writes and adds locking and I/O. Indexes also use disk and memory. Keep the ones your queries use and drop redundant or unused ones.

**Q:** How would you investigate a slow query?

Run `EXPLAIN ANALYZE`, find the slowest node, compare estimated and actual row counts, and check for full scans on large tables, sorts spilling to disk, or nested loops with many iterations. Then fix the cause: add or reshape an index, rewrite non-sargable conditions, update statistics, or reduce the rows fetched.

## Further reading

- [Use The Index, Luke: SQL indexing and tuning, free online book](https://use-the-index-luke.com/)
- [PostgreSQL docs: Indexes](https://www.postgresql.org/docs/current/indexes.html)
- [PostgreSQL docs: Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)
- [MySQL 8.0 manual: How MySQL uses indexes](https://dev.mysql.com/doc/refman/8.0/en/mysql-indexes.html)
