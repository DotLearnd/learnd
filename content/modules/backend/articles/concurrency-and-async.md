---
title: Concurrency and async on the backend
summary: How servers handle many requests at once - threads versus event loops, async/await, worker pools for CPU work, the race conditions that bite web apps, and moving slow work into background jobs.
level: intermediate
minutes: 15
---
A backend spends most of its time waiting: for the database, for another service, for a file. Handling thousands of users means doing useful work for some requests while others wait. Languages and frameworks solve this in two main ways, threads and event loops, and both bring the same danger: two requests touching the same data at the same time. After this article you will be able to explain how your framework handles concurrency, write concurrent I/O with async/await, choose a worker pool for CPU-heavy work, spot race conditions in ordinary web code, and push slow work into background jobs.

## I/O-bound vs CPU-bound

First ask what a request is waiting on.

- **I/O-bound** work spends its time waiting on the network or disk: a typical API handler that runs two queries and calls a payment service. The CPU is idle most of the time. Concurrency helps enormously, because while one request waits, others can run.
- **CPU-bound** work keeps the processor busy: resizing images, generating PDFs, hashing passwords, parsing huge files. Here concurrency only helps if you have more CPU cores to run on; otherwise the work just takes turns.

Most web backends are I/O-bound, which is why the models below focus on waiting efficiently.

## Model 1: a thread per request

The traditional model (classic Java servlets and Spring MVC, Ruby on Rails, Python under multi-threaded WSGI servers) gives each request its own operating system thread. The code is plain, top-to-bottom, blocking code: `rows = db.query(...)` simply pauses that thread until the rows arrive, and the OS runs other threads meanwhile.

Strengths: simple to write and debug, and stack traces make sense. Limits: OS threads are not free. Each has a stack (commonly around 1 MB reserved by default on Linux for Java threads) and switching between thousands of them costs CPU time. A server with a pool of 200 threads can serve 200 requests at once; request 201 waits, even if all 200 threads are just sleeping on the database.

Java 21 added **virtual threads**: lightweight threads managed by the JVM, many of which share a few OS threads. Blocking a virtual thread on I/O parks it cheaply, so you can have hundreds of thousands of them and keep the simple blocking style.

## Model 2: an event loop

Node.js, Python's asyncio, and frameworks like Netty use an **event loop**: a single thread that runs many tasks, switching between them whenever one starts waiting on I/O.

```flow
title: One event loop serving three requests
Request A -> Event loop: start handler, query DB
Event loop -> Database: send query for A (non-blocking)
Request B -> Event loop: start handler, call payment API
Event loop -> Payment API: send request for B (non-blocking)
Database -> Event loop: A's rows ready
Event loop -> Request A: resume handler, send response
Request C -> Event loop: start handler
Payment API -> Event loop: B's response ready
Event loop -> Request B: resume handler, send response
note: The single thread never sits idle waiting; it runs whichever task is ready.
```

Strengths: very low memory per connection, so one process can hold tens of thousands of open connections (websockets, long polling, many slow clients). Limits:

- **Never block the loop.** A CPU-heavy loop, a synchronous file read or a blocking driver freezes every request on that process, not just one.
- Code must use non-blocking libraries throughout (an async database driver, an async HTTP client).
- One process uses one core for your JavaScript or Python code; you run several processes (one per core) behind a load balancer to use the whole machine.

> **Common mistake:** Calling a blocking function inside an async handler, for example `time.sleep()` or the synchronous `requests` library inside an asyncio app, or a heavy synchronous JSON parse in Node. It looks fine in testing and stalls every user under load.

## async/await

`async/await` is the syntax that makes event-loop code read like normal code. An `async` function can pause at each `await`, letting the loop run other tasks, and resume when the awaited result is ready. The real win comes from **starting several waits at once** instead of one after another.

Suppose a dashboard needs the profile (300 ms), the orders (500 ms) and the offers (200 ms) from three services. Awaited one after another, the request takes about 1 second. Started together, it takes about as long as the slowest: 500 ms.

```python
import asyncio


async def fetch(name, seconds):
    await asyncio.sleep(seconds)          # stands in for a network call
    return name


async def dashboard():
    profile, orders, offers = await asyncio.gather(
        fetch("profile", 0.3), fetch("orders", 0.5), fetch("offers", 0.2))
    return [profile, orders, offers]      # done in about 0.5 s, not 1.0 s


print(asyncio.run(dashboard()))
```

