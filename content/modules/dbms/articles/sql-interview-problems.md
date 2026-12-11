---
title: Ten classic SQL interview problems, solved
summary: Step-by-step solutions to the SQL problems interviewers ask most, from second highest salary and top-N per group to consecutive rows, duplicate deletion and gaps-and-islands streaks.
level: intermediate
minutes: 16
---
SQL rounds at Indian product companies and service companies alike reuse a small set of patterns. If you can solve these ten problems, explain why each solution works and name its edge cases, you can handle most variations you will meet. Each problem below gives the tables, the query, and the reasoning. Solutions use PostgreSQL syntax; MySQL 8 differences are noted where they matter. Try each one yourself before reading the answer.

## A method for any SQL problem

```flow
title: Working through a SQL question
Read the expected output -> Decide one row means what: the grain
Decide one row means what -> Pick tables and joins
Pick tables and joins -> Filter rows: WHERE
Filter rows -> Group or rank: GROUP BY or window
Group or rank -> Filter groups or ranks: HAVING or outer query
Filter groups or ranks -> Check edge cases: ties, NULLs, empty
```

Most wrong answers come from skipping the second box. "One row per department" and "one row per employee" lead to completely different queries.

The tables for most problems:

```sql
employee(id, name, salary, dept_id, manager_id)
department(id, name)
```

Sample data: in department 1 (Eng) Asha earns 180000, Arjun 130000, Ravi and Divya 120000 each, Vikram 95000; in department 2 (Sales) Karan earns 95000 and Meena 90000; in department 3 (HR) Neha earns 72000 and Fatima 70000. Asha (the CEO, with no manager) manages Ravi, Divya, Meena and Fatima; Ravi manages Vikram and Arjun; Meena manages Karan; Fatima manages Neha.

## 1. Second highest salary

Return the second highest distinct salary, or NULL if there is none.

```sql
SELECT (
  SELECT DISTINCT salary
  FROM employee
  ORDER BY salary DESC
  LIMIT 1 OFFSET 1
) AS second_highest_salary;          -- 130000
```

Why the outer `SELECT`: if there is only one distinct salary, the inner query returns no rows, but a scalar subquery with no rows evaluates to NULL, so the outer query still returns one row containing NULL. `DISTINCT` makes two people tied at the top count as one salary.

Alternative without `LIMIT`: `SELECT MAX(salary) FROM employee WHERE salary < (SELECT MAX(salary) FROM employee);` For the nth highest in general, use `DENSE_RANK() OVER (ORDER BY salary DESC)` and filter on `= n`.

## 2. Employees who earn more than their manager

```sql
SELECT e.name AS employee
FROM employee e
JOIN employee m ON m.id = e.manager_id
WHERE e.salary > m.salary;           -- Arjun, Karan, Neha
```

A self join: alias `e` is the employee, alias `m` is the row of their manager. An inner join correctly drops the CEO, who has no manager.

## 3. Find duplicate emails

`person(id, email)` with some emails repeated.

```sql
SELECT email
FROM person
GROUP BY email
HAVING COUNT(*) > 1;
```

The condition is on a count, so it must go in `HAVING`, not `WHERE`. If emails differ only by case (`Asha@x.in` vs `asha@x.in`), group by `lower(email)` and mention it to the interviewer.

## 4. Customers who never ordered

`customers(id, name)` and `orders(id, customer_id)`.

```sql
SELECT c.name
FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.customer_id = c.id
);
```

Equivalent: `LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL`. Avoid `WHERE c.id NOT IN (SELECT customer_id FROM orders)`: if any `orders.customer_id` is NULL, it returns nothing at all. Pointing this out unprompted is a strong signal in an interview.

## 5. Highest salary in each department, with ties

Return department name, employee name and salary for everyone who earns the top salary in their department.

```sql
WITH ranked AS (
  SELECT e.name, e.salary, e.dept_id,
         RANK() OVER (PARTITION BY e.dept_id ORDER BY e.salary DESC) AS rnk
  FROM employee e
)
SELECT d.name AS department, r.name AS employee, r.salary
FROM ranked r
JOIN department d ON d.id = r.dept_id
WHERE r.rnk = 1;
-- Eng Asha 180000, Sales Karan 95000, HR Neha 72000
```

