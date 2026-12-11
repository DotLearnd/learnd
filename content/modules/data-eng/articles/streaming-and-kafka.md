---
title: Streaming with Kafka, Spark and Flink
summary: How Kafka topics, partitions, consumer groups and offsets work, what at-least-once and exactly-once really mean, and how windows and watermarks handle late events.
level: advanced
minutes: 15
---
Batch jobs answer "what happened yesterday". Streaming answers "what is happening now": fraud checks on a UPI payment, live delivery ETAs, a dashboard of orders per minute. After this article you can explain how Kafka stores and serves events, how consumer groups scale reading, what the three delivery guarantees mean in practice, and how stream processors use windows and watermarks to deal with late data.

## Kafka in one picture

Apache Kafka is a distributed, durable **log**. Producers append events to it, consumers read them, and the events stay for a configured time whether or not anyone has read them. That last point is what separates Kafka from a traditional queue, where a message disappears once consumed.

Core terms:

- **Broker**: one Kafka server. A cluster has several.
- **Topic**: a named stream of events, such as `payments`.
- **Partition**: a topic is split into partitions. Each partition is an ordered, append-only sequence of events stored on disk.
- **Offset**: the position of an event within its partition: 0, 1, 2 and so on. Offsets are per partition, not per topic.
- **Retention**: events are deleted after a time or size limit (say 7 days). A **compacted** topic instead keeps the latest event for each key, which is handy for "current state" topics.
- **Replication**: each partition has a **leader** replica that serves reads and writes and **follower** replicas on other brokers. Followers that are fully caught up form the **in-sync replica set (ISR)**. If the leader's broker dies, an in-sync follower takes over.

As of Kafka 4.0 (2025), clusters manage their own metadata with the built-in **KRaft** protocol; the old dependency on ZooKeeper is gone.

## Producers, keys and ordering

When a producer sends an event with a **key**, Kafka hashes the key to pick the partition. All events with the same key go to the same partition, and within a partition order is guaranteed. So if you key payment events by `account_id`, every event for one account is processed in order. There is **no ordering guarantee across partitions**.

Events without a key are spread across partitions for balance.

Durability is controlled by the producer's `acks` setting:

- `acks=0`: do not wait for anything. Fastest, can lose data.
- `acks=1`: wait for the leader to write it. Lost if the leader dies before followers copy it.
- `acks=all`: wait for all in-sync replicas. Combined with the topic setting `min.insync.replicas=2` and a replication factor of 3, an acknowledged write survives one broker failure.

> **Common mistake:** Choosing too few partitions. Partitions are the unit of parallelism for consumers, and while you can add partitions later, doing so changes which partition a key maps to and breaks per-key ordering for existing keys. Plan for growth up front.

## Consumer groups and offsets

Consumers that share a `group.id` form a **consumer group** and split the topic's partitions among themselves. Each partition is read by exactly one consumer in the group at a time.

- A topic with 6 partitions and 3 consumers: each consumer reads 2 partitions.
- 6 partitions and 6 consumers: one each.
- 6 partitions and 8 consumers: 2 consumers sit idle. **Partitions cap a group's parallelism.**

Different groups are independent. The fraud service and the analytics loader can both read the whole `payments` topic, each at its own pace, each with its own offsets.

When a consumer joins, leaves or crashes, the group **rebalances**: partitions are reassigned among the live consumers.

A consumer tracks progress by **committing offsets**: "in partition 3, I have processed everything before offset 1042". Kafka stores committed offsets in an internal topic. After a restart or rebalance, the new owner of the partition resumes from the last committed offset.

```seq
title: At-least-once consumption from one partition
actors: Producer, Broker, Consumer, Database
Producer -> Broker: append payment event (offset 1041)
Broker --> Producer: ack (acks=all)
Consumer -> Broker: poll partition 3 from offset 1041
Broker --> Consumer: events 1041 to 1045
Consumer -> Database: write the 5 results
Consumer -> Broker: commit offset 1046
note: If the consumer crashes after writing but before committing, the next owner rereads 1041 to 1045 and writes them again.
```

## Delivery semantics

When to commit, relative to processing, decides the guarantee.

**At-most-once**: commit first, then process. If the consumer crashes mid-processing, those events are skipped forever. Acceptable for metrics where a small loss does not matter.

**At-least-once**: process first, then commit (the diagram above). A crash between the two causes **duplicates**, never loss. This is the most common choice, and you make it safe by making processing **idempotent**: write with an upsert keyed on an event id, or deduplicate downstream.

**Exactly-once**: each event affects the result exactly once. Kafka provides two building blocks:

- The **idempotent producer** (enabled by default since Kafka 3.0) attaches sequence numbers so broker-side retries do not create duplicates in the log.
- **Transactions** let a read-process-write application write its output to Kafka topics and commit its input offsets atomically. Consumers reading with `isolation.level=read_committed` never see aborted writes.

The honest interview answer: exactly-once is guaranteed *within Kafka* (topic to topic, as Kafka Streams and Flink do with transactions). When the output goes to an external system such as a database, you get **effectively once** only by combining at-least-once delivery with an idempotent or transactional sink, for example storing the offsets in the same database transaction as the results.

| Guarantee | Commit timing | Failure result | Typical use |
|---|---|---|---|
| At-most-once | Before processing | Loss | Low-value metrics |
| At-least-once | After processing | Duplicates | Most pipelines, with idempotent writes |
| Exactly-once | Atomic with output | Neither | Kafka-to-Kafka processing, payments |

