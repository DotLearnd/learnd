---
title: SQL for product analysis
summary: Write the SQL analysts are tested on - funnels, retention cohorts, DAU and MAU, growth rates and window-function patterns - with the reasoning behind each query.
level: intermediate
minutes: 16
---
Most analyst interviews include a live SQL round, and the questions are rarely about syntax. They are about turning a product question ("where do users drop off?", "are new users sticking around?") into a correct query. After this article you can build a funnel, a retention cohort table, DAU and MAU, growth rates and the classic window-function queries, and explain the choices you made.

The examples use PostgreSQL syntax and two tables:

```sql
-- users(user_id, signup_date, country, platform)
-- events(user_id, event_name, event_time)
--   event_name in ('app_open', 'view_product', 'add_to_cart', 'checkout', 'purchase')
```

## Before writing: clarify

Good candidates ask questions before typing, because product questions are ambiguous:

- **Who counts?** All users, or exclude test accounts and bots?
- **What time zone?** A "day" in IST differs from a day in UTC. Indian products usually report in IST: `(event_time AT TIME ZONE 'Asia/Kolkata')::date`.
- **Distinct users or events?** "How many purchases" and "how many purchasers" are different queries.
- **What window?** A user who adds to cart today and buys next week: is that a conversion?

Saying these out loud earns as much credit as the query.

## Funnels

A funnel counts how many users reach each step of a journey, and the conversion between steps.

```flow
title: Purchase funnel, last 7 days
App open -> View product: 62% continue
View product -> Add to cart: 18% continue
Add to cart -> Checkout: 55% continue
Checkout -> Purchase: 70% continue
note: The biggest drop is product view to cart, so start the investigation there.
```

The simple version counts distinct users who did each event at all in the window:

```sql
SELECT
  COUNT(DISTINCT user_id) FILTER (WHERE event_name = 'app_open')     AS opened,
  COUNT(DISTINCT user_id) FILTER (WHERE event_name = 'view_product') AS viewed,
  COUNT(DISTINCT user_id) FILTER (WHERE event_name = 'add_to_cart')  AS carted,
  COUNT(DISTINCT user_id) FILTER (WHERE event_name = 'checkout')     AS checked_out,
  COUNT(DISTINCT user_id) FILTER (WHERE event_name = 'purchase')     AS purchased
FROM events
WHERE event_time >= CURRENT_DATE - INTERVAL '7 days';
```

This has a flaw: a user who purchased via a deep link without "viewing a product" in the window still counts as a purchaser, so a step can exceed the one before it. A **strict, ordered funnel** requires each step to happen after the previous one. Take each user's first time at each step, then chain the conditions:

```sql
WITH firsts AS (
  SELECT user_id,
         MIN(event_time) FILTER (WHERE event_name = 'view_product') AS t_view,
         MIN(event_time) FILTER (WHERE event_name = 'add_to_cart')  AS t_cart,
         MIN(event_time) FILTER (WHERE event_name = 'purchase')     AS t_buy
  FROM events
  WHERE event_time >= CURRENT_DATE - INTERVAL '7 days'
  GROUP BY user_id
)
SELECT
  COUNT(t_view)                                                  AS viewed,
  COUNT(*) FILTER (WHERE t_cart > t_view)                         AS carted,
  COUNT(*) FILTER (WHERE t_cart > t_view AND t_buy > t_cart)      AS purchased,
  ROUND(100.0 * COUNT(*) FILTER (WHERE t_cart > t_view) / NULLIF(COUNT(t_view), 0), 1) AS view_to_cart_pct
FROM firsts;
```

Using first-occurrence times is a simplification (a user who added to cart before viewing, then viewed and added again, is missed), but it is the standard interview answer. Mention the trade-off; you will not usually be asked to solve it fully.

`FILTER (WHERE …)` is PostgreSQL. In other databases write `COUNT(DISTINCT CASE WHEN event_name = 'purchase' THEN user_id END)`, which works everywhere.

## DAU, WAU, MAU and stickiness

**DAU** (daily active users) is the number of distinct users active on a day. "Active" must be defined: opened the app, or did a meaningful action such as playing a song or placing an order. The definition matters more than the SQL.

```sql
SELECT (event_time AT TIME ZONE 'Asia/Kolkata')::date AS day,
       COUNT(DISTINCT user_id) AS dau
FROM events
GROUP BY 1
ORDER BY 1;
```

