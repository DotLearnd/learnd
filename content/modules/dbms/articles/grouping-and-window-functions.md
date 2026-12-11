---
title: Grouping, aggregation and window functions
summary: Summarise data with GROUP BY and HAVING, then rank, compare and accumulate rows with ROW_NUMBER, RANK, DENSE_RANK, LAG, LEAD and running totals, including the classic nth-highest-salary problem.
level: intermediate
minutes: 14
---
Most analytics questions are of two kinds. "How much per group?" collapses many rows into one per group. "How does each row compare with its neighbours or its group?" keeps every row and adds a computed column. The first is `GROUP BY`; the second is a **window function**. After this article you will be able to write both, explain how they differ, and solve the ranking problems that appear in almost every SQL interview round.

We will use this table (salaries in rupees per month):

```sql
CREATE TABLE emp (emp_id INT PRIMARY KEY, name VARCHAR(40), dept VARCHAR(20), salary INT);
INSERT INTO emp VALUES
  (1,'Asha','Eng',180000), (2,'Ravi','Eng',120000), (3,'Divya','Eng',120000), (4,'Vikram','Eng',95000),
  (5,'Meena','Sales',90000), (6,'Karan','Sales',95000), (7,'Fatima','HR',70000), (8,'Neha','HR',72000);
```

## GROUP BY: one row per group

```sql
SELECT dept, COUNT(*) AS headcount, SUM(salary) AS total, AVG(salary) AS avg_sal, MAX(salary) AS top
FROM emp
GROUP BY dept
ORDER BY dept;
```

| dept | headcount | total | avg_sal | top |
|---|---|---|---|---|
| Eng | 4 | 515000 | 128750 | 180000 |
| HR | 2 | 142000 | 71000 | 72000 |
| Sales | 2 | 185000 | 92500 | 95000 |

The database splits rows into buckets with the same `dept`, then runs each aggregate on each bucket. The five standard aggregates are `COUNT`, `SUM`, `AVG`, `MIN` and `MAX`; all of them except `COUNT(*)` ignore NULLs.

The golden rule: every column in the `SELECT` list must either be in `GROUP BY` or be inside an aggregate. `SELECT dept, name, MAX(salary) … GROUP BY dept` is an error in PostgreSQL and in MySQL's default mode (`ONLY_FULL_GROUP_BY`), because a department has several names and the database cannot know which one you mean.

> **Common mistake:** Writing `SELECT dept, name, MAX(salary) … GROUP BY dept` to get "the top earner per department". Even where a lax database accepts it, `name` comes from an arbitrary row, not necessarily the one with the maximum. Use a window function (shown below).

### HAVING: filtering groups

`WHERE` filters rows before grouping; `HAVING` filters groups after.

```sql
SELECT dept, COUNT(*) AS well_paid
FROM emp
WHERE salary > 80000          -- row filter
GROUP BY dept
HAVING COUNT(*) >= 2;         -- group filter
```

This returns Eng (4) and Sales (2). HR disappears at the `WHERE` step because nobody there earns over ₹80,000. Put every condition that does not need an aggregate in `WHERE`, so less data reaches the grouping step.

## Window functions: keep the rows, add context

Suppose you want every employee **and** their department's average next to them. `GROUP BY` would collapse the rows. A window function computes over a set of related rows (the "window") but returns a value on every row:

```sql
SELECT name, dept, salary,
       AVG(salary) OVER (PARTITION BY dept) AS dept_avg,
       salary - AVG(salary) OVER (PARTITION BY dept) AS diff_from_avg
FROM emp;
```

Asha gets 128750 as `dept_avg` and Fatima gets 71000, and all eight rows remain. The `OVER (…)` clause defines the window:

- `PARTITION BY` splits rows into groups (like `GROUP BY`, but without collapsing). Omit it and the whole result is one partition.
- `ORDER BY` orders rows inside each partition. Ranking and `LAG`/`LEAD` need it.
- A **frame** (`ROWS BETWEEN …`) picks which rows around the current row are included, for running totals and moving averages.

Window functions are evaluated after `WHERE`, `GROUP BY` and `HAVING`, just before the final `ORDER BY`. That is why you cannot put a window function in `WHERE`; wrap the query in a subquery or CTE and filter outside. They are supported in PostgreSQL, Oracle, SQL Server, SQLite 3.25+ and MySQL 8.0+ (not MySQL 5.7).

```flow
title: Where window functions run
FROM and JOIN -> WHERE -> GROUP BY -> HAVING -> Window functions -> SELECT list -> ORDER BY -> LIMIT
note: To filter on a window result, compute it in a CTE and filter in the outer query.
```