`RANK` and `DENSE_RANK` both keep ties at rank 1; `ROW_NUMBER` would silently drop one of two tied top earners. A version without window functions:

```sql
SELECT d.name, e.name, e.salary
FROM employee e
JOIN department d ON d.id = e.dept_id
WHERE (e.dept_id, e.salary) IN (SELECT dept_id, MAX(salary) FROM employee GROUP BY dept_id);
```

## 6. Top three salaries in each department

"Top three salaries" usually means the top three **distinct** salary values, so use `DENSE_RANK`.

```sql
WITH ranked AS (
  SELECT name, salary, dept_id,
         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dr
  FROM employee
)
SELECT d.name AS department, r.name AS employee, r.salary
FROM ranked r
JOIN department d ON d.id = r.dept_id
WHERE r.dr <= 3
ORDER BY d.name, r.salary DESC;
```

Eng returns four people: Asha (180000), Arjun (130000), and Ravi and Divya tied at 120000. Vikram, at the fourth distinct salary, is excluded. Ask the interviewer whether ties should be included; if they want exactly three rows per department, switch to `ROW_NUMBER` with a tie-breaker.

## 7. Numbers that appear at least three times in a row

`logs(id, num)` with ids 1 to 9 and nums `1, 1, 1, 2, 1, 2, 2, 2, 3`.

```sql
SELECT DISTINCT num AS consecutive_num
FROM (
  SELECT num,
         LAG(num)  OVER (ORDER BY id) AS prev_num,
         LEAD(num) OVER (ORDER BY id) AS next_num
  FROM logs
) t
WHERE num = prev_num AND num = next_num;    -- 1, 2
```

A row is the middle of a run of three if it equals both neighbours. `DISTINCT` stops a run of four from reporting the number twice. This assumes ids have no gaps; if they might, order by id but generate a gap-free sequence with `ROW_NUMBER()` first, or use the islands technique from problem 10. For "at least k in a row", the islands technique scales better than adding more `LAG` calls.

## 8. Days warmer than the previous day

`weather(id, record_date, temperature)` with readings on 1, 2, 3, 5 and 6 January (the 4th is missing): 18, 21, 20, 24, 26.

```sql
SELECT w.id
FROM weather w
JOIN weather y ON y.record_date = w.record_date - INTERVAL '1 day'
WHERE w.temperature > y.temperature;        -- ids of 2 Jan and 6 Jan
```

In MySQL write `y.record_date = DATE_SUB(w.record_date, INTERVAL 1 DAY)` or `DATEDIFF(w.record_date, y.record_date) = 1`.

The tempting `LAG(temperature) OVER (ORDER BY record_date)` answer also reports 5 January, comparing it with 3 January because the 4th is missing. "Previous day" means the calendar day, so join on the date itself, or check that `LAG(record_date)` is exactly one day earlier. Spotting this gap is what the question really tests.

## 9. Delete duplicate rows, keeping the lowest id

`person(id, email)`: ids 1 and 3 share an email, as do ids 2 and 5. Keep 1 and 2, delete 3 and 5.

```sql
-- PostgreSQL
DELETE FROM person p
USING person q
WHERE p.email = q.email
  AND p.id > q.id;

-- MySQL
DELETE p FROM person p
JOIN person q ON p.email = q.email AND p.id > q.id;
```

A row is deleted if another row has the same email and a smaller id. A portable version is `DELETE FROM person WHERE id NOT IN (SELECT MIN(id) FROM person GROUP BY email);`, but MySQL rejects a subquery that reads the table being modified (error 1093) unless you wrap it in a derived table: `… NOT IN (SELECT id FROM (SELECT MIN(id) AS id FROM person GROUP BY email) keep)`. With a window function you can also number rows per email and delete where `rn > 1`.

> **Tip:** Before running any delete in an interview or at work, show the `SELECT` that lists the rows you are about to delete. Then add a unique constraint so duplicates cannot return.

## 10. Longest login streak per user (gaps and islands)

`logins(user_id, login_date)`, one row per user per day. User 1 logged in on 1, 2, 3, 5 and 6 March; user 2 on 1, 3 and 4 March. Find each user's longest run of consecutive days.

