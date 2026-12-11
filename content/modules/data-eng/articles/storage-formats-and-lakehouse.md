---
title: Storage, file formats and the lakehouse
summary: Row versus columnar storage, when to use Parquet, ORC or Avro, how compression and partitioning cut cost, and how Delta Lake and Iceberg turn a data lake into a lakehouse.
level: intermediate
minutes: 13
---
How you store data decides how fast and how cheaply you can query it. A badly laid out table can cost a hundred times more to scan than a good one holding the same rows. After this article you can explain row versus columnar storage, choose a file format, design partitions, describe what a lakehouse table format adds, and compare BigQuery, Snowflake and Redshift at the level interviews expect.

## Row versus columnar storage

Take a table of orders with 30 columns and a billion rows. An analyst runs:

```sql
SELECT city, SUM(amount) FROM orders WHERE order_date = '2026-12-10' GROUP BY city;
```

The query needs three columns out of 30.

In **row-oriented** storage, each row's values sit together on disk: all 30 columns of order 1, then all 30 of order 2. To read three columns you still read every byte of every row. This is perfect for an app that fetches or updates one whole order at a time, which is why PostgreSQL and MySQL store data this way.

In **columnar** storage, each column's values sit together: all order dates, then all cities, then all amounts. The query reads only three columns, roughly a tenth of the data. Columnar layouts also compress much better, because values in one column are similar (a column of city names repeats a few hundred values), and engines can process them in tight vectorised loops.

| | Row-oriented | Columnar |
|---|---|---|
| Best for | Reading or writing whole rows (OLTP) | Scanning a few columns over many rows (OLAP) |
| Compression | Moderate | High |
| Single-row update | Cheap | Expensive (rewrite files or blocks) |
| Examples | PostgreSQL, MySQL, Avro, CSV | Parquet, ORC, BigQuery, Snowflake, Redshift |

## Parquet, ORC and Avro

These three open formats cover most big data files you will meet.

**Parquet** is the default columnar format across Spark, pandas, Trino, BigQuery, Snowflake and the lakehouse table formats. A file is split into **row groups** (often around 128 MB), each row group stores one **column chunk** per column, and the **footer** holds the schema plus statistics such as min and max per column chunk. Two optimisations follow:

- **Column pruning (projection pushdown)**: read only the column chunks the query needs.
- **Predicate pushdown**: if the footer says a row group's `order_date` ranges from 1 to 5 December, a query for 10 December skips that row group without reading it.

**ORC** is also columnar, with similar ideas (stripes instead of row groups, built-in indexes and statistics). It grew up in the Hive ecosystem and is still common there. If you are choosing fresh today, Parquet has the wider tool support.

**Avro** is row-oriented. Its schema is written in JSON and stored in the file header, and it has well-defined rules for **schema evolution** (adding a field with a default, for example). Because it writes whole records quickly and handles changing schemas well, Avro is popular for streaming and messaging, such as Kafka messages with a schema registry, and for raw landing zones.

> **Tip:** A one-line answer that works in interviews: "Avro for writing records and evolving schemas, Parquet for reading analytics."

CSV and JSON are human readable but have no enforced types, no statistics and poor compression. Convert them to Parquet as early as possible in a pipeline.

## Compression and splittability

Compression trades CPU for less storage and less I/O. Common codecs:

| Codec | Speed | Ratio | Typical use |
|---|---|---|---|
| Snappy | Very fast | Moderate | Long-time Parquet default in Spark |
| LZ4 | Very fast | Moderate | Low-latency systems |
| Zstandard (zstd) | Fast | High | Increasingly the preferred default |
| Gzip | Slow | High | Archives, legacy files |

There is a catch called **splittability**. A distributed engine wants to split a large file so many workers read parts of it in parallel. A single 10 GB `.csv.gz` file cannot be split, because gzip must be decompressed from the start, so one worker reads it alone. Parquet and ORC compress each block independently, so they stay splittable whatever codec you choose.

## Partitioning and the small files problem

A table in a data lake is just a folder of files in object storage (Amazon S3, Google Cloud Storage, Azure Data Lake Storage). **Partitioning** splits that folder by a column's value:

```text
s3://lake/orders/order_date=2026-12-09/part-0001.parquet
s3://lake/orders/order_date=2026-12-10/part-0001.parquet
s3://lake/orders/order_date=2026-12-10/part-0002.parquet
```

A query with `WHERE order_date = '2026-12-10'` opens only one folder. This is **partition pruning**, and it is the biggest single cost saver in a lake.

Choosing the partition column well:

- Partition by what queries filter on most, usually a date.
- Keep cardinality low. Partitioning by `customer_id` creates millions of folders with tiny files.
- Aim for files of roughly 128 MB to 1 GB. Thousands of tiny files are slow, because each file costs a request and a metadata lookup. This is the **small files problem**, often caused by streaming jobs or over-partitioning. Fix it with periodic **compaction** jobs that rewrite small files into large ones.

For high-cardinality columns that are filtered often, use **clustering** (sorting data within files, sometimes called Z-ordering or bucketing) instead of partitioning, so min/max statistics let the engine skip files.

## Data lakes and their problems

A **data lake** stores raw and processed files in cheap object storage, in open formats, readable by many engines. It is cheap and flexible, but plain files have serious gaps:

- **No transactions**: a job that fails halfway leaves half-written files that readers can see.
- **No safe updates or deletes**: deleting one customer's data for a privacy request means rewriting files by hand.
- **No schema enforcement**: one job writes `amount` as a string and every reader breaks.
- **Slow listing**: finding files means listing folders, which is slow in object storage.

Without discipline, a lake turns into a "data swamp" nobody trusts.

## The lakehouse: table formats

A **table format** adds a metadata layer on top of Parquet files that records exactly which files make up the table at each version. Engines read the metadata instead of listing folders. The three main open formats are **Delta Lake**, **Apache Iceberg** and **Apache Hudi**. Together with an engine they give a lake warehouse-like features, hence "lakehouse".

```flow
title: How a lakehouse write commits
Spark job -> New Parquet files: write data
New Parquet files -> Transaction log: commit lists the new files
Transaction log -> Table version 42: atomic switch
Table version 42 -> Trino or Spark readers: read listed files only
note: Readers see version 41 or 42, never a half-written state.
```

What the metadata layer buys you:

- **ACID transactions**: a commit is a single atomic metadata change, so readers never see partial writes.
- **Updates, deletes and MERGE**: rewrite affected files and commit, so upserts and privacy deletes become one SQL statement.
- **Schema enforcement and evolution**: wrong types are rejected; adding a column is a metadata change.
- **Time travel**: query the table as of an earlier version, useful for debugging and reproducing reports.
- **Faster planning**: file statistics live in metadata, so the engine skips files without opening them.

The two you will hear about most:

- **Delta Lake** keeps an ordered transaction log of JSON commit files in a `_delta_log` folder, with periodic Parquet checkpoints. It started at Databricks and is open source.
- **Apache Iceberg** uses a tree of metadata: a table metadata file points to manifest lists, which point to manifest files listing data files with statistics. It supports **hidden partitioning** (partition by `day(order_ts)` without users having to filter on a separate column) and **partition evolution** (change the scheme without rewriting old data). It is supported by many engines and by the major cloud warehouses as of 2026.

Upserting today's changes into a Delta table and reading an older version looks like this in PySpark:

```python
from delta.tables import DeltaTable

target = DeltaTable.forPath(spark, "s3://lake/customers")
(target.alias("t")
   .merge(updates_df.alias("u"), "t.customer_id = u.customer_id")
   .whenMatchedUpdateAll()
   .whenNotMatchedInsertAll()
   .execute())

old = spark.read.format("delta").option("versionAsOf", 41).load("s3://lake/customers")  # time travel
```

## Cloud warehouses at concept level

Managed warehouses hide files completely, but all three big ones use columnar storage and massively parallel processing.

| | BigQuery | Snowflake | Redshift |
|---|---|---|---|
| Model | Serverless; no cluster to size | Separate storage and "virtual warehouses" (compute clusters) you start, stop and resize | Provisioned clusters, plus a serverless option |
| Billing idea | On-demand per bytes scanned, or reserved capacity (slots) | Credits per second of warehouse runtime, plus storage | Node hours or serverless capacity, plus storage |
| Layout tuning | Partitioning and clustering | Automatic micro-partitions, optional clustering keys | Distribution keys and sort keys |
| Good to know | `SELECT *` costs real money on-demand | Many warehouses can read the same data without contention | Distribution style decides how joins shuffle data |

Pricing models change; check each vendor's pricing page before quoting numbers. The shared lesson: separate storage from compute, read fewer columns, prune partitions, and avoid scanning what you do not need.

## Interview questions

**Q:** Why are columnar formats faster for analytics?

Analytical queries touch a few columns over many rows, and columnar storage reads only those columns. Values in a column are similar, so they compress well, and engines can process them in vectorised batches. Statistics per block let the engine skip data that cannot match the filter.

**Q:** When would you choose Avro over Parquet?

For write-heavy, record-at-a-time data such as Kafka messages or raw landing files, especially when the schema changes over time. Avro is row-based with an embedded schema and clear evolution rules. For analytical reading I would convert to Parquet.

**Q:** What is predicate pushdown in Parquet?

The reader uses min and max statistics stored in the file footer for each row group and column to skip row groups that cannot satisfy the WHERE clause. Combined with reading only needed columns, it cuts I/O dramatically.

**Q:** How do you choose a partition column, and what goes wrong if you choose badly?

Pick a low-cardinality column that most queries filter on, usually a date. A high-cardinality column like user_id creates huge numbers of tiny files, which slows listing and planning. Partitioning on a column nobody filters by gives no pruning benefit.

**Q:** What is the small files problem and how do you fix it?

Many tiny files make engines spend more time opening files and reading metadata than reading data. It is usually caused by streaming writes or over-partitioning. Fix it with compaction jobs, fewer output partitions, or a table format's optimise command.

**Q:** What does a table format like Delta Lake or Iceberg add to a data lake?

A metadata layer that tracks which files belong to each table version. That gives atomic commits, updates, deletes and MERGE, schema enforcement, time travel and faster planning from file statistics, while data stays in open Parquet files.

**Q:** Why is a single large gzip CSV slow to process in Spark?

Gzip is not splittable, so one task must read the whole file from the start while other cores sit idle. Converting it to Parquet or splitting it into many files lets Spark read in parallel.

## Further reading

- [Apache Parquet documentation](https://parquet.apache.org/docs/)
- [Apache Avro documentation](https://avro.apache.org/docs/)
- [Delta Lake documentation](https://docs.delta.io/)
- [Apache Iceberg documentation](https://iceberg.apache.org/)