## Event time, windows and watermarks

Consider "orders per city per minute". Each event carries an **event time** (when the order was placed on the phone). The processor sees it at a **processing time**, which can be seconds or hours later if the phone was offline in a metro tunnel. Aggregating by processing time is easy but wrong for analytics; you almost always want event time.

Aggregations over a stream need **windows**, because the stream never ends:

- **Tumbling windows**: fixed size, no overlap. 12:00 to 12:01, 12:01 to 12:02. Each event belongs to exactly one window.
- **Sliding (hopping) windows**: fixed size that advances by a smaller step, such as a 10-minute window every minute. Windows overlap, so an event belongs to several.
- **Session windows**: grouped by activity per key, closing after a gap of inactivity (say 30 minutes). Window lengths vary. Good for user sessions.

Now the hard question: when is the 12:00 to 12:01 window finished? Late events may still arrive. Waiting forever means never emitting results and keeping state forever. A **watermark** is the processor's estimate that "no more events older than time T are expected". A common rule is watermark = largest event time seen minus an allowed lateness. Once the watermark passes the end of a window, the window is finalised, its state is dropped, and events that arrive later than that are dropped or sent to a side output.

The allowed lateness is a trade-off: a longer delay gives more complete results but higher latency and more state in memory.

## Spark Structured Streaming

Spark Structured Streaming treats a stream as an unbounded table and lets you write the same DataFrame code as for batch. By default it runs as a series of **micro-batches** (for example every few seconds), and it records progress and state in a **checkpoint** location so a restarted query resumes where it left off.

```python
from pyspark.sql import functions as F

events = (spark.readStream.format("kafka")
          .option("kafka.bootstrap.servers", "broker:9092")
          .option("subscribe", "orders")
          .load())

orders = (events
          .select(F.from_json(F.col("value").cast("string"),
                              "order_id STRING, city STRING, amount DOUBLE, event_time TIMESTAMP").alias("o"))
          .select("o.*"))

per_minute = (orders
              .withWatermark("event_time", "10 minutes")
              .groupBy(F.window("event_time", "1 minute"), "city")
              .agg(F.count("*").alias("orders"), F.sum("amount").alias("revenue")))

(per_minute.writeStream
   .outputMode("append")                        # emit each window once, after the watermark passes it
   .format("parquet")
   .option("path", "s3://lake/orders_per_minute/")
   .option("checkpointLocation", "s3://lake/_checkpoints/orders_per_minute/")
   .start())
```

Output modes matter: **append** emits only finalised rows (needs a watermark for aggregations), **update** emits rows that changed in each micro-batch, and **complete** rewrites the whole result each time (only for small results).

## Flink in brief

Apache Flink processes events one at a time rather than in micro-batches, which gives lower latency, and it was designed around event time from the start. Key ideas:

- **Keyed state**: per-key state (counts, last seen value) managed by Flink and kept in memory or RocksDB.
- **Checkpoints**: Flink periodically injects barriers into the stream and snapshots all operator state consistently. On failure it restores the latest checkpoint and replays from the matching Kafka offsets, which, with transactional sinks, gives exactly-once results.
- **Watermarks and windows** work as described above, with options for allowed lateness and side outputs for late data.

A typical interview framing: Spark Structured Streaming if the team already uses Spark and seconds of latency is fine; Flink for low-latency, stateful, event-time-heavy processing.

## Interview questions

**Q:** How does Kafka guarantee ordering?

Order is guaranteed only within a partition. Events with the same key are hashed to the same partition, so keying by an entity id such as account_id keeps that entity's events in order. There is no global order across partitions.

**Q:** A topic has 4 partitions and your consumer group has 10 consumers. What happens?

Each partition is assigned to one consumer in the group, so 4 consumers get one partition each and 6 sit idle. To scale further you need more partitions, planned carefully because adding partitions changes key-to-partition mapping.

**Q:** Explain at-least-once versus exactly-once delivery.

At-least-once processes then commits offsets, so a crash can cause reprocessing and duplicates but never loss. Exactly-once uses Kafka's idempotent producer and transactions to commit output and input offsets atomically within Kafka. For external sinks you combine at-least-once with idempotent or transactional writes.

**Q:** What is a consumer group rebalance and why can it hurt?

When consumers join, leave or fail, partitions are reassigned among group members. During a rebalance affected partitions pause, and uncommitted work may be reprocessed. Cooperative rebalancing and stable consumer instances reduce the impact.

**Q:** What is a watermark?

It is the processor's threshold that says events older than a certain event time are no longer expected, usually the maximum event time seen minus an allowed lateness. Windows ending before the watermark are finalised and their state freed. Later events are dropped or handled separately.

**Q:** Tumbling, sliding and session windows: when would you use each?

Tumbling windows for non-overlapping periodic counts like orders per minute. Sliding windows for moving metrics like a 10-minute average updated each minute. Session windows for activity bursts per user that end after a period of inactivity.

**Q:** Why is processing by event time harder than by processing time?

Events can arrive late or out of order, so the processor must keep window state open and decide when a window is complete, which needs watermarks. Processing time is simple but gives wrong answers whenever there are delays.

## Further reading

- [Apache Kafka documentation](https://kafka.apache.org/documentation/)
- [Spark Structured Streaming programming guide](https://spark.apache.org/docs/latest/structured-streaming-programming-guide.html)
- [Apache Flink: timely stream processing](https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/time/)
- [Confluent Developer: free Kafka courses](https://developer.confluent.io/)
