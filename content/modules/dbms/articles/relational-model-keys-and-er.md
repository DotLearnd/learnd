---
title: The relational model, keys and ER diagrams
summary: How a relational database stores data as tables, what primary, candidate, foreign and composite keys do, and how to turn an ER diagram into a schema.
level: beginner
minutes: 10
---
Almost every backend you will build or be interviewed on stores its data in a relational database such as PostgreSQL, MySQL, Oracle or SQL Server. After this article you will be able to explain what a relation is, pick the right keys for a table, read an ER diagram, and turn one into `CREATE TABLE` statements. These are the words interviewers use in every DBMS round, so we will be precise about them.

## Tables are relations

Imagine a small online bookshop. You need to remember customers, books and orders. You could keep one huge spreadsheet, but every order row would repeat the customer's name, email and city. Change the email once and you must find every copy.

The relational model, proposed by E. F. Codd in 1970, says: store each kind of thing in its own table, and connect tables through shared values. In the model's vocabulary:

| Formal word | Everyday word | Bookshop example |
|---|---|---|
| Relation | Table | `customers` |
| Tuple | Row | one customer |
| Attribute | Column | `email` |
| Domain | Allowed values of a column | valid email strings |
| Degree | Number of columns | 4 |
| Cardinality | Number of rows | 12,000 customers |

A relation is a **set** of tuples. Two consequences follow. First, row order has no meaning: the database may return rows in any order unless you ask for one with `ORDER BY`. Second, in the pure model no two rows are identical. Real SQL tables do allow duplicate rows if you do not declare a key, which is one reason we always declare one.

The schema of a relation is its name and columns, written like `customers(customer_id, name, email, city)`. The instance is the data in it right now.

## Keys: how you point at exactly one row

A key is a set of columns whose values identify a single row. Let us build up the different kinds using a `students` table from a college.

```sql
students(roll_no, aadhaar_no, email, name, branch, year)
```

- A **super key** is any set of columns that is unique for every row. `{roll_no}` works, and so does `{roll_no, name}` because adding columns to a unique set keeps it unique.
- A **candidate key** is a minimal super key: remove any column and it stops being unique. Here `{roll_no}`, `{aadhaar_no}` and `{email}` are all candidate keys. `{roll_no, name}` is not, because `roll_no` alone is enough.
- The **primary key** is the one candidate key you choose as the main identifier. It must be unique and can never be NULL. A table has at most one primary key.
- The other candidate keys are **alternate keys**. You still enforce them with `UNIQUE` constraints.
- A **composite key** is a key made of two or more columns, such as `(order_id, line_no)` for order lines.
- A **foreign key** is a column (or columns) in one table whose values must match a key in another table. It is how relations point at each other.

> **Tip:** In interviews, the chain "super key ⊇ candidate key ⊇ primary key" is a common opener. Say it, then give a one-line example. That shows you know the definitions are about minimality, not just uniqueness.

### Natural keys versus surrogate keys

`aadhaar_no` is a **natural key**: it has meaning in the real world. An auto-generated `student_id` is a **surrogate key**: it means nothing except "this row". Most production schemas use surrogate primary keys (an integer identity column or a UUID) because natural values change (people change emails), can be long, and may be sensitive. You still put a `UNIQUE` constraint on the natural key so duplicates cannot sneak in.

## Integrity constraints

The database enforces rules so bad data cannot get in, whatever the application does.

- **Entity integrity:** a primary key column cannot be NULL.
- **Referential integrity:** a foreign key value must exist in the referenced table, or be NULL if the column allows it.
- **Domain constraints:** types, `NOT NULL`, `CHECK (price > 0)`.
- **Key constraints:** `PRIMARY KEY` and `UNIQUE`.

Here is the bookshop schema with every kind of constraint:

```sql
CREATE TABLE customers (
  customer_id  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email        VARCHAR(255) NOT NULL UNIQUE,
  name         VARCHAR(100) NOT NULL,
  city         VARCHAR(60)
);

CREATE TABLE books (
  book_id  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  isbn     CHAR(13) NOT NULL UNIQUE,
  title    VARCHAR(200) NOT NULL,
  price    NUMERIC(8,2) NOT NULL CHECK (price > 0)
);

CREATE TABLE orders (
  order_id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id  BIGINT NOT NULL REFERENCES customers(customer_id),
  ordered_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_items (
  order_id  BIGINT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  book_id   BIGINT NOT NULL REFERENCES books(book_id),
  quantity  INT NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (order_id, book_id)
);
```

`GENERATED ALWAYS AS IDENTITY` is standard SQL and works in PostgreSQL and Oracle; MySQL uses `AUTO_INCREMENT` instead. Notice `order_items` has a composite primary key: the same book cannot appear twice in one order, but it can appear in many orders.

### What happens on delete?

If you delete an order, what happens to its items? The foreign key action decides:

| Action | Effect when the parent row is deleted |
|---|---|
| `NO ACTION` / `RESTRICT` (default) | The delete fails while child rows exist |
| `CASCADE` | Child rows are deleted too |
| `SET NULL` | Child foreign key becomes NULL |
| `SET DEFAULT` | Child foreign key becomes its default |

Deleting an order should delete its lines, so `CASCADE` fits. Deleting a book that people have ordered should fail, so we leave the default.

> **Common mistake:** Putting `ON DELETE CASCADE` everywhere "to make deletes easy". One careless delete of a customer can then wipe years of orders and invoices. Cascade only from a true parent to rows that cannot exist without it.

## ER diagrams: designing before you build

Before writing tables, designers sketch an **Entity-Relationship (ER) model**, introduced by Peter Chen in 1976.

