---
title: Batch processing with Spark
summary: How Spark splits work across a cluster, why it is lazy, what partitions and shuffles cost, how broadcast and sort-merge joins differ, and how to fix skewed data.
level: intermediate
minutes: 15
---
Apache Spark is the engine most data engineering interviews assume you know. The questions are rarely about syntax; they are about what happens on the cluster when your code runs. After this article you can explain RDDs versus DataFrames, transformations versus actions, lazy evaluation, partitions and shuffles, choose between join strategies, and fix a job that is stuck because of skew.

## How a Spark application runs

A Spark application has one **driver** and many **executors**.

- The **driver** runs your program, builds a plan and splits it into small units of work.
- **Executors** are processes on worker machines. Each has some cores and memory and runs **tasks**, one task per core at a time.
- A **cluster manager** (YARN, Kubernetes, or a managed service like Databricks or Amazon EMR) hands out the machines.

Data is split into **partitions**. One task processes one partition. If a dataset has 400 partitions and your executors have 100 cores in total, Spark runs four waves of 100 tasks. Partitions are the unit of parallelism, and almost every performance question comes back to them.

## RDD versus DataFrame

Spark's original API is the **RDD** (resilient distributed dataset): a distributed collection of arbitrary objects, transformed with functions such as `map` and `filter`. "Resilient" means Spark remembers how each partition was computed (its **lineage**), so if an executor dies it recomputes lost partitions instead of keeping copies.

The **DataFrame** API, added later, represents data as rows with named, typed columns, like a table. You describe *what* you want (`filter`, `groupBy`, `join`), and Spark's **Catalyst** optimiser decides *how*: it reorders filters, prunes columns, pushes predicates into Parquet and chooses join strategies. The **Tungsten** engine then runs it with compact binary memory layouts and generated code.

| | RDD | DataFrame (and Dataset in Scala/Java) |
|---|---|---|
| Data | Any objects | Rows with a schema |
| Optimisation | None; Spark runs your lambdas as written | Catalyst query optimiser |
| Python performance | Slow: every row goes through Python | Fast: work runs in the JVM unless you use Python UDFs |
| When to use | Rare low-level control | Almost always |

```python
from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.appName("daily-revenue").getOrCreate()

orders = spark.read.parquet("s3://lake/orders/")          # transformation (lazy)
daily = (orders
         .filter(F.col("status") == "DELIVERED")            # narrow transformation
         .groupBy("order_date", "city")                     # wide: needs a shuffle
         .agg(F.sum("amount").alias("revenue")))

daily.write.mode("overwrite").partitionBy("order_date").parquet("s3://lake/daily_revenue/")  # action
```

> **Common mistake:** Writing logic as a Python UDF when a built-in function exists. A Python UDF ships every row to a Python worker and back, and Catalyst cannot see inside it. Use `pyspark.sql.functions` first; if you need a UDF, prefer a vectorised pandas UDF.

## Transformations, actions and lazy evaluation

Spark operations come in two kinds.

**Transformations** describe a new dataset from an old one: `select`, `filter`, `withColumn`, `join`, `groupBy().agg()`. They return immediately and compute nothing.

**Actions** ask for a result: `count()`, `collect()`, `show()`, `write`. Only an action makes Spark actually run.

This is **lazy evaluation**. Spark waits until an action so it can see the whole chain and optimise it as one plan. For example, if you read 50 columns, join, and then select 3, Catalyst reads only the 3 columns from Parquet in the first place.

Transformations are further split by how data moves:

- **Narrow**: each output partition depends on one input partition (`filter`, `select`, `withColumn`). No data crosses the network.
- **Wide**: an output partition needs data from many input partitions (`groupBy`, `join`, `distinct`, `orderBy`). Spark must **shuffle**.

At each shuffle Spark cuts the plan into **stages**. A **job** (one per action) is a set of stages; a stage is a set of tasks, one per partition.

```flow
title: One Spark job, split into stages at the shuffle
Read Parquet -> Filter delivered: stage 1, narrow
Filter delivered -> Partial sum per city: still stage 1
Partial sum per city -> Shuffle by city: write shuffle files
Shuffle by city -> Final sum per city: stage 2 reads them
Final sum per city -> Write output: action triggers the job
note: Narrow steps are pipelined inside one stage; the shuffle is the stage boundary.
```

You can inspect the plan with `daily.explain()` and watch stages, tasks and shuffle sizes in the Spark UI. Learning to read the UI is the fastest way to get good at Spark tuning.

## Shuffles and partitions

A **shuffle** redistributes data so that all rows with the same key land in the same partition. Each task writes its output to local disk grouped by destination, and the next stage's tasks fetch their pieces over the network. It costs disk I/O, network transfer and serialisation, so shuffles are usually the most expensive part of a job.

Ways to shuffle less:

- **Filter and select early** so less data is shuffled (Catalyst does much of this for you).
- Use aggregations that combine locally first. DataFrame `groupBy().agg()` already does a partial aggregation before the shuffle. In the RDD API, prefer `reduceByKey` over `groupByKey` for the same reason.
- **Broadcast small tables** in joins (next section).

Getting the number of partitions right matters:

- `spark.sql.shuffle.partitions` sets how many partitions a shuffle produces. The default is 200, which is too many for small data and too few for terabytes.
- **Adaptive Query Execution (AQE)**, on by default since Spark 3.2, measures real shuffle sizes at runtime and can coalesce small partitions, switch join strategies and split skewed partitions.
- `repartition(n)` does a full shuffle to get exactly `n` evenly sized partitions. `coalesce(n)` only merges existing partitions, with no shuffle, so it is cheap for reducing the count, for example before writing fewer output files.