**MAU** is the number of distinct users active in the trailing 30 days. You cannot get it by adding up DAU, because the same user would be counted every day they were active. A rolling MAU needs a distinct count over a window per date, done by joining each date to the activity in its last 30 days:

```sql
WITH daily AS (
  SELECT DISTINCT user_id, (event_time AT TIME ZONE 'Asia/Kolkata')::date AS day
  FROM events
), dates AS (
  SELECT generate_series(DATE '2026-11-01', DATE '2026-11-30', INTERVAL '1 day')::date AS d
)
SELECT d.d AS day,
       COUNT(DISTINCT a.user_id) FILTER (WHERE a.day = d.d) AS dau,
       COUNT(DISTINCT a.user_id)                            AS mau_30d,
       ROUND(1.0 * COUNT(DISTINCT a.user_id) FILTER (WHERE a.day = d.d)
                 / NULLIF(COUNT(DISTINCT a.user_id), 0), 3) AS stickiness
FROM dates d
JOIN daily a ON a.day BETWEEN d.d - 29 AND d.d
GROUP BY d.d
ORDER BY d.d;
```

**Stickiness = DAU / MAU**: the share of monthly users who show up on a typical day. Around 0.5 or more is excellent for social and messaging apps; a travel booking app will naturally be far lower, so compare only within a category.

> **Common mistake:** Writing `COUNT(DISTINCT user_id) OVER (ORDER BY day ROWS 29 PRECEDING)` for MAU. Most databases, including PostgreSQL, do not allow DISTINCT in window aggregates, and the frame would count rows, not days.

## Retention cohorts

A **cohort** is a group of users who started in the same period. A retention table shows, for each signup cohort, what share were still active 1, 2, 3 … periods later. It answers "are newer users sticking around better than older ones?", which a single overall retention number hides.

```sql
WITH cohort AS (
  SELECT user_id, DATE_TRUNC('week', signup_date)::date AS cohort_week
  FROM users
), activity AS (
  SELECT DISTINCT e.user_id,
         DATE_TRUNC('week', e.event_time)::date AS active_week
  FROM events e
), joined AS (
  SELECT c.cohort_week,
         (a.active_week - c.cohort_week) / 7 AS week_number,
         a.user_id
  FROM cohort c
  JOIN activity a ON a.user_id = c.user_id AND a.active_week >= c.cohort_week
), sizes AS (
  SELECT cohort_week, COUNT(*) AS cohort_size FROM cohort GROUP BY cohort_week
)
SELECT j.cohort_week, s.cohort_size, j.week_number,
       COUNT(DISTINCT j.user_id) AS active_users,
       ROUND(100.0 * COUNT(DISTINCT j.user_id) / s.cohort_size, 1) AS retention_pct
FROM joined j
JOIN sizes s USING (cohort_week)
GROUP BY j.cohort_week, s.cohort_size, j.week_number
ORDER BY j.cohort_week, j.week_number;
```

Points worth saying in an interview:

- Cohort size comes from `users`, not from activity, so users who never came back still count in the denominator.
- Week 0 is the signup week and is usually near 100%.
- Recent cohorts have fewer weeks of data; do not compare their week 8 with an older cohort's week 8 if week 8 has not happened yet.
- This is **classic (bounded) retention**: active *in* week N. **Rolling (unbounded) retention** counts users active in week N *or later*, which is always higher. Say which one you mean.

Read the output as a triangle: rows are cohorts, columns are week numbers. A healthy product's curves flatten out (a stable core of users); a curve that keeps falling to zero means the product has not found its users yet.

## Growth and comparison patterns

**Month-over-month growth** with `LAG`:

```sql
WITH monthly AS (
  SELECT DATE_TRUNC('month', event_time)::date AS month, COUNT(*) AS orders
  FROM events
  WHERE event_name = 'purchase'
  GROUP BY 1
)
SELECT month, orders,
       LAG(orders) OVER (ORDER BY month) AS prev_orders,
       ROUND(100.0 * (orders - LAG(orders) OVER (ORDER BY month))
             / NULLIF(LAG(orders) OVER (ORDER BY month), 0), 1) AS mom_growth_pct
FROM monthly;
```

**Share of total** with an empty window:

```sql
SELECT country, COUNT(*) AS users,
       ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct_of_users
FROM users
GROUP BY country
ORDER BY users DESC;
```

`SUM(COUNT(*)) OVER ()` looks strange but is legal: the window runs after `GROUP BY`, over the grouped rows.

