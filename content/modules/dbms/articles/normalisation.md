---
title: Normalisation from 1NF to BCNF
summary: Spot update, insert and delete anomalies, reason with functional dependencies and attribute closure, normalise a table step by step to BCNF, and know when to denormalise on purpose.
level: intermediate
minutes: 14
---
Normalisation is the art of splitting a table so that each fact is stored exactly once. Interviewers love it because it tests whether you can reason about data rather than memorise syntax. By the end of this article you will be able to find the keys of a table from its functional dependencies, say which normal form it is in, decompose it to 3NF or BCNF without losing information, and explain when a team should deliberately break these rules.

## Why bother: the three anomalies

A college tracks enrolments in one wide table:

| roll_no | student_name | course_id | course_title | instructor | instructor_office | grade |
|---|---|---|---|---|---|---|
| 21CS01 | Asha | CS201 | DBMS | Dr. Rao | B-104 | A |
| 21CS01 | Asha | CS202 | OS | Dr. Iyer | B-110 | B |
| 21CS02 | Ravi | CS201 | DBMS | Dr. Rao | B-104 | A |
| 21CS03 | Meena | CS201 | DBMS | Dr. Rao | B-104 | C |

It works until you change something:

- **Update anomaly:** Dr. Rao moves to office B-120. You must update three rows. Miss one and the data contradicts itself.
- **Insertion anomaly:** a new course CS305 is announced with an instructor, but no student has enrolled. You cannot add it without inventing a fake student, because `roll_no` is part of the key.
- **Deletion anomaly:** if Asha drops OS and she was its only student, deleting her row also deletes the only record that OS exists and that Dr. Iyer sits in B-110.

All three come from one cause: the table stores several independent facts (about students, courses, instructors and enrolments) in the same row. Normalisation separates them.

## Functional dependencies

A **functional dependency** (FD) `X → Y` means: whenever two rows agree on X, they must agree on Y. X determines Y. FDs come from the business rules, not from whatever data happens to be in the table today.

For the enrolment table the rules give us:

- `roll_no → student_name`
- `course_id → course_title, instructor`
- `instructor → instructor_office`
- `roll_no, course_id → grade`

Some vocabulary you will hear:

- **Trivial FD:** Y is part of X, such as `roll_no, course_id → roll_no`. Always true and uninteresting.
- **Partial dependency:** a non-key column depends on only part of a composite key (`course_id → course_title` when the key is `{roll_no, course_id}`).
- **Transitive dependency:** a non-key column depends on another non-key column (`course_id → instructor → instructor_office`).
- **Prime attribute:** a column that is part of some candidate key.

### Attribute closure: finding keys

The closure X⁺ is every attribute you can derive from X using the FDs. If X⁺ contains every column, X is a super key; if no proper subset of X also does, X is a candidate key.

Work through a textbook-style example. R(A, B, C, D, E) with FDs `A → B`, `B → C`, `CD → E`.

1. Start with {A}: A gives B, B gives C. {A}⁺ = {A, B, C}. Not everything.
2. Notice D never appears on the right side of any FD, so every key must contain D. Same for A.
3. {A, D}⁺: A gives B, B gives C, CD gives E. {A, D}⁺ = {A, B, C, D, E}. A key.
4. Neither {A} nor {D} alone works, so {A, D} is a candidate key, and the only one.

> **Tip:** Attributes that never appear on the right side of any FD must be in every candidate key. Start from them; it cuts the search from guessing to a few closures.

For the enrolment table, `roll_no` and `course_id` never appear on a right side, and `{roll_no, course_id}⁺` is every column, so that pair is the only candidate key.

## The normal forms

Each normal form adds one rule on top of the previous one.

### First normal form (1NF)

Every column holds a single, atomic value, and there are no repeating groups. A `phones` column with `"98400…, 99620…"` violates 1NF, as do columns `course1, course2, course3`. Fix it by giving each value its own row, usually in a separate table: `student_phones(roll_no, phone)`.