```cpp
#include <chrono>
#include <future>
#include <iostream>
#include <string>
#include <thread>

std::string fetch(std::string name, int ms) {
    std::this_thread::sleep_for(std::chrono::milliseconds(ms));  // stands in for a network call
    return name;
}

int main() {
    auto profile = std::async(std::launch::async, fetch, "profile", 300);
    auto orders  = std::async(std::launch::async, fetch, "orders", 500);
    auto offers  = std::async(std::launch::async, fetch, "offers", 200);
    std::cout << profile.get() << " " << orders.get() << " " << offers.get() << "\n";  // about 0.5 s
}
```

```java
import java.util.concurrent.CompletableFuture;

public class Dashboard {
    static String fetch(String name, long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        return name;                                  // stands in for a network call
    }

    public static void main(String[] args) {
        var profile = CompletableFuture.supplyAsync(() -> fetch("profile", 300));
        var orders  = CompletableFuture.supplyAsync(() -> fetch("orders", 500));
        var offers  = CompletableFuture.supplyAsync(() -> fetch("offers", 200));
        CompletableFuture.allOf(profile, orders, offers).join();          // about 0.5 s
        System.out.println(profile.join() + " " + orders.join() + " " + offers.join());
    }
}
```

```javascript
const fetchFake = (name, ms) => new Promise(resolve => setTimeout(() => resolve(name), ms));

async function dashboard() {
  const [profile, orders, offers] = await Promise.all([
    fetchFake('profile', 300), fetchFake('orders', 500), fetchFake('offers', 200),
  ]);
  return [profile, orders, offers];       // done in about 0.5 s, not 1.0 s
}

dashboard().then(console.log);
```

In C++ and Java these use threads from a pool under the hood; in Python and JavaScript a single thread waits on all three at once. The effect on latency is the same. In real code, also put a **timeout** on each call and decide what happens if one fails (return partial data or fail the whole request).

## Worker pools for CPU-bound work

Event loops and I/O concurrency do nothing for CPU-heavy work. For that you need parallelism across cores:

- In Java, C++, Go and C#, a fixed-size thread pool (roughly one thread per core for pure CPU work) runs tasks in parallel.
- In standard CPython, the Global Interpreter Lock (GIL) lets only one thread run Python bytecode at a time, so threads do not speed up CPU-bound Python. Use a **process pool** (`concurrent.futures.ProcessPoolExecutor`) or a job queue with separate worker processes. As of 2026 a free-threaded CPython build without the GIL exists, but the default build still has it.
- In Node.js, use `worker_threads` or separate worker processes so heavy computation does not block the event loop.

Bound the pool and its queue. An unbounded queue of tasks hides overload until memory runs out; a bounded one lets you reject or slow down work early (backpressure).

## Race conditions in web apps

You do not need explicit threads to have race conditions. Any two requests that run at the same time and touch the same data can interleave, whether they run on two threads, two processes or two servers.

Classic example: a coupon that may be used once.

```python
coupon = db.get_coupon("DIWALI100")
if not coupon.used:                 # request A and request B both see used = False
    apply_discount(order)
    db.mark_used("DIWALI100")       # both mark it used; the coupon was applied twice
```

This is **check-then-act**: the check and the action are separate steps, and another request can slip between them. Others you will meet:

- **Lost update**: two requests read a counter (stock = 5), both write stock = 4.
- **Double submit**: a user double-clicks "Pay" and two requests create two orders.
- **Double booking**: two users book the last seat at the same moment.

In-process locks (`synchronized`, `threading.Lock`, a mutex) do **not** fix these in a web app that runs on several processes or servers. The fixes live where the shared data lives:

1. **Atomic conditional updates** in the database:

```sql
UPDATE coupons SET used = true, used_by_order = 981
WHERE code = 'DIWALI100' AND used = false;
-- 1 row updated: this request won. 0 rows: someone else used it first.
```

2. **Unique constraints**: a unique index on `(show_id, seat_no)` in the bookings table makes the second insert fail no matter how the requests interleave.
3. **Row locks** (`SELECT ... FOR UPDATE`) or optimistic version checks, covered in the databases article.
4. **Idempotency keys** for double submits: the second "Pay" request with the same key returns the first result.
5. **Distributed locks** (for example in Redis) for coordinating work outside a single database, used carefully with expiry times, since a lock holder can pause and lose its lock without knowing.

