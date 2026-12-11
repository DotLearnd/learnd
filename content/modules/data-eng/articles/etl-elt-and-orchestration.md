---
title: ETL, ELT and pipeline orchestration
summary: How data moves from source systems to a warehouse, why ELT replaced ETL in many teams, and how Airflow-style orchestration keeps jobs idempotent and easy to backfill.
level: beginner
minutes: 12
---
Data in a warehouse does not appear by magic. Someone writes jobs that copy it from apps, clean it and reshape it, and something has to run those jobs in the right order every day. After this article you can compare ETL and ELT, describe a pipeline as a DAG, explain the core Airflow concepts, and design jobs that can safely be rerun and backfilled.

## Extract, transform, load

Every pipeline does three things:

- **Extract**: read data from a source, such as a PostgreSQL database, a payments API, CSV files dropped by a partner, or app event logs.
- **Transform**: clean it (fix types, drop duplicates, handle nulls), join it with other data, and reshape it into tables people can use.
- **Load**: write it into the destination, usually a warehouse or a data lake.

The order of the last two letters is the whole debate.

**ETL** transforms data on a separate processing server (an ETL tool, a Python job, a Spark cluster) and loads only the finished result into the warehouse. This was the norm when warehouses were expensive appliances with little spare compute: you did not want to waste their capacity on cleaning.

**ELT** loads raw data into the warehouse first and runs the transformations inside it, usually as SQL. Cloud warehouses such as BigQuery, Snowflake and Redshift separate storage from compute and scale up on demand, so running transformations there became cheap and simple.

| | ETL | ELT |
|---|---|---|
| Where transforms run | Outside the warehouse | Inside the warehouse, mostly SQL |
| Raw data kept? | Often not | Yes, in a raw layer |
| Reprocessing after a bug | Re-extract from source | Rerun SQL on raw data already loaded |
| Typical tools | Informatica, custom Spark or Python | Fivetran or Airbyte to load, dbt to transform |
| Good when | Data must be masked before landing, or is huge and unstructured | Analysts own the logic, warehouse compute is elastic |

The biggest practical win of ELT is that raw data is kept. When someone finds a bug in revenue logic, you fix the SQL and rebuild from raw, without asking the source team for six months of data again.

> **Tip:** ETL is not dead. If personal data such as Aadhaar or card numbers must be masked before it ever reaches the warehouse, transforming first is the right call. Many real systems are a mix.

## Pipelines as DAGs

A real pipeline has many steps with dependencies. You cannot build the daily revenue table until both orders and payments have been loaded. We draw this as a **directed acyclic graph (DAG)**: tasks are nodes, arrows mean "must finish before", and there are no cycles, because a cycle would mean a task waits for itself.

```flow
title: A daily ELT pipeline
Orders DB -> Load raw orders
Payments API -> Load raw payments
Load raw orders -> Clean orders
Load raw payments -> Clean payments
Clean orders -> Build fact_revenue
Clean payments -> Build fact_revenue
Build fact_revenue -> Data quality checks
Data quality checks -> Revenue dashboard: publish only if checks pass
note: The two loads run in parallel; the fact table waits for both.
```

The DAG tells the scheduler two things: what can run in parallel (the two loads) and what must wait (the fact table). If a task fails, only its downstream tasks are blocked, and you can rerun from the failed task instead of from the start.

## Orchestration with Airflow

An **orchestrator** runs DAGs on a schedule, tracks every run, retries failures and shows you what happened. Apache Airflow is the most widely used open-source one; Dagster and Prefect are popular alternatives, and clouds offer managed Airflow (Google Cloud Composer, Amazon MWAA).

The core Airflow concepts:

- **DAG**: a Python file that declares the tasks, their dependencies and the schedule.
- **Task and operator**: a task is one step. An operator is a template for a kind of task (run a Python function, run SQL, run a Bash command, start a Spark job).
- **Sensor**: a task that waits for something, such as a file arriving in storage or another DAG finishing.
- **Scheduler**: the process that decides which tasks are ready to run.
- **Executor and workers**: where tasks actually run (locally, on Celery workers, or as Kubernetes pods).
- **DAG run and data interval**: each scheduled run covers a time window. A daily run for 10 December covers 10 December 00:00 to 11 December 00:00, and starts after that window closes.
- **XCom**: a way to pass small values (a file path, a row count) between tasks. Not for moving actual data.

```python
from datetime import datetime, timedelta
from airflow.decorators import dag, task   # Airflow 3 also offers these via airflow.sdk

@dag(
    schedule="@daily",
    start_date=datetime(2026, 1, 1),
    catchup=False,
    default_args={"retries": 3, "retry_delay": timedelta(minutes=5)},
)
def daily_revenue():
    @task
    def load_orders(ds=None):           # ds = the run's logical date, "YYYY-MM-DD"
        copy_partition("orders", ds)

    @task
    def load_payments(ds=None):
        copy_partition("payments", ds)

    @task
    def build_fact(ds=None):
        run_sql("build_fact_revenue.sql", run_date=ds)

    [load_orders(), load_payments()] >> build_fact()

daily_revenue()
```

Notice that every task takes the run's date as a parameter instead of calling `datetime.now()`. That single habit is what makes the next section possible.

> **Common mistake:** Doing heavy work at the top level of a DAG file, such as querying a database to build the task list. The scheduler parses DAG files repeatedly, so that code runs over and over. Keep heavy work inside tasks.

## Idempotent jobs