- An **entity** is a thing you store data about: Customer, Book, Order. Drawn as a rectangle.
- An **attribute** is a property of an entity: name, email. Drawn as an oval; the key attribute is underlined. A **multi-valued** attribute (a customer's several phone numbers) is a double oval, and a **derived** attribute (age from date of birth) is a dashed oval.
- A **relationship** connects entities: a Customer *places* an Order. Drawn as a diamond.
- A **weak entity** cannot be identified by its own attributes alone. An order line is identified only together with its order. Drawn as a double rectangle.

### Cardinality

Cardinality says how many of one entity relate to another.

- **One-to-one (1:1):** a user has one profile.
- **One-to-many (1:N):** a customer places many orders; each order belongs to one customer.
- **Many-to-many (M:N):** an order contains many books; a book appears in many orders.

**Participation** says whether every entity must take part. Every order must have a customer (total participation, a double line). Not every customer has placed an order (partial participation).

Here is the journey from idea to tables for the bookshop:

```flow
title: From requirements to a relational schema
Requirements -> ER diagram: find entities and relationships
ER diagram -> Entity tables: one table per strong entity
ER diagram -> Foreign keys: 1:N puts the key on the many side
ER diagram -> Junction tables: M:N gets its own table
Entity tables -> Schema
Foreign keys -> Schema
Junction tables -> Schema: add constraints and indexes
```

## Mapping an ER diagram to tables

These rules turn almost any ER diagram into a schema:

1. **Strong entity:** one table; its key attribute becomes the primary key.
2. **Weak entity:** one table whose primary key is the owner's key plus its own partial key, with a foreign key to the owner (`order_items` above).
3. **1:N relationship:** put a foreign key on the "many" side. Each order stores `customer_id`.
4. **1:1 relationship:** put a foreign key with a `UNIQUE` constraint on either side, usually the side with total participation.
5. **M:N relationship:** create a junction (bridge) table holding both foreign keys, usually as a composite primary key. Attributes of the relationship, like `quantity`, live here.
6. **Multi-valued attribute:** its own table, e.g. `customer_phones(customer_id, phone)`.
7. **Derived attribute:** usually not stored; compute it when you read.

Try it on a college: Students enrol in Courses (M:N, with a grade), each Course is taught by one Professor (1:N), each Department has one Head who is a Professor (1:1).

```sql
CREATE TABLE departments (dept_id INT PRIMARY KEY, name VARCHAR(80) NOT NULL);
CREATE TABLE professors (
  prof_id  INT PRIMARY KEY,
  name     VARCHAR(80) NOT NULL,
  dept_id  INT NOT NULL REFERENCES departments(dept_id)
);
ALTER TABLE departments ADD COLUMN head_id INT UNIQUE REFERENCES professors(prof_id);
CREATE TABLE courses (
  course_id  VARCHAR(10) PRIMARY KEY,
  title      VARCHAR(120) NOT NULL,
  prof_id    INT REFERENCES professors(prof_id)
);
CREATE TABLE students (roll_no VARCHAR(12) PRIMARY KEY, name VARCHAR(80) NOT NULL);
CREATE TABLE enrolments (
  roll_no    VARCHAR(12) REFERENCES students(roll_no),
  course_id  VARCHAR(10) REFERENCES courses(course_id),
  grade      CHAR(2),
  PRIMARY KEY (roll_no, course_id)
);
```

The head of department is added with `ALTER TABLE` because `departments` and `professors` refer to each other; one of them has to exist first.

## Relational algebra in one minute

SQL is built on relational algebra, a small set of operations on relations. You rarely write it, but interviewers sometimes ask you to name the operations:

| Operation | Symbol | SQL equivalent |
|---|---|---|
| Selection (filter rows) | σ | `WHERE` |
| Projection (pick columns) | π | `SELECT col1, col2` (with `DISTINCT`) |
| Cartesian product | × | `CROSS JOIN` |
| Join | ⋈ | `JOIN … ON` |
| Union, intersection, difference | ∪ ∩ − | `UNION`, `INTERSECT`, `EXCEPT` |
| Rename | ρ | `AS` |

Selection then projection, `π name (σ city='Pune' (customers))`, is simply `SELECT DISTINCT name FROM customers WHERE city = 'Pune'`.

## Interview questions

**Q:** What is the difference between a primary key and a unique key?

Both enforce uniqueness. A table has only one primary key and its columns can never be NULL; it is the row's main identity and is what foreign keys usually reference. A table can have many unique constraints, and in most databases a unique column may hold NULLs (PostgreSQL and MySQL allow several NULLs because NULL is not equal to NULL).

**Q:** Explain super key, candidate key and primary key with an example.

A super key is any column set that uniquely identifies rows, such as `{roll_no, name}`. A candidate key is a minimal super key, such as `{roll_no}` or `{email}`. The primary key is the candidate key you pick as the main identifier; the rest become alternate keys.

**Q:** How do you represent a many-to-many relationship in tables?

With a junction table that holds a foreign key to each side, usually making the pair the composite primary key. Any attribute that belongs to the relationship itself, like the grade in a student-course enrolment, goes in the junction table.

**Q:** What is a weak entity?

An entity that cannot be uniquely identified by its own attributes and depends on an owner entity, such as an order line inside an order. Its table's primary key combines the owner's key with its own partial key, and it usually has `ON DELETE CASCADE` to the owner.

**Q:** Should you use a natural key or a surrogate key as the primary key?

Usually a surrogate key, such as an identity integer or UUID, because natural values can change, be long, or be sensitive (Aadhaar, PAN). Keep a `UNIQUE` constraint on the natural key so the business rule is still enforced.

**Q:** What is referential integrity and how is it enforced?

It means every foreign key value points to an existing row in the referenced table (or is NULL if allowed). The database enforces it with `FOREIGN KEY` constraints, rejecting inserts of unknown references and handling parent deletes according to the `ON DELETE` action.

**Q:** Why does a SQL query not return rows in insertion order?

A relation is a set, so rows have no inherent order. The database returns rows in whatever order its chosen plan produces, which can change with indexes, parallelism or updates. If order matters, you must write `ORDER BY`.

## Further reading

- [PostgreSQL docs: Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)
- [Wikipedia: Relational model](https://en.wikipedia.org/wiki/Relational_model)
- [Wikipedia: Entity–relationship model](https://en.wikipedia.org/wiki/Entity%E2%80%93relationship_model)
- [SQLBolt: interactive SQL lessons](https://sqlbolt.com/)