## ROW_NUMBER, RANK and DENSE_RANK

All three number the rows of each partition in the `ORDER BY` order. They differ only when there are ties. Look at Eng, where Ravi and Divya both earn ₹120,000:

```sql
SELECT name, salary,
       ROW_NUMBER() OVER (ORDER BY salary DESC) AS rn,
       RANK()       OVER (ORDER BY salary DESC) AS rnk,
       DENSE_RANK() OVER (ORDER BY salary DESC) AS drnk
FROM emp
WHERE dept = 'Eng';
```

| name | salary | rn | rnk | drnk |
|---|---|---|---|---|
| Asha | 180000 | 1 | 1 | 1 |
| Ravi | 120000 | 2 | 2 | 2 |
| Divya | 120000 | 3 | 2 | 2 |
| Vikram | 95000 | 4 | 4 | 3 |

- `ROW_NUMBER` gives unique numbers 1, 2, 3, 4. Among ties the order is arbitrary, so Ravi and Divya could swap between runs. Add a tie-breaker (`ORDER BY salary DESC, emp_id`) when you need repeatable results.
- `RANK` gives ties the same number and then **skips**: 1, 2, 2, 4. Like a race where two people share second place and nobody is third.
- `DENSE_RANK` gives ties the same number and does **not** skip: 1, 2, 2, 3.

Which one to choose:

| Question | Use |
|---|---|
| "Exactly one row per group" (deduplication, latest order per customer) | `ROW_NUMBER` |
| "Nth distinct value" (nth highest salary) | `DENSE_RANK` |
| "Competition ranking" (positions in a contest) | `RANK` |

### Top N per group

"Top 2 earners in each department", ties included:

```sql
WITH ranked AS (
  SELECT dept, name, salary,
         DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS dr
  FROM emp
)
SELECT dept, name, salary FROM ranked WHERE dr <= 2 ORDER BY dept, salary DESC;
```

Eng returns three people (Asha, then Ravi and Divya tied), HR returns Neha and Fatima, Sales returns Karan and Meena. Swap in `ROW_NUMBER` if the requirement is "exactly two rows".

### Deduplication

Keeping only the newest row per email is the same pattern:

```sql
WITH d AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY email ORDER BY created_at DESC) AS rn
  FROM signups
)
SELECT * FROM d WHERE rn = 1;
-- To delete duplicates instead, delete the rows whose rn > 1 by their primary key.
```

## The nth highest salary

This is probably the most-asked SQL interview question. Three approaches, all for the 3rd highest distinct salary (the answer here is ₹95,000: the distinct salaries are 180000, 120000, 95000, …):

```sql
-- 1. DENSE_RANK: handles ties, gives all employees at that salary
SELECT name, salary
FROM (SELECT name, salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS dr FROM emp) t
WHERE dr = 3;                                   -- Vikram and Karan, 95000

-- 2. DISTINCT with LIMIT/OFFSET: just the value
SELECT DISTINCT salary FROM emp ORDER BY salary DESC LIMIT 1 OFFSET 2;   -- 95000

-- 3. Correlated subquery: works even without window functions
SELECT DISTINCT e.salary FROM emp e
WHERE 2 = (SELECT COUNT(DISTINCT x.salary) FROM emp x WHERE x.salary > e.salary);
```

The third one reads: "a salary that has exactly N-1 distinct salaries above it". For the second-highest specifically, `SELECT MAX(salary) FROM emp WHERE salary < (SELECT MAX(salary) FROM emp)` also works (₹120,000 here).

> **Tip:** Say out loud whether you are returning the nth *distinct* salary, and what you return if there are fewer than N distinct salaries. Approach 2 returns no rows in that case; wrapping it as `SELECT (subquery) AS nth` returns a single NULL row, which LeetCode's version of the problem expects.

## LAG and LEAD: looking at neighbours

`LAG(col, n)` reads a value from n rows earlier in the window order (default 1); `LEAD` reads from n rows later. Both return NULL at the edges, or a default you pass as the third argument.

```sql
CREATE TABLE sales (day DATE PRIMARY KEY, amount INT);
INSERT INTO sales VALUES ('2026-03-01',400), ('2026-03-02',250), ('2026-03-03',600), ('2026-03-04',300), ('2026-03-05',650);

SELECT day, amount,
       LAG(amount)  OVER (ORDER BY day) AS prev_day,
       amount - LAG(amount) OVER (ORDER BY day) AS change,
       LEAD(amount) OVER (ORDER BY day) AS next_day
FROM sales;
```