> **Tip:** When an interviewer asks "what if two users do this at the same time?", the strongest answer is almost always to push the decision into one atomic operation in the database: a conditional UPDATE, a unique constraint, or a transaction with the right lock.

## Background jobs

Some work does not belong in the request at all: sending emails, generating invoices, transcoding videos, calling slow partner APIs, nightly reports. Doing it inline makes users wait and ties up request workers. Instead, the request enqueues a **job** and returns; separate worker processes pick jobs from the queue.

```seq
title: Moving invoice generation to a background job
actors: Client, API, Queue, Worker, Storage
Client -> API: POST /orders/981/invoice
API -> Queue: enqueue job {order_id: 981, job_id: j-55}
API --> Client: 202 Accepted, status URL /jobs/j-55
Worker -> Queue: take next job
Worker -> Worker: render PDF (CPU heavy)
Worker -> Storage: save invoice-981.pdf
Worker -> Queue: acknowledge j-55
Client -> API: GET /jobs/j-55
API --> Client: done, download link
note: If the worker crashes before acknowledging, the job is delivered again, so the job must be safe to run twice.
```

Tools: Celery or RQ (Python), Sidekiq (Ruby), BullMQ (Node.js), or a broker like RabbitMQ, SQS or Kafka with your own workers.

Rules for reliable jobs:

- **Idempotent**: most queues deliver at least once, so running a job twice must be harmless (check whether the invoice already exists, use upserts).
- **Retries with backoff**, a maximum attempt count, then a dead-letter queue.
- **Small payloads**: pass IDs, not whole objects, and load fresh data in the worker.
- **Enqueue after commit**: if you enqueue inside a transaction that later rolls back, the worker may look for an order that does not exist. Enqueue after commit, or use the outbox pattern.
- **Monitor queue depth and job age**, and alert when jobs pile up.
- **Scheduled jobs** (cron-like) need a guard so only one instance runs each schedule, for example a database lock or a scheduler that supports it.

## Interview questions

**Q:** What is the difference between concurrency and parallelism?

Concurrency is dealing with many tasks in overlapping time periods, for example one thread switching between requests while each waits on I/O. Parallelism is executing tasks at the same instant on multiple cores. An event loop gives concurrency without parallelism; a thread pool on a multi-core machine can give both.

**Q:** Why does blocking the event loop hurt so much in Node.js?

All requests in the process share one thread for JavaScript. A synchronous CPU-heavy task or blocking call stops that thread, so every other request on the process waits, not just the one doing the work. Heavy work should go to worker threads, separate processes or background jobs.

**Q:** How does async/await reduce latency for a handler that calls three services?

Started one after another, the waits add up; started together and awaited as a group, the handler waits only as long as the slowest call. async/await lets you start all three, let the runtime handle other work during the wait, and collect the results. Each call should still have a timeout.

**Q:** Why do threads not speed up CPU-bound Python code?

Standard CPython has a Global Interpreter Lock that allows only one thread to execute Python bytecode at a time. Threads still help with I/O, because the lock is released while waiting. For CPU work, use multiple processes, native extensions that release the GIL, or a job queue with worker processes.

**Q:** A coupon can be used once, but under load some are used twice. How do you fix it?

The code checks and then acts in separate steps, so two requests both pass the check. I would make it one atomic database operation: UPDATE coupons SET used = true WHERE code = ? AND used = false, and treat zero updated rows as already used. A unique constraint on coupon redemptions would also work. An in-process lock would not, since requests run on several servers.

**Q:** What makes a background job system reliable?

Jobs must be idempotent because delivery is at least once, retried with backoff and moved to a dead-letter queue after repeated failures. Jobs should carry IDs rather than full data, be enqueued only after the database transaction commits, and be monitored for queue depth and age so backlogs are caught early.

## Further reading

- [asyncio documentation (Python)](https://docs.python.org/3/library/asyncio.html)
- [The Node.js event loop (Node.js docs)](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick)
- [Virtual threads (Oracle Java documentation)](https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html)
- [concurrent.futures (Python docs)](https://docs.python.org/3/library/concurrent.futures.html)