The trick: within a streak, both the date and the row number increase by one each row, so `login_date - row_number` stays constant. Each streak gets its own constant, which becomes a group key.

| user | login_date | row_number | date minus row_number |
|---|---|---|---|
| 1 | 03-01 | 1 | 02-28 |
| 1 | 03-02 | 2 | 02-28 |
| 1 | 03-03 | 3 | 02-28 |
| 1 | 03-05 | 4 | 03-01 |
| 1 | 03-06 | 5 | 03-01 |

```sql
WITH numbered AS (
  SELECT user_id, login_date,
         login_date - CAST(ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) AS INT) AS grp
  FROM logins
),
streaks AS (
  SELECT user_id, grp, COUNT(*) AS streak_len,
         MIN(login_date) AS started, MAX(login_date) AS ended
  FROM numbered
  GROUP BY user_id, grp
)
SELECT user_id, MAX(streak_len) AS longest_streak
FROM streaks
GROUP BY user_id;                    -- user 1: 3, user 2: 2
```

In PostgreSQL, a `DATE` minus an integer is a date. In MySQL use `DATE_SUB(login_date, INTERVAL ROW_NUMBER() OVER (…) DAY)`. If a user can log in several times a day, deduplicate with `SELECT DISTINCT user_id, login_date` first, or the row numbers will break the pattern. This "gaps and islands" idea also solves consecutive seats, uninterrupted subscriptions and the "three in a row" problem above.

## Patterns to remember

| Pattern | Tool | Problems |
|---|---|---|
| Nth value, top N per group | `DENSE_RANK` / `RANK` / `ROW_NUMBER` in a CTE | 1, 5, 6 |
| Compare a row with a related row | Self join | 2, 8, 9 |
| Groups with a property | `GROUP BY … HAVING` | 3 |
| Rows with no match | `NOT EXISTS` or `LEFT JOIN … IS NULL` | 4 |
| Compare with neighbours | `LAG` / `LEAD` | 7, 8 |
| Runs of consecutive values | value minus `ROW_NUMBER` | 10 |

## Interview questions

**Q:** Why does the second-highest-salary query wrap the LIMIT query in another SELECT?

A query with `LIMIT 1 OFFSET 1` returns zero rows when there is no second salary. Used as a scalar subquery, zero rows becomes NULL, so the outer query returns exactly one row with NULL, which is the expected output.

**Q:** For "top three salaries per department", should you use RANK, DENSE_RANK or ROW_NUMBER?

`DENSE_RANK` if the question means the top three distinct salary values and wants all tied employees; `ROW_NUMBER` if it wants exactly three rows per department; `RANK` if ties should consume positions like in a competition. Clarify with the interviewer before writing.

**Q:** Why is LAG wrong for "warmer than the previous day" when dates have gaps?

`LAG` returns the previous row, not the previous calendar day. If a date is missing, it compares with an older reading. Join on `date - 1 day`, or check that the lagged date is exactly one day earlier.

**Q:** How would you delete duplicate rows but keep one copy?

Delete rows for which another row has the same key columns and a smaller id, using a self join (`DELETE … USING` in PostgreSQL, `DELETE p FROM … JOIN` in MySQL), or number rows per key with `ROW_NUMBER` and delete those with `rn > 1`. Then add a unique constraint.

**Q:** Explain the gaps-and-islands technique.

Number the rows of each group in order with `ROW_NUMBER`. For consecutive values, the value minus the row number is constant within a run and changes when there is a gap. Group by that difference to get one row per run, then count or take min and max.

**Q:** How do you find duplicates across several columns?

`GROUP BY col1, col2, col3 HAVING COUNT(*) > 1`. To see the full duplicate rows, compute `COUNT(*) OVER (PARTITION BY col1, col2, col3)` in a CTE and keep rows where it is greater than 1.

## Further reading

- [LeetCode: SQL 50 study plan](https://leetcode.com/studyplan/top-sql-50/)
- [PostgreSQL docs: Window functions tutorial](https://www.postgresql.org/docs/current/tutorial-window.html)
- [PostgreSQL docs: DELETE](https://www.postgresql.org/docs/current/sql-delete.html)
- [SQLBolt: interactive SQL lessons](https://sqlbolt.com/)
