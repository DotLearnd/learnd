---
title: Joins and subqueries
summary: Combine tables with inner, left, right, full, self and cross joins, write correlated subqueries, and know when to use EXISTS, IN or NOT EXISTS.
level: intermediate
minutes: 13
---
Real questions almost never live in one table. "Which customers have never ordered?" needs customers and orders. "Who earns more than their manager?" needs the employees table twice. After this article you will be able to pick the right join, predict exactly how many rows it returns, write correlated subqueries, and explain why `NOT IN` can silently return nothing.

## The sample data

```sql
CREATE TABLE customers (customer_id INT PRIMARY KEY, name VARCHAR(40), city VARCHAR(40));
CREATE TABLE orders (order_id INT PRIMARY KEY, customer_id INT, amount INT);

INSERT INTO customers VALUES (1,'Asha','Pune'), (2,'Ravi','Delhi'), (3,'Meena','Chennai'), (4,'Karan',NULL);
INSERT INTO orders VALUES (101,1,500), (102,1,1200), (103,2,300), (104,9,700);
```

Order 104 points at customer 9, who does not exist. In a well-designed schema a foreign key would stop that, but imported or legacy data often looks like this, and it makes the differences between joins easy to see.

## INNER JOIN: only matching pairs

A join looks at pairs of rows, one from each table, and keeps the pairs that satisfy the `ON` condition.

```sql
SELECT c.name, o.order_id, o.amount
FROM customers c
INNER JOIN orders o ON o.customer_id = c.customer_id;
```

| name | order_id | amount |
|---|---|---|
| Asha | 101 | 500 |
| Asha | 102 | 1200 |
| Ravi | 103 | 300 |

Asha appears twice because she matches two orders. Meena and Karan disappear (no orders), and order 104 disappears (no customer). `JOIN` on its own means `INNER JOIN`.

> **Tip:** The number of rows a join returns is the number of matching pairs, not the size of either table. If a key is not unique on either side, rows multiply. A "my totals doubled after adding a join" bug is almost always this.

## Outer joins: keep the unmatched rows too

A **LEFT JOIN** keeps every row from the left table. Where there is no match, the right side's columns are NULL.

```sql
SELECT c.name, o.order_id, o.amount
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id;
```

| name | order_id | amount |
|---|---|---|
| Asha | 101 | 500 |
| Asha | 102 | 1200 |
| Ravi | 103 | 300 |
| Meena | NULL | NULL |
| Karan | NULL | NULL |

A **RIGHT JOIN** is the mirror image: every order, with NULL customer columns for order 104. Most teams avoid `RIGHT JOIN` and simply swap the table order in a `LEFT JOIN`, which reads more naturally.

A **FULL OUTER JOIN** keeps unmatched rows from both sides. Here it returns six rows: the three matches, Meena and Karan with NULL orders, and order 104 with a NULL customer. PostgreSQL, SQL Server and Oracle support it. MySQL does not (as of 2026), so there you combine a left join and a right join with `UNION`.

| Join | Rows here | Keeps |
|---|---|---|
| INNER | 3 | matches only |
| LEFT | 5 | all customers |
| RIGHT | 4 | all orders |
| FULL | 6 | everything |
| CROSS | 16 | every pair (4 × 4) |

### The WHERE-clause trap

Suppose you want every customer with their orders over ₹1,000, still listing customers who have none.

```sql
-- Wrong: returns only Asha
SELECT c.name, o.order_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.amount > 1000;

-- Right: returns Asha with 102, and Ravi, Meena, Karan with NULL
SELECT c.name, o.order_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.amount > 1000;
```

`WHERE` runs after the join. For the unmatched customers `o.amount` is NULL, `NULL > 1000` is UNKNOWN, and the rows are thrown away, turning your left join into an inner join. Conditions on the right-hand table of a left join belong in `ON`.

### Anti-join: rows with no match

"Customers who have never ordered" is a left join that keeps only the unmatched rows:

```sql
SELECT c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL;          -- Meena, Karan
```

