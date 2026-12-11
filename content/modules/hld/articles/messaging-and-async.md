---
title: Messaging and async processing - queues, pub/sub and Kafka
summary: When to move work off the request path, the difference between queues and pub/sub, Kafka's core ideas, delivery guarantees, idempotent consumers, backpressure and event-driven design.
level: intermediate
minutes: 15
---
When a user places an order, the order must be saved before you reply. Sending the confirmation email, updating recommendations and notifying the warehouse do not need to happen before the reply. Putting that work on a message queue makes the request fast and the system sturdier. After this article you will know when to go async, how queues differ from pub/sub, how Kafka is organised, what "at-least-once" really means for your code, and how to keep a slow consumer from sinking everything.

## Why go async

Without a queue, the order service calls the email service, the inventory service and the analytics service one after another. Three problems follow:

1. **Latency adds up.** The user waits for every downstream call.
2. **Failures spread.** If the email service is down, order placement fails too, even though the order itself was fine.
3. **Spikes hurt.** A flash sale sends 20 times the normal traffic, and every downstream service must absorb it at once.

With a message broker in between, the order service writes the order, publishes an `OrderPlaced` message and replies. Consumers process messages at their own pace. This gives you:

- **Decoupling**: the producer does not know or care who consumes.
- **Buffering**: the queue absorbs spikes, and consumers catch up later.
- **Resilience**: if a consumer is down, messages wait instead of being lost.
- **Independent scaling**: add more consumers for slow work.

The price is that the system becomes **eventually consistent**: the email arrives a few seconds after the order, not inside the same request. You also get new failure modes, duplicates and ordering, covered below.

```flow
title: Order placement with async side effects
User -> Order service: POST /orders
Order service -> Orders DB: save order
Order service -> Broker: publish OrderPlaced
Broker -> Email worker: deliver
Broker -> Inventory worker: deliver
Broker -> Analytics worker: deliver
note: The user gets a response as soon as the order is saved; the three workers run independently.
```

## Queues vs pub/sub

These are two delivery styles, and most brokers support both.

**Point-to-point queue (work queue).** Each message is delivered to **one** consumer out of a pool. Ten workers share the load of resizing uploaded images; each image is resized once. Examples: RabbitMQ queues, Amazon SQS.

**Publish/subscribe (pub/sub).** Each message is delivered to **every** subscriber group. `OrderPlaced` goes to the email service, the inventory service and analytics; each gets its own copy. Examples: Kafka topics with several consumer groups, Google Cloud Pub/Sub, RabbitMQ fanout exchanges.

A common combination: pub/sub between services, and within each service a pool of workers sharing that service's copy like a queue. Kafka's consumer groups do exactly this.

## Kafka basics

Apache Kafka is a distributed, durable **log**. It is the default answer in interviews for high-volume event streams, so know its model.

- A **topic** is a named stream of messages, such as `orders`.
- A topic is split into **partitions**. Each partition is an append-only log stored on disk and replicated to other brokers. Partitions are the unit of parallelism.
- Each message in a partition has an **offset**, its position in the log. Messages are kept for a configured **retention** period (for example 7 days) or size, whether or not anyone has read them. This means consumers can **replay** old messages.
- A producer chooses the partition, usually by hashing a **key**. All messages with the same key (say, the same order ID) go to the same partition, and **ordering is guaranteed only within a partition**.
- A **consumer group** is a set of consumers sharing the work for one application. Each partition is read by exactly one consumer in the group at a time. With 12 partitions, up to 12 consumers in a group can work in parallel; a 13th would sit idle.
- Each group tracks its own position (committed offset) per partition, so different groups read independently.
- Durability comes from replication (a replication factor of 3 is common) and producer acknowledgements: with `acks=all`, a write is acknowledged only once all in-sync replicas have it.

As of 2026, current Kafka versions manage cluster metadata with their built-in KRaft consensus instead of the older ZooKeeper dependency, which Kafka 4.0 removed.