A useful rule of thumb is partitions of roughly 100 to 200 MB, and at least two to three times as many partitions as total cores.

## Joins: broadcast versus sort-merge

Joining a 2 TB `orders` table with a 5 MB `cities` table and joining it with a 500 GB `payments` table need different strategies.

**Broadcast hash join.** Spark sends a full copy of the small table to every executor, builds a hash table from it, and each task joins its partition of the big table locally. The big table is never shuffled. Spark picks this automatically when it estimates one side is below `spark.sql.autoBroadcastJoinThreshold` (10 MB by default), and you can force it with a hint.

```python
from pyspark.sql.functions import broadcast

enriched = orders.join(broadcast(cities), "city_id")
```

Broadcasting a table that is too large can run the driver or executors out of memory, so use it for genuinely small tables.

**Sort-merge join.** The default for two large tables. Both sides are shuffled by the join key so matching keys land in the same partition, each partition is sorted, and the sorted streams are merged. It scales to any size because it can spill to disk, but it pays for two shuffles and sorts.

**Shuffle hash join** sits between them: shuffle both sides, then build a hash table on the smaller side within each partition. Spark uses it in some cases, and AQE can switch to it at runtime.

| Strategy | Shuffles | Best when |
|---|---|---|
| Broadcast hash | None for the big side | One side fits comfortably in memory |
| Sort-merge | Both sides | Both sides are large |
| Shuffle hash | Both sides | One side is medium sized, its partitions fit in memory |

## Data skew

Your job's progress bar sits at 199 of 200 tasks for an hour. The Spark UI shows one task processing 40 GB while the others processed 200 MB. That is **skew**: one key has far more rows than the others, so one partition is huge. Typical causes are a few giant customers, a city like Mumbai dominating orders, or many rows with a `NULL` or "unknown" key.

Fixes, roughly in the order to try them:

1. **Check for junk keys.** Millions of `NULL` join keys all go to one partition and match nothing anyway. Filter them out or handle them separately.
2. **Turn on AQE skew handling.** With `spark.sql.adaptive.skewJoin.enabled` (on by default when AQE is on), Spark splits oversized partitions in sort-merge joins into smaller tasks.
3. **Broadcast the other side** if it is small enough; with no shuffle, skew in the big table stops mattering.
4. **Salt the hot key.** Add a random number to the key on the skewed side and replicate the other side once per salt value, so one heavy key is spread over many partitions.

```python
from pyspark.sql import functions as F

SALT = 16
big = orders.withColumn("salt", (F.rand() * SALT).cast("int"))
small = customers.withColumn("salt", F.explode(F.array([F.lit(i) for i in range(SALT)])))

joined = big.join(small, ["customer_id", "salt"]).drop("salt")
```

For skewed aggregations, a two-step approach works the same way: aggregate by `(key, salt)` first, then aggregate the partial results by `key`.

5. **Split the hot keys out.** Process the few heavy keys with a separate broadcast join and union the result with the normal join for everything else.

## Caching

If you reuse a DataFrame in several actions, Spark recomputes it from the source each time. `df.cache()` (or `persist()` with a storage level) keeps it in executor memory, spilling to disk if needed, after the first action computes it. Cache only what you reuse, and `unpersist()` when done; caching everything wastes memory that shuffles and joins need.

## Interview questions

**Q:** What is the difference between a transformation and an action?

A transformation such as filter or join describes a new dataset and runs nothing. An action such as count, collect or write triggers execution of the whole chain. This laziness lets Spark optimise the full plan before running it.

**Q:** Why are DataFrames usually faster than RDDs, especially in PySpark?

DataFrames have a schema, so the Catalyst optimiser can prune columns, push filters into the source and choose join strategies, and Tungsten executes the plan efficiently in the JVM. RDD code in Python sends every row through Python functions, which Spark cannot optimise.

**Q:** What is a shuffle and why is it expensive?

A shuffle moves rows between partitions so that equal keys end up together, needed for groupBy, join and distinct. It writes data to disk, sends it over the network and deserialises it, and it marks a stage boundary. Reducing shuffled data is the main lever for job speed.

**Q:** When does Spark use a broadcast join, and what is the risk?

When one side is small, below the broadcast threshold of 10 MB by default or when hinted, Spark copies it to every executor and joins without shuffling the big table. If the broadcast table is actually large, it can cause out-of-memory errors on the driver or executors.

**Q:** How would you handle a skewed join?

First check for junk keys such as nulls and filter them. Then rely on AQE skew join splitting, broadcast the smaller side if possible, or salt the hot keys by adding a random suffix and replicating the other side. Another option is to process the few hot keys separately and union the results.

**Q:** What is the difference between repartition and coalesce?

repartition does a full shuffle and produces evenly sized partitions, and can increase or decrease the count. coalesce only merges existing partitions without a shuffle, so it is cheap but can only reduce the count and may leave partitions uneven.

**Q:** What happens if an executor dies in the middle of a job?

Spark uses the lineage of the lost partitions to recompute them on other executors. If shuffle files on that executor are lost, the stages that produced them may be rerun. The job continues unless failures exceed the retry limits.

## Further reading

- [Spark SQL, DataFrames and Datasets guide](https://spark.apache.org/docs/latest/sql-programming-guide.html)
- [Spark performance tuning (AQE, joins, partitions)](https://spark.apache.org/docs/latest/sql-performance-tuning.html)
- [Spark RDD programming guide](https://spark.apache.org/docs/latest/rdd-programming-guide.html)
- [Spark cluster mode overview](https://spark.apache.org/docs/latest/cluster-overview.html)