| day | amount | prev_day | change | next_day |
|---|---|---|---|---|
| 03-01 | 400 | NULL | NULL | 250 |
| 03-02 | 250 | 400 | -150 | 600 |
| 03-03 | 600 | 250 | 350 | 300 |
| 03-04 | 300 | 600 | -300 | 650 |
| 03-05 | 650 | 300 | 350 | NULL |

Day-over-day growth, "days when sales went up", gaps between a user's logins and "consecutive" problems are all built on `LAG`/`LEAD`. Without them you would need a self join on `day = previous day`, which breaks when days are missing.

## Running totals and moving averages

Add `ORDER BY` to an aggregate's window and it becomes cumulative:

```sql
SELECT day, amount,
       SUM(amount) OVER (ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
       AVG(amount) OVER (ORDER BY day ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS moving_avg_3
FROM sales;
```

The running totals are 400, 650, 1250, 1550, 2200. The 3-day moving average on 03-03 is (400 + 250 + 600) / 3 ≈ 416.67; on the first two days it averages over fewer rows.

Why spell out `ROWS BETWEEN …`? With `ORDER BY` but no frame, the default frame is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. `RANGE` treats rows with the same `ORDER BY` value as peers, so if two rows share a date, both get the total including each other. `ROWS` counts physical rows one at a time. When the order key is unique the two give the same result, but being explicit avoids surprises.

Running totals per group just add `PARTITION BY`, for example each customer's cumulative spend: `SUM(amount) OVER (PARTITION BY customer_id ORDER BY ordered_at)`.

## Other handy window functions

- `NTILE(4) OVER (ORDER BY salary)` splits rows into four roughly equal buckets (quartiles).
- `FIRST_VALUE(name) OVER (PARTITION BY dept ORDER BY salary DESC)` gives the top earner's name on every row of the department.
- `PERCENT_RANK()` and `CUME_DIST()` give relative standing between 0 and 1.
- `COUNT(*) OVER ()` puts the total row count on every row, handy for "percentage of total": `amount * 100.0 / SUM(amount) OVER ()`.

## Interview questions

**Q:** What is the difference between GROUP BY and a window function?

`GROUP BY` collapses each group into one output row, so you lose the individual rows. A window function computes over a group of related rows but returns a value on every row, so you can show each employee alongside their department average or rank.

**Q:** Explain ROW_NUMBER, RANK and DENSE_RANK with ties.

For salaries 100, 90, 90, 80: `ROW_NUMBER` gives 1, 2, 3, 4 (ties broken arbitrarily), `RANK` gives 1, 2, 2, 4 (skips after a tie), and `DENSE_RANK` gives 1, 2, 2, 3 (no gaps). Use `DENSE_RANK` for nth distinct value, `ROW_NUMBER` for exactly one row per group.

**Q:** Find the second highest salary.

`SELECT MAX(salary) FROM emp WHERE salary < (SELECT MAX(salary) FROM emp)`, or more generally `DENSE_RANK() OVER (ORDER BY salary DESC)` in a subquery and filter `= 2`. Mention ties and what to return when there is no second salary.

**Q:** Why can you not use a window function in a WHERE clause?

Window functions are evaluated after `WHERE`, `GROUP BY` and `HAVING`, so their values do not exist yet when `WHERE` runs. Compute the window function in a subquery or CTE and filter in the outer query.

**Q:** What is the difference between WHERE and HAVING when both could work?

A condition that does not use an aggregate can go in either, but it belongs in `WHERE`: it removes rows before grouping, so less work is done. `HAVING` is for conditions on aggregates like `SUM(amount) > 10000`.

**Q:** How would you compute a running total of daily revenue?

`SUM(amount) OVER (ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`. Add `PARTITION BY` to restart the total for each customer or month. Before window functions you needed a self join or correlated subquery, which is quadratic.

**Q:** How do you get the latest order for each customer?

Number each customer's orders with `ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_at DESC)` in a CTE, then keep `rn = 1`. Add a tie-breaker like `order_id DESC` if two orders can share a timestamp.

## Further reading

- [PostgreSQL tutorial: Window functions](https://www.postgresql.org/docs/current/tutorial-window.html)
- [PostgreSQL docs: Window function reference](https://www.postgresql.org/docs/current/functions-window.html)
- [PostgreSQL docs: Aggregate functions](https://www.postgresql.org/docs/current/functions-aggregate.html)
- [MySQL 8.0 manual: Window functions](https://dev.mysql.com/doc/refman/8.0/en/window-functions.html)