Our enrolment table is already in 1NF.

### Second normal form (2NF)

1NF, and no non-prime attribute depends on **part** of a candidate key. 2NF only matters when a key is composite.

Our table breaks it: `student_name` depends only on `roll_no`, and `course_title` and `instructor` depend only on `course_id`. Split each partial dependency into its own table:

```sql
students(roll_no PK, student_name)
courses(course_id PK, course_title, instructor, instructor_office)
enrolments(roll_no FK, course_id FK, grade, PRIMARY KEY (roll_no, course_id))
```

The insertion anomaly is gone: a new course is just a row in `courses`.

### Third normal form (3NF)

2NF, and no non-prime attribute depends on another non-prime attribute (no transitive dependencies). The formal test: for every non-trivial FD `X → Y`, either X is a super key or every attribute in Y is prime.

`courses` breaks it: `course_id → instructor → instructor_office`. The office is a fact about the instructor, not the course. Split it out:

```sql
instructors(instructor PK, office)
courses(course_id PK, course_title, instructor FK)
```

Now Dr. Rao's office is stored once. A popular memory aid: every non-key attribute must depend on "the key, the whole key, and nothing but the key".

```flow
title: Normalising the enrolment table
Wide table -> 1NF: atomic values, already true
1NF -> 2NF: remove partial dependencies
2NF -> Students
2NF -> Enrolments
2NF -> Courses with office
Courses with office -> 3NF: remove transitive dependency
3NF -> Courses
3NF -> Instructors
```

### Boyce-Codd normal form (BCNF)

BCNF is stricter: for every non-trivial FD `X → Y`, X must be a super key. Full stop. The 3NF escape hatch ("unless Y is prime") is removed.

Most 3NF tables are already in BCNF. The difference appears only when there are overlapping candidate keys. Classic case: a coaching centre where

- each teacher teaches exactly one subject: `teacher → subject`
- for each subject, a student has exactly one teacher: `student, subject → teacher`

| student | subject | teacher |
|---|---|---|
| Asha | Maths | Mr. Khan |
| Asha | Physics | Ms. Das |
| Ravi | Maths | Mr. Khan |
| Meena | Maths | Mrs. Pillai |

Candidate keys are `{student, subject}` and `{student, teacher}`. Every attribute is prime, so the table is in 3NF. But `teacher → subject` has a left side that is not a super key, so it is not in BCNF. The anomaly: if Mrs. Pillai's only student leaves, we forget that she teaches Maths.

Decompose on the offending FD: `teacher_subject(teacher PK, subject)` and `student_teacher(student, teacher)`. This is lossless (joining them back gives exactly the original rows), but the rule "a student has one teacher per subject" now spans two tables and can no longer be enforced by a simple key. That is the trade-off.

| Form | Rule in one line |
|---|---|
| 1NF | Atomic values, no repeating groups |
| 2NF | No partial dependency on a composite key |
| 3NF | No transitive dependency of a non-prime attribute |
| BCNF | Every determinant is a super key |

Higher forms exist (4NF removes multi-valued dependencies, 5NF removes join dependencies), but interviews rarely go beyond BCNF. Know that 4NF handles cases like "a teacher's subjects and a teacher's languages stored in one table", which would create every combination.

## Two properties of a good decomposition

When you split a table you want:

1. **Lossless join:** joining the pieces gives back exactly the original rows, no more, no fewer. A decomposition of R into R1 and R2 is lossless if the common attributes form a key of at least one of them. In our 2NF step, `enrolments` and `courses` share `course_id`, which is the key of `courses`, so the join is lossless.
2. **Dependency preservation:** every FD can be checked within a single table, without joins.

Decomposition to 3NF can always achieve both. BCNF always achieves lossless join but sometimes cannot preserve every dependency, as the coaching example showed. That is why some designers stop at 3NF.

