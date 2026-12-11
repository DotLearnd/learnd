---
title: SQL basics - SELECT, filtering, sorting and changing data
summary: Write SELECT queries with WHERE, ORDER BY and LIMIT, change data with INSERT, UPDATE and DELETE, and handle NULL correctly with three-valued logic.
level: beginner
minutes: 12
---
SQL is the one language every backend engineer, data analyst and SRE is expected to read and write. By the end of this article you will be able to write correct `SELECT` queries with filters and sorting, change data safely with `INSERT`, `UPDATE` and `DELETE`, explain the order in which a query is actually evaluated, and avoid the NULL traps that catch most freshers in interviews.

We will use one small table throughout. Run it in any PostgreSQL or MySQL 8 database, or an online playground.

```sql
CREATE TABLE employees (
  emp_id     INT PRIMARY KEY,
  name       VARCHAR(60) NOT NULL,
  dept       VARCHAR(30),
  salary     INT,
  manager_id INT,
  joined_on  DATE
);

INSERT INTO employees VALUES
  (1, 'Asha',   'Engineering', 180000, NULL, '2019-04-01'),
  (2, 'Ravi',   'Engineering', 120000, 1,    '2021-07-15'),
  (3, 'Meena',  'Sales',        90000, 1,    '2020-01-10'),
  (4, 'Karan',  'Sales',        95000, 3,    '2022-03-03'),
  (5, 'Fatima', 'HR',           70000, 1,    '2023-06-20'),
  (6, 'John',   NULL,           60000, 2,    '2024-02-01'),
  (7, 'Divya',  'Engineering',   NULL, 2,    '2024-09-09');
```

## SELECT: asking for columns

The simplest query reads every column of every row:

```sql
SELECT * FROM employees;
```

`SELECT *` is fine for exploring, but in application code list the columns you need. It sends less data over the network, lets the database use covering indexes, and does not break when someone adds a column.

```sql
SELECT name, salary, salary * 12 AS annual_ctc
FROM employees;
```

`AS` gives an output column a name (an alias). Expressions such as `salary * 12` are computed per row. `DISTINCT` removes duplicate result rows:

```sql
SELECT DISTINCT dept FROM employees;   -- Engineering, Sales, HR, NULL
```

Note that NULL appears once: for `DISTINCT`, all NULLs count as the same value.

## WHERE: filtering rows

`WHERE` keeps only rows for which the condition is **true**.

```sql
SELECT name, salary
FROM employees
WHERE dept = 'Engineering' AND salary >= 120000;
```

The useful operators:

| Operator | Example | Meaning |
|---|---|---|
| `=`, `<>` (or `!=`), `<`, `>`, `<=`, `>=` | `salary > 90000` | comparisons |
| `AND`, `OR`, `NOT` | `dept = 'HR' OR dept = 'Sales'` | combine conditions |
| `BETWEEN a AND b` | `salary BETWEEN 70000 AND 100000` | inclusive range |
| `IN (…)` | `dept IN ('HR', 'Sales')` | matches any in a list |
| `LIKE` | `name LIKE 'K%'` | pattern: `%` any run of characters, `_` exactly one |
| `IS NULL`, `IS NOT NULL` | `dept IS NULL` | test for missing values |

> **Common mistake:** `AND` binds tighter than `OR`. `WHERE dept = 'Sales' OR dept = 'HR' AND salary > 80000` means `Sales OR (HR AND salary > 80000)`. Always add brackets when you mix them.

`LIKE` is case-sensitive in PostgreSQL (use `ILIKE` for case-insensitive) but usually case-insensitive in MySQL with its default collations. If case matters, check your database's behaviour rather than assuming.

## ORDER BY and LIMIT

```sql
SELECT name, dept, salary
FROM employees
ORDER BY dept ASC, salary DESC;
```

Rows are sorted by `dept`, and within the same department by salary from highest to lowest. `ASC` is the default. Where do NULLs go? PostgreSQL and Oracle treat NULL as larger than any value (last in `ASC`), while MySQL and SQL Server treat it as smaller (first in `ASC`). PostgreSQL and Oracle let you say `NULLS FIRST` or `NULLS LAST` explicitly.

To take only some rows:

```sql
-- PostgreSQL, MySQL, SQLite
SELECT name, salary FROM employees ORDER BY salary DESC LIMIT 3;

-- Standard SQL (PostgreSQL, Oracle 12c+, SQL Server 2012+ with ORDER BY)
SELECT name, salary FROM employees ORDER BY salary DESC
OFFSET 0 ROWS FETCH FIRST 3 ROWS ONLY;
```

`LIMIT` without `ORDER BY` returns some arbitrary rows. And `LIMIT 10 OFFSET 100000` still reads and throws away 100,000 rows, so deep pagination gets slow; the usual fix is keyset pagination (`WHERE emp_id > :last_seen ORDER BY emp_id LIMIT 10`).

## The order SQL actually runs in

You write `SELECT` first, but the database logically evaluates clauses in this order:

```flow
title: Logical order of a SELECT query
FROM and JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> DISTINCT -> ORDER BY -> LIMIT
note: Each step only sees what earlier steps produced.
```

This explains several "why does this fail?" puzzles:

- You cannot use a `SELECT` alias in `WHERE`, because `WHERE` runs before `SELECT`. `WHERE annual_ctc > 1000000` fails; repeat the expression instead. (MySQL allows aliases in `HAVING`, but not in `WHERE`.)
- You **can** use an alias in `ORDER BY`, because it runs after `SELECT`.
- You cannot filter on an aggregate like `COUNT(*)` in `WHERE`; that is what `HAVING` is for.

The optimiser is free to execute things in a different physical order (for example, pushing filters into an index scan) as long as the result is the same.

## Changing data

### INSERT

```sql
INSERT INTO employees (emp_id, name, dept, salary, manager_id, joined_on)
VALUES (8, 'Neha', 'HR', 72000, 5, '2025-01-06');

-- several rows at once
INSERT INTO employees (emp_id, name, dept) VALUES (9, 'Arjun', 'Sales'), (10, 'Sana', 'HR');

-- copy rows from a query
INSERT INTO hr_archive (emp_id, name)
SELECT emp_id, name FROM employees WHERE dept = 'HR';
```

Always list the columns. Omitted columns get their default, or NULL if there is no default. Listing columns also protects you when the table's column order changes.

### UPDATE

```sql
UPDATE employees
SET salary = salary * 1.10
WHERE dept = 'Sales';
```

### DELETE

```sql
DELETE FROM employees WHERE emp_id = 10;
```

> **Common mistake:** Running `UPDATE` or `DELETE` without a `WHERE` changes every row. A good habit: first run the same `WHERE` as a `SELECT` to see which rows match, and do risky changes inside a transaction (`BEGIN; … ; ROLLBACK;` or `COMMIT;`).

`TRUNCATE employees` also removes all rows but is much faster than `DELETE` because it does not log each row; it usually cannot be filtered, does not fire row-level delete triggers, and resets identity counters in some databases. `DROP TABLE` removes the table itself.

### Upsert

"Insert, or update if it already exists" is common. PostgreSQL and SQLite use `ON CONFLICT`, MySQL uses `ON DUPLICATE KEY UPDATE`:

```sql
-- PostgreSQL
INSERT INTO employees (emp_id, name, salary) VALUES (2, 'Ravi', 130000)
ON CONFLICT (emp_id) DO UPDATE SET salary = EXCLUDED.salary;

-- MySQL
INSERT INTO employees (emp_id, name, salary) VALUES (2, 'Ravi', 130000)
ON DUPLICATE KEY UPDATE salary = VALUES(salary);
```