Test a column that cannot be NULL in a real match, such as the right table's primary key.

## SELF JOIN: a table joined to itself

Use the `employees(emp_id, name, salary, manager_id)` table, where `manager_id` points at another employee. To show each employee next to their manager, join the table to itself with two aliases:

```sql
SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON m.emp_id = e.manager_id;
```

The left join keeps the CEO, whose `manager_id` is NULL. A classic follow-up: employees who earn more than their manager.

```sql
SELECT e.name
FROM employees e
JOIN employees m ON m.emp_id = e.manager_id
WHERE e.salary > m.salary;
```

## CROSS JOIN: every combination

`CROSS JOIN` returns the Cartesian product. It is useful when you genuinely want all combinations, such as every size with every colour, or every store with every day of the month to find days with zero sales.

```sql
SELECT s.size, c.colour FROM sizes s CROSS JOIN colours c;
```

Forgetting the `ON` condition in old-style comma joins (`FROM a, b`) produces an accidental cross join, which on two tables of 100,000 rows is ten billion rows.

## Subqueries

A subquery is a query inside another query. There are three common places to put one.

**A scalar subquery** returns one value:

```sql
SELECT name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);
```

**A subquery in FROM** (a derived table) acts like a temporary table:

```sql
SELECT dept, avg_sal
FROM (SELECT dept, AVG(salary) AS avg_sal FROM employees GROUP BY dept) d
WHERE avg_sal > 100000;
```

A common table expression (CTE) says the same thing more readably, and is what most people write today:

```sql
WITH dept_avg AS (
  SELECT dept, AVG(salary) AS avg_sal FROM employees GROUP BY dept
)
SELECT dept, avg_sal FROM dept_avg WHERE avg_sal > 100000;
```

**A subquery in WHERE** with `IN`, `EXISTS`, `ANY` or `ALL` tests membership.

### Correlated subqueries

A correlated subquery refers to a column of the outer query, so conceptually it is evaluated once per outer row. "Employees who earn more than the average of their own department":

```sql
SELECT e.name, e.dept, e.salary
FROM employees e
WHERE e.salary > (
  SELECT AVG(x.salary) FROM employees x WHERE x.dept = e.dept
);
```

```seq
title: How a correlated subquery is evaluated (conceptually)
actors: Outer query, Subquery
Outer query -> Subquery: row Asha, dept = Engineering
Subquery --> Outer query: AVG for Engineering = 150000
Outer query -> Outer query: 180000 > 150000, keep Asha
Outer query -> Subquery: row Ravi, dept = Engineering
Subquery --> Outer query: 150000 again
note: A good optimiser caches or rewrites this into a join with a grouped table, so it does not really recompute every time.
Outer query -> Outer query: 120000 is not greater, drop Ravi
```

Modern optimisers often turn correlated subqueries into joins ("decorrelation"), but not always. If a correlated subquery is slow, rewrite it yourself as a join against a grouped CTE, or use a window function (`AVG(salary) OVER (PARTITION BY dept)`, covered in the next article).

## EXISTS vs IN vs NOT IN

`EXISTS (subquery)` is TRUE if the subquery returns at least one row. It stops at the first match, and the select list inside does not matter (`SELECT 1` is the convention).

```sql
-- Customers who have ordered at least once
SELECT c.name FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);

-- The same with IN
SELECT c.name FROM customers c
WHERE c.customer_id IN (SELECT o.customer_id FROM orders o);
```

For the positive case both give the same answer, and modern optimisers (PostgreSQL, MySQL 8, SQL Server, Oracle) usually turn both into the same **semi-join** plan. The old rule "EXISTS is faster than IN" comes from older engines; check the plan with `EXPLAIN` rather than trusting folklore.

The negative case is where they really differ. Suppose `orders` contains a row with `customer_id` NULL:

```sql
INSERT INTO orders VALUES (105, NULL, 50);

SELECT name FROM customers
WHERE customer_id NOT IN (SELECT customer_id FROM orders);
-- returns NO rows at all
```