A job is **idempotent** if running it once or five times for the same input gives the same result. This matters because jobs are rerun all the time: a retry after a network blip, a manual rerun after a bug fix, a backfill.

Consider a job that appends yesterday's orders:

```sql
INSERT INTO fact_orders
SELECT * FROM raw_orders WHERE order_date = CURRENT_DATE - 1;
```

If it fails halfway and retries, or someone reruns it, you get duplicates. Two problems: it appends blindly, and it depends on the wall clock, so rerunning it next week loads the wrong day.

The idempotent version takes the date as a parameter and replaces that day's slice:

```sql
BEGIN;
DELETE FROM fact_orders WHERE order_date = :run_date;
INSERT INTO fact_orders
SELECT * FROM raw_orders WHERE order_date = :run_date;
COMMIT;
```

Warehouses offer the same idea natively: overwrite a partition (`INSERT OVERWRITE` in Spark and Hive, partition replacement in BigQuery) or `MERGE` on a unique key. The rules to remember:

1. **Parameterise by the logical date**, never by "now".
2. **Overwrite or merge**, never blind append.
3. **Write atomically**: write to a temporary table or partition, then swap, so readers never see half a day.
4. **Make side effects safe**: if a task sends an email or calls an API, record that it was done so a retry does not repeat it.

## Scheduling, catchup and backfill

Because each run covers a fixed interval and reads its date from the scheduler, you can run the pipeline for any past date. This is a **backfill**: you fixed the revenue logic on 11 December and now need to rebuild January to November. With idempotent tasks you simply run the DAG for each of those dates; each run replaces its own day.

In Airflow 2.x that looks like this:

```bash
airflow dags backfill daily_revenue --start-date 2026-01-01 --end-date 2026-11-30
```

As of 2026, Airflow 3 replaced that command: backfills are created from the UI or with `airflow backfill create`, and the scheduler runs them. Check the docs for your version; the idea is identical.

**Catchup** is the automatic version: if a DAG has a start date in the past, or was paused for a week, the scheduler can create runs for every missed interval. In Airflow 3 the default is off; turn it on deliberately when you want missed days filled in.

Some practical scheduling advice:

- Use **retries with a delay** for flaky sources; most failures are temporary.
- Prefer **sensors or dataset/asset-based triggers** over guessing times ("run at 2 AM and hope the file is there").
- Set **SLAs or alerts** so you hear about a late pipeline before the business does.
- Limit **concurrency** for backfills so a year of reruns does not overwhelm the source database.

## dbt, briefly

**dbt** (data build tool) handles the T in ELT. Each model is a `SELECT` statement in a file; dbt turns it into a table or view in the warehouse. Models refer to each other with `ref()`, and dbt builds the dependency DAG from those references.

```sql
-- models/marts/fact_revenue.sql
SELECT o.order_date, o.city, SUM(p.amount) AS revenue
FROM {{ ref('stg_orders') }} o
JOIN {{ ref('stg_payments') }} p ON p.order_id = o.order_id
GROUP BY 1, 2
```

dbt also adds tests (`unique`, `not_null`, relationships), documentation and incremental models. A common setup: Airflow orchestrates the whole flow (extract, load, then `dbt build`, then publish), and dbt owns the SQL transformations.

## Interview questions

**Q:** What is the difference between ETL and ELT?

In ETL data is transformed on a separate engine and only the result is loaded. In ELT raw data is loaded into the warehouse first and transformed there, usually with SQL. ELT became common because cloud warehouses have elastic compute, and keeping raw data makes reprocessing easy.

**Q:** What does idempotent mean for a data pipeline, and how do you achieve it?

Running the job any number of times for the same date gives the same result. I parameterise every task by the run's logical date, and write by overwriting that date's partition or merging on a unique key instead of appending. Writes are atomic so a failed run leaves no partial data.

**Q:** What is a backfill and what makes a pipeline backfill-friendly?

A backfill reruns a pipeline for past intervals, for example after fixing a bug or adding a new table. It works only if tasks read their date from the scheduler rather than the clock, and are idempotent. I also cap concurrency so the backfill does not overload sources.

**Q:** Explain DAG, task, operator and sensor in Airflow.

A DAG defines a workflow: tasks, dependencies and schedule. A task is one step; an operator is a reusable template for a type of task, such as running SQL. A sensor is a task that waits for a condition, like a file arriving, before downstream tasks run.

**Q:** A daily job fails at 3 AM because the source file arrived late. How would you redesign it?

Replace the fixed-time assumption with a sensor or an event or dataset trigger that starts the job when the file lands, with a timeout. Add retries with delay, and an alert if the file has not arrived by a deadline. The job itself stays idempotent so a late rerun is safe.

**Q:** Why should you not pass large data through XCom?

XCom values are stored in Airflow's metadata database, which is meant for small metadata. Large data slows the scheduler and the database. Tasks should write data to storage and pass only a path or table name.

**Q:** Where does dbt fit in a data stack?

dbt is the transformation layer in ELT. Models are SQL SELECT statements that dbt materialises as tables or views, ordered by their ref() dependencies, with built-in tests and docs. An orchestrator such as Airflow usually triggers dbt after loading.

## Further reading

- [Apache Airflow documentation: DAGs](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dags.html)
- [Apache Airflow documentation: best practices](https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html)
- [dbt documentation: what is dbt](https://docs.getdbt.com/docs/introduction)
- [Wikipedia: Extract, load, transform](https://en.wikipedia.org/wiki/Extract,_load,_transform)