```seq
title: A Kafka consumer processing and committing
actors: Producer, Partition 3, Consumer, Database
Producer -> Partition 3: append OrderPlaced (key order-981)
note: Same key, same partition, so events for one order stay in order.
Consumer -> Partition 3: fetch from offset 1200
Partition 3 --> Consumer: messages 1200 to 1249
Consumer -> Database: apply changes
Consumer -> Partition 3: commit offset 1250
note: If the consumer crashes before committing, it re-reads from 1200 after restart: duplicates are possible.
```

**Queue broker or log?** Traditional brokers like RabbitMQ delete a message once a consumer acknowledges it and support rich routing, priorities and per-message acknowledgement; they suit task queues. Kafka keeps the log, supports replay and very high throughput, and suits event streams, analytics pipelines and feeding many independent consumers.

## Delivery guarantees

Networks and processes fail between "message received" and "work done", so a broker can promise one of three things:

- **At-most-once**: the consumer commits (or the broker deletes) before processing. A crash mid-processing loses the message. Acceptable only for data you can lose, like some metrics.
- **At-least-once**: the consumer processes first, then commits. A crash after processing but before committing means the message is delivered again. Nothing is lost; **duplicates are possible**. This is the usual default.
- **Exactly-once**: each message affects the result once. Kafka supports this for read-from-Kafka, write-to-Kafka pipelines using idempotent producers and transactions. Once your consumer has side effects outside Kafka, such as charging a card or sending an email, true exactly-once delivery is not something the broker can give you.

So the practical recipe is: **at-least-once delivery plus idempotent processing equals effectively-once results.**

## Idempotency

An operation is **idempotent** if doing it twice has the same effect as doing it once. "Set status to SHIPPED" is idempotent. "Add 100 rupees to the wallet" is not: a duplicate message credits twice.

Ways to make consumers idempotent:

1. **Make the operation naturally idempotent**: set values instead of incrementing, or use upserts keyed by a natural ID.
2. **Record processed message IDs** in the same database transaction as the effect, with a unique constraint. A duplicate fails the insert and is skipped.
3. **Use version checks**: apply an update only if the record's version is older than the event's.

Here is option 2. Every message carries a unique ID set by the producer.

```python
def handle(msg):
    with db.transaction() as tx:
        # Unique constraint on processed_messages.id makes this a no-op for duplicates.
        if not tx.insert_if_absent("processed_messages", msg.id):
            return                      # already handled
        tx.credit_wallet(msg.user_id, msg.amount)
    # commit the offset only after the transaction succeeds
```

```cpp
void handle(const Message& msg) {
    auto tx = db.beginTransaction();
    // Unique constraint on processed_messages.id makes this a no-op for duplicates.
    if (!tx.insertIfAbsent("processed_messages", msg.id)) {
        tx.rollback();
        return;                         // already handled
    }
    tx.creditWallet(msg.userId, msg.amount);
    tx.commit();
    // commit the offset only after the transaction succeeds
}
```

```java
void handle(Message msg) {
    try (Transaction tx = db.beginTransaction()) {
        // Unique constraint on processed_messages.id makes this a no-op for duplicates.
        if (!tx.insertIfAbsent("processed_messages", msg.id())) {
            return;                     // already handled; tx rolls back on close
        }
        tx.creditWallet(msg.userId(), msg.amount());
        tx.commit();
    }
    // commit the offset only after the transaction succeeds
}
```

```javascript
async function handle(msg) {
  await db.transaction(async (tx) => {
    // Unique constraint on processed_messages.id makes this a no-op for duplicates.
    const inserted = await tx.insertIfAbsent('processed_messages', msg.id);
    if (!inserted) return;              // already handled
    await tx.creditWallet(msg.userId, msg.amount);
  });
  // commit the offset only after the transaction succeeds
}
```

The key point is that the "already processed" record and the effect are written in **one** transaction. If they were separate, a crash between them would either lose the effect or process it twice.

## Retries and dead-letter queues