For Meena, `3 NOT IN (1, 1, 2, 9, NULL)` means `3 <> 1 AND 3 <> 1 AND 3 <> 2 AND 3 <> 9 AND 3 <> NULL`. The last part is UNKNOWN, so the whole condition is UNKNOWN and Meena is dropped. Every customer is dropped the same way.

```sql
SELECT c.name FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);
-- Meena, Karan
```

> **Common mistake:** Using `NOT IN (subquery)` on a column that can be NULL. Prefer `NOT EXISTS` or the `LEFT JOIN … IS NULL` anti-join; both handle NULLs the way people expect.

| Need | Write |
|---|---|
| Rows that have a match | `JOIN` (if you need columns from both) or `EXISTS`/`IN` (if you only filter) |
| Rows that have no match | `NOT EXISTS` or `LEFT JOIN … WHERE right.pk IS NULL` |
| Compare with a list of constants | `IN ('a', 'b')` |

A join that is only used for filtering can duplicate rows (one per match), so you would need `DISTINCT`. `EXISTS` never duplicates the outer row.

## How databases execute joins

Interviewers at product companies sometimes ask how a join is actually computed. Three algorithms cover nearly everything:

- **Nested loop join:** for each row of the outer table, look up matches in the inner table. Fast when the outer side is small and the inner side has an index on the join column.
- **Hash join:** build a hash table on the smaller input's join key, then scan the larger input and probe it. Good for large, unsorted inputs with an equality condition.
- **Merge join:** sort both inputs on the join key (or read them already sorted from an index) and walk them together. Good when both sides are large and already ordered.

The optimiser picks one using table statistics; `EXPLAIN` shows which.

## Interview questions

**Q:** What is the difference between INNER JOIN and LEFT JOIN?

An inner join returns only pairs of rows that match the condition. A left join returns every row from the left table; when there is no match, the right table's columns are NULL. So a left join never returns fewer rows than the left table has.

**Q:** Why can NOT IN return no rows while NOT EXISTS works?

If the subquery returns a NULL, `x NOT IN (…, NULL)` evaluates to UNKNOWN for every `x` that is not in the list, so `WHERE` drops every row. `NOT EXISTS` only asks whether a matching row exists, and NULLs never match, so it behaves as expected.

**Q:** How do you find rows in one table that have no matching rows in another?

Use `NOT EXISTS` with a correlated subquery, or a `LEFT JOIN` followed by `WHERE right_table.primary_key IS NULL`. Avoid `NOT IN` on nullable columns.

**Q:** What is a correlated subquery and when is it a problem?

It is a subquery that references the outer query's columns, so it is logically evaluated once per outer row. If the optimiser cannot decorrelate it, it may run thousands of times; rewriting it as a join against a grouped CTE or as a window function usually fixes the performance.

**Q:** When would you use a self join?

When a table refers to itself, like `manager_id` in employees, or when you compare rows of the same table with each other, such as finding pairs of flights on the same route or consecutive events for the same user.

**Q:** I added a join and my SUM doubled. What happened?

The joined table has more than one matching row per original row, so each original row was repeated and counted several times. Aggregate the child table first in a subquery or CTE, then join the aggregated result, or use `EXISTS` if you only need to filter.

**Q:** Name the join algorithms a database uses.

Nested loop (good with a small outer side and an index on the inner side), hash join (equality joins on large unsorted inputs) and merge join (inputs already sorted on the key). The optimiser chooses based on statistics.

## Further reading

- [PostgreSQL tutorial: Joins between tables](https://www.postgresql.org/docs/current/tutorial-join.html)
- [PostgreSQL docs: Subquery expressions (EXISTS, IN, ANY, ALL)](https://www.postgresql.org/docs/current/functions-subquery.html)
- [PostgreSQL docs: WITH queries (CTEs)](https://www.postgresql.org/docs/current/queries-with.html)
- [Use The Index, Luke: joins and how indexes help them](https://use-the-index-luke.com/sql/join)