**Top N per group**, here the 3 most purchased products per category:

```sql
SELECT *
FROM (
  SELECT category, product_id, purchases,
         ROW_NUMBER() OVER (PARTITION BY category ORDER BY purchases DESC) AS rn
  FROM product_sales
) t
WHERE rn <= 3;
```

Use `ROW_NUMBER` for exactly 3 rows, `RANK` or `DENSE_RANK` if ties should all be included. Say which you chose and why.

**First action per user**, such as each user's first purchase and how long after signup it happened:

```sql
SELECT u.user_id,
       MIN(e.event_time) AS first_purchase,
       MIN(e.event_time)::date - u.signup_date AS days_to_first_purchase
FROM users u
JOIN events e ON e.user_id = u.user_id AND e.event_name = 'purchase'
GROUP BY u.user_id, u.signup_date;
```

**Did X but never Y**, such as users who added to cart but never purchased:

```sql
SELECT DISTINCT e.user_id
FROM events e
WHERE e.event_name = 'add_to_cart'
  AND NOT EXISTS (
    SELECT 1 FROM events p
    WHERE p.user_id = e.user_id AND p.event_name = 'purchase'
  );
```

Prefer `NOT EXISTS` over `NOT IN (subquery)`: if the subquery returns a single NULL, `NOT IN` returns no rows at all.

**Median and percentiles**:

```sql
SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY order_value) AS median_value,
       PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY order_value) AS p90_value
FROM orders;
```

## Habits that prevent wrong answers

- **Check the grain** of every table before joining. Joining `users` to `events` multiplies rows; count `DISTINCT user_id`, not rows.
- **Divide carefully.** `1 / 3` is 0 in integer arithmetic. Multiply by `100.0` or cast to numeric first, and wrap denominators in `NULLIF(x, 0)`.
- **Mind LEFT JOIN filters.** A condition on the right table in `WHERE` silently turns a LEFT JOIN into an INNER JOIN. Put it in the `ON` clause.
- **Sanity check the result.** Does the funnel decrease at each step? Is retention at most 100%? Does DAU look plausible against known numbers?

## Interview questions

**Q:** How would you calculate a conversion funnel from an events table?

Find each user's first timestamp for each step in the window, then count users whose steps happen in order, giving counts per step and conversion between consecutive steps. I would confirm whether steps must be ordered and what time window counts as a conversion. A simpler version counts distinct users per event, but steps can then exceed earlier steps.

**Q:** Why can't you sum DAU to get MAU?

Users active on several days would be counted once per day. MAU is a distinct count over the 30-day window, so you need to count distinct users across the window, for example by joining each date to activity in its trailing 30 days.

**Q:** Write the logic for a weekly retention cohort table.

Assign each user a cohort week from the signup date, find the distinct weeks each user was active, and compute week_number as the difference. Count distinct active users per cohort and week number, and divide by the cohort size taken from the users table so non-returning users stay in the denominator.

**Q:** What is the difference between bounded and unbounded retention?

Bounded or classic retention counts users active in a specific period, such as week 4. Unbounded or rolling retention counts users active in that period or any later one, so it is always at least as high. They answer different questions, so state which you are using.

**Q:** How would you find the top 3 products in each category?

Rank products within each category by sales using ROW_NUMBER or DENSE_RANK in a subquery, then filter for rank 3 or less in the outer query. ROW_NUMBER returns exactly 3 rows, while DENSE_RANK includes ties.

**Q:** What is a pitfall of NOT IN with a subquery?

If the subquery returns any NULL, NOT IN evaluates to unknown for every row and returns nothing. NOT EXISTS or a LEFT JOIN with an IS NULL check avoids the problem.

**Q:** DAU is up 10% but stickiness is down. How can both be true?

MAU grew faster than DAU, for example after a marketing campaign brought many new users who visit rarely. The product reached more people, but the average user engages less often, which deserves a look at the new cohorts' retention.

## Further reading

- [PostgreSQL tutorial: window functions](https://www.postgresql.org/docs/current/tutorial-window.html)
- [PostgreSQL reference: aggregate functions, including FILTER and PERCENTILE_CONT](https://www.postgresql.org/docs/current/functions-aggregate.html)
- [PostgreSQL docs: WITH queries (CTEs)](https://www.postgresql.org/docs/current/queries-with.html)
- [SQLBolt: interactive SQL lessons](https://sqlbolt.com/)