(Newer MySQL versions prefer a row alias over `VALUES()` in this clause; check your version's docs.)

## NULL: the value that is not a value

NULL means "unknown" or "missing". It is not zero and not an empty string. Any comparison with NULL gives a third truth value, **UNKNOWN**:

| Expression | Result |
|---|---|
| `NULL = NULL` | UNKNOWN |
| `NULL <> 5` | UNKNOWN |
| `5 + NULL` | NULL |
| `NULL AND FALSE` | FALSE |
| `NULL OR TRUE` | TRUE |
| `NOT UNKNOWN` | UNKNOWN |

`WHERE` keeps only TRUE rows, so UNKNOWN rows silently vanish. Watch it happen:

```sql
SELECT name FROM employees WHERE dept <> 'Sales';
-- Asha, Ravi, Fatima, Divya   (John, whose dept is NULL, is missing!)

SELECT name FROM employees WHERE dept <> 'Sales' OR dept IS NULL;
-- now John is included
```

The right way to test for NULL is `IS NULL` / `IS NOT NULL`. `WHERE dept = NULL` never matches anything.

Useful NULL tools:

```sql
SELECT name, COALESCE(dept, 'Unassigned') AS dept FROM employees;   -- first non-NULL argument
SELECT NULLIF(salary, 0) FROM employees;                            -- NULL if salary = 0, handy to avoid divide by zero
SELECT name FROM employees WHERE dept IS DISTINCT FROM 'Sales';     -- NULL-safe <> (PostgreSQL; MySQL has <=> for NULL-safe =)
```

NULLs in aggregates matter too: `COUNT(*)` counts rows, `COUNT(salary)` counts only non-NULL salaries, and `AVG(salary)` ignores NULLs. With our data, `COUNT(*)` is 7 but `COUNT(salary)` is 6, and the average is over 6 people, not 7.

> **Tip:** If an interviewer shows a query and asks "what does this return?", scan for NULLs first. `NOT IN` with a NULL in the list, `<>` on a nullable column and `AVG` on a nullable column are the classic traps.

## A few habits that make SQL easier to maintain

- Write keywords in capitals and one clause per line. It is easier to read in a code review.
- Use parameters (`WHERE emp_id = $1` or `?`) from application code, never string concatenation. Concatenation invites SQL injection.
- Use `CHECK`, `NOT NULL` and `UNIQUE` constraints so the database rejects bad data even if a bug slips through.

## Interview questions

**Q:** What is the difference between WHERE and HAVING?

`WHERE` filters individual rows before grouping, so it cannot use aggregate functions. `HAVING` filters groups after `GROUP BY`, so it can use conditions like `COUNT(*) > 5`. Put row-level conditions in `WHERE` so fewer rows get grouped.

**Q:** Why does `WHERE column = NULL` return no rows?

Any comparison with NULL evaluates to UNKNOWN, and `WHERE` keeps only TRUE rows. Use `IS NULL` instead. The same logic is why `col <> 'x'` silently drops rows where `col` is NULL.

**Q:** What is the difference between DELETE, TRUNCATE and DROP?

`DELETE` removes rows matching a condition, one by one, with full logging and triggers, and can be rolled back. `TRUNCATE` quickly removes all rows by deallocating storage, without a `WHERE`. `DROP` removes the table definition and its data entirely. Whether `TRUNCATE` can be rolled back depends on the database: it can inside a transaction in PostgreSQL, but it causes an implicit commit in MySQL.

**Q:** In what order is a SELECT query evaluated?

Logically: `FROM`/`JOIN`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `DISTINCT`, `ORDER BY`, then `LIMIT`/`OFFSET`. That is why a `SELECT` alias works in `ORDER BY` but not in `WHERE`.

**Q:** What is the difference between COUNT(*), COUNT(column) and COUNT(DISTINCT column)?

`COUNT(*)` counts all rows. `COUNT(column)` counts rows where that column is not NULL. `COUNT(DISTINCT column)` counts unique non-NULL values.

**Q:** Why is `LIMIT … OFFSET` slow for page 5,000 of a result?

The database must still produce and discard all rows before the offset, so the cost grows with the page number. Keyset pagination remembers the last key seen and asks for `WHERE key > last ORDER BY key LIMIT n`, which an index can serve directly.

**Q:** How would you safely run an UPDATE on production data?

Run the same `WHERE` as a `SELECT` first to check the row count, then run the update inside a transaction, verify the affected row count, and commit only if it matches. Back up or log the old values if the change cannot be easily reversed.

## Further reading

- [PostgreSQL tutorial: The SQL language](https://www.postgresql.org/docs/current/tutorial-sql.html)
- [PostgreSQL docs: Data manipulation](https://www.postgresql.org/docs/current/dml.html)
- [SQLBolt: interactive SQL lessons](https://sqlbolt.com/)
- [Wikipedia: Null in SQL and three-valued logic](https://en.wikipedia.org/wiki/Null_%28SQL%29)