> **Common mistake:** Splitting tables on columns that are not a key of either piece, such as splitting `(student, course, grade)` into `(student, grade)` and `(course, grade)`. Joining them back on `grade` creates spurious rows that never existed. Always split so the shared columns are a key of one side.

## When to denormalise

Normalised schemas are ideal for writes and correctness. Reads sometimes pay for it with many joins. Teams deliberately denormalise when:

- **Read-heavy dashboards and reports** join five tables on every page load. A data warehouse often uses a star schema (a fact table surrounded by wide dimension tables) that is intentionally not in 3NF.
- **Derived values are expensive** to compute, such as an order's total or a post's like count. Storing `orders.total_amount` or `posts.like_count` avoids aggregating thousands of rows per read.
- **Data is spread across services or shards** where joins are impossible, so a copy of the customer's name travels with each order.
- **History must be frozen:** an invoice should keep the price and address at the time of sale, even if the product price changes later. This one is not even denormalisation; it is a different fact ("price charged") from the current price.

Denormalising has a cost: you must keep the copies in sync, with triggers, application code, materialised views or background jobs, and accept some staleness. A good rule is to start normalised and denormalise a specific hot path when you have measured that it needs it.

```sql
-- A materialised view is a controlled way to denormalise in PostgreSQL
CREATE MATERIALIZED VIEW course_stats AS
SELECT c.course_id, c.course_title, COUNT(e.roll_no) AS enrolled
FROM courses c LEFT JOIN enrolments e ON e.course_id = c.course_id
GROUP BY c.course_id, c.course_title;

REFRESH MATERIALIZED VIEW course_stats;   -- run on a schedule
```

## Interview questions

**Q:** What is normalisation and why do we do it?

It is organising tables so each fact is stored once, by splitting tables along their functional dependencies. It removes update, insertion and deletion anomalies and reduces redundancy, which keeps data consistent.

**Q:** Explain 2NF and 3NF with an example.

2NF removes partial dependencies: in `enrolments(roll_no, course_id, student_name, grade)` with key `{roll_no, course_id}`, `student_name` depends only on `roll_no`, so it moves to a `students` table. 3NF removes transitive dependencies: in `courses(course_id, instructor, instructor_office)`, the office depends on the instructor, so it moves to an `instructors` table.

**Q:** What is the difference between 3NF and BCNF?

3NF allows an FD `X → Y` where X is not a super key if Y is a prime attribute; BCNF does not allow that exception, so every determinant must be a super key. The difference shows up only with overlapping candidate keys, and BCNF decomposition may lose dependency preservation.

**Q:** How do you find the candidate keys of a relation given its FDs?

Start with attributes that never appear on the right side of any FD, since they must be in every key. Compute their closure; if it covers all attributes, that set is the key. Otherwise add other attributes one at a time and compute closures, keeping only minimal sets.

**Q:** What is a lossless decomposition?

One where joining the decomposed tables gives back exactly the original relation. For a split into two tables it is guaranteed when the common attributes are a key of at least one of the tables.

**Q:** When would you denormalise a database?

For read-heavy paths where joins or aggregations are measured to be too slow, for analytics schemas such as star schemas, and when data lives across services or shards where joins are not possible. You then take on the job of keeping copies in sync and accept possible staleness.

**Q:** Is a table with a single-column primary key automatically in 2NF?

Only if every candidate key is a single column. 2NF is about all candidate keys, not just the chosen primary key; if a composite candidate key also exists, a non-prime column could depend on part of it. With only single-column keys there is no "part" of a key to depend on, though the table can still violate 3NF.

## Further reading

- [Wikipedia: Database normalization](https://en.wikipedia.org/wiki/Database_normalization)
- [Wikipedia: Boyce–Codd normal form](https://en.wikipedia.org/wiki/Boyce%E2%80%93Codd_normal_form)
- [Wikipedia: Functional dependency](https://en.wikipedia.org/wiki/Functional_dependency)
- [PostgreSQL docs: Materialized views](https://www.postgresql.org/docs/current/rules-materializedviews.html)