Some messages fail every time: bad data, a bug for one edge case. If the consumer retries forever, that **poison message** blocks the partition or queue behind it. The standard pattern is to retry a few times with backoff, then move the message to a **dead-letter queue (DLQ)**, alert someone, and continue. Engineers inspect the DLQ, fix the bug and replay the messages.

## Backpressure

Producers can outpace consumers. If the queue just grows, you get rising delay (consumer lag), and eventually memory or disk runs out. **Backpressure** is any way of making the slow part's limits felt upstream:

- **Bounded queues**: when full, the producer blocks or gets an error instead of piling up work.
- **Scale consumers** based on lag. In Kafka you can add consumers up to the partition count, which is why partition count should be planned with headroom.
- **Rate limit** producers or return 429 / 503 to clients so they slow down.
- **Load shedding**: drop low-priority work (analytics) to protect high-priority work (payments).
- Consumers **pull** at their own pace (Kafka's model), rather than being pushed more than they can handle.

Monitor **consumer lag** (how far behind the newest offset a group is). Rising lag is your early warning.

## Event-driven design

In an event-driven system, services announce facts ("OrderPlaced", "PaymentFailed") rather than calling each other with commands. Two useful patterns:

**The outbox pattern.** A service must save to its database and publish an event. Doing both separately risks one succeeding and the other failing. Instead, write the event into an `outbox` table in the **same transaction** as the business change; a separate relay process (or change data capture) reads the outbox and publishes to the broker, at-least-once. Consumers stay idempotent to handle any duplicates.

**Sagas.** A business process spanning services (reserve stock, charge payment, book courier) cannot use one database transaction. A saga runs each step as a local transaction and, if a later step fails, runs **compensating** steps (release stock, refund) to undo earlier ones. Steps can be coordinated by events between services (choreography) or by a central orchestrator.

Event-driven systems are flexible but harder to follow: one user action ripples through many services. Correlation IDs in every message and distributed tracing are essential for debugging.

> **Common mistake:** Making everything async. If the user needs the result to continue, such as "is this payment approved?", the call belongs on the synchronous path. Use queues for work the user does not have to wait for.

## Interview questions

**Q:** When would you put a message queue between two services?

When the caller does not need the result immediately, when the downstream service is slow or unreliable, or when traffic is spiky and the downstream cannot scale instantly. The queue makes the caller fast, isolates failures and smooths load. I would not use it where the user needs the answer to proceed.

**Q:** What is the difference between a queue and pub/sub?

In a queue, each message goes to exactly one of the competing consumers, which share the work. In pub/sub, every subscriber group gets its own copy of each message. Kafka combines both: each consumer group gets every message, and within a group each partition goes to one consumer.

**Q:** How does Kafka guarantee ordering?

Only within a partition. Messages with the same key are hashed to the same partition and are read in offset order by a single consumer in the group. If you need all events for one order to be processed in order, use the order ID as the key; there is no global order across partitions.

**Q:** What does at-least-once delivery mean for the consumer?

The same message may be delivered more than once, for example when a consumer crashes after processing but before committing its offset. So consumers must be idempotent: store processed message IDs in the same transaction as the effect, use upserts, or check versions. Combined, you get effectively-once results.

**Q:** How do you reliably update a database and publish an event?

Use the outbox pattern. Write the business change and an outbox row in one local transaction, then have a relay publish outbox rows to the broker and mark them sent. Publishing may repeat after a crash, so consumers are idempotent. This avoids the dual-write problem where only one of the two succeeds.

**Q:** Consumer lag keeps growing. What do you do?

First find out why: a slow dependency, a poison message being retried, or simply more traffic. Then scale consumers up to the partition count, batch work, move failing messages to a dead-letter queue, and if needed shed or rate limit low-priority producers. Longer term, add partitions and alert on lag.

## Further reading

- [Apache Kafka documentation](https://kafka.apache.org/documentation/)
- [RabbitMQ tutorials](https://www.rabbitmq.com/tutorials)
- [The System Design Primer: asynchronism section (GitHub)](https://github.com/donnemartin/system-design-primer)
