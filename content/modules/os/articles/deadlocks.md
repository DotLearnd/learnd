---
title: Deadlocks - conditions, prevention, avoidance with the banker's algorithm, detection and recovery
summary: The four Coffman conditions, resource allocation graphs, how to prevent deadlock by breaking a condition, a full worked banker's algorithm example, and how systems detect and recover.
level: intermediate
minutes: 15
---
A deadlock is the quietest failure: nothing crashes or logs an error; a set of threads simply stops forever. After this article you will be able to state the four necessary conditions, read a resource allocation graph, design code that cannot deadlock, run the banker's algorithm by hand (a favourite numerical in placement tests and GATE), and explain how real systems detect and recover.

## What a deadlock looks like

Two threads transfer money between the same two accounts in opposite directions. Each locks the source account first:

```seq
title: Two transfers deadlock on two locks
actors: Thread 1, Lock A, Lock B, Thread 2
Thread 1 -> Lock A: acquire, granted
Thread 2 -> Lock B: acquire, granted
Thread 1 -> Lock B: acquire, must wait (held by Thread 2)
Thread 2 -> Lock A: acquire, must wait (held by Thread 1)
note: Each thread holds what the other needs and waits forever. Neither will release.
```

**Deadlock:** a set of processes in which each is waiting for an event (usually a resource release) that only another process in the set can cause.

Do not confuse it with its cousins:

- **Starvation:** a process waits indefinitely while others keep making progress (for example, a low-priority process never scheduled).
- **Livelock:** processes keep changing state in response to each other but make no progress, like two people stepping aside in a corridor in the same direction again and again. Threads that release and retry locks in lockstep can livelock.

## The four Coffman conditions

A deadlock can occur only if all four hold at the same time (Coffman et al., 1971):

1. **Mutual exclusion:** at least one resource can be held by only one process at a time.
2. **Hold and wait:** a process holds at least one resource while waiting for another.
3. **No preemption:** a resource cannot be forcibly taken away; it is released only voluntarily.
4. **Circular wait:** there is a cycle P1 → P2 → … → Pn → P1, where each waits for a resource held by the next.

They are **necessary** conditions: break any one and deadlock is impossible. That idea drives every prevention technique.

## Resource allocation graphs

A resource allocation graph (RAG) has process nodes (circles) and resource nodes (boxes, with dots for instances). A **request edge** P → R means P is waiting for R; an **assignment edge** R → P means an instance of R is held by P.

- No cycle means no deadlock.
- If every resource has a **single instance**, a cycle means deadlock.
- If resources have **multiple instances**, a cycle means deadlock is possible but not certain; another process outside the cycle may release an instance and break it.

For single-instance resources, the graph collapses into a **wait-for graph** (P1 → P2 if P1 waits for something P2 holds). Databases detect deadlocks by looking for cycles in exactly this graph.

## Strategy 1: prevention (break a condition by design)

| Condition | How to break it | Cost |
|---|---|---|
| Mutual exclusion | Make resources shareable (read-only data, lock-free structures, spooling a printer) | Not possible for most resources |
| Hold and wait | Request all resources at once before starting, or release everything before requesting more | Poor utilisation; must know needs in advance |
| No preemption | If a request cannot be granted, release what you hold and retry (`tryLock` with back-off), or let the OS preempt resources whose state can be saved, such as CPU and memory | Wasted work; risk of livelock |
| Circular wait | Impose a **global order** on resources and always acquire in increasing order | Discipline across the codebase |

Lock ordering is by far the most practical technique in application code. Fix the transfer by always locking the account with the smaller id first:

```python
import threading

class Account:
    def __init__(self, id, balance):
        self.id, self.balance, self.lock = id, balance, threading.Lock()

def transfer(src, dst, amount):
    first, second = (src, dst) if src.id < dst.id else (dst, src)
    with first.lock, second.lock:        # every thread locks the lower id first
        src.balance -= amount
        dst.balance += amount
```

```cpp
#include <mutex>

struct Account { int id; long balance; std::mutex m; };

void transfer(Account& src, Account& dst, long amount) {
    // std::scoped_lock (C++17) locks both with a deadlock-avoidance algorithm;
    // ordering by id by hand works the same way in any language
    std::scoped_lock both(src.m, dst.m);
    src.balance -= amount;
    dst.balance += amount;
}
```

```java
static void transfer(Account src, Account dst, long amount) {
    Account first = src.id < dst.id ? src : dst;     // lock the lower id first
    Account second = src.id < dst.id ? dst : src;
    synchronized (first) {
        synchronized (second) {
            src.balance -= amount;
            dst.balance += amount;
        }
    }
}
```

```javascript
// Async code can deadlock too: two tasks each hold one async lock and await the other.
// Each account has an async lock whose acquire() resolves to a release function.
async function transfer(src, dst, amount) {
  const [first, second] = src.id < dst.id ? [src, dst] : [dst, src];
  const release1 = await first.lock.acquire();     // always the lower id first
  const release2 = await second.lock.acquire();
  try {
    src.balance -= amount;
    dst.balance += amount;
  } finally { release2(); release1(); }
}
```

## Strategy 2: avoidance (the banker's algorithm)

Avoidance allows all four conditions but checks each request at run time, granting it only if the system stays in a **safe state**. A state is safe if there is at least one order (a **safe sequence**) in which every process can get its maximum remaining need and finish. Unsafe does not mean deadlocked; it means deadlock is possible if processes ask for their maximum.

Dijkstra's **banker's algorithm** needs each process to declare its maximum demand in advance. It keeps, for n processes and m resource types:

- **Available[m]:** free instances of each type.
- **Max[n][m]:** declared maximum demand.
- **Allocation[n][m]:** currently held.
- **Need[n][m] = Max − Allocation:** what each may still request.

### Worked example

Three resource types A, B, C with 9, 5 and 7 instances in total. Four processes:

| Process | Allocation (A B C) | Max (A B C) | Need (A B C) |
|---|---|---|---|
| P0 | 1 1 0 | 4 3 2 | 3 2 2 |
| P1 | 2 0 1 | 3 2 2 | 1 2 1 |
| P2 | 3 1 1 | 7 2 3 | 4 1 2 |
| P3 | 0 1 2 | 2 3 4 | 2 2 2 |

Allocated in total: (6, 3, 4). Available = (9, 5, 7) − (6, 3, 4) = **(3, 2, 3)**.

**Safety algorithm.** Set Work = Available. Repeatedly find an unfinished process whose Need ≤ Work; pretend it finishes and returns its allocation (Work += Allocation).

| Step | Pick | Need ≤ Work? | Work after it finishes |
|---|---|---|---|
| start | | | (3, 2, 3) |
| 1 | P0 | (3,2,2) ≤ (3,2,3) yes | (4, 3, 3) |
| 2 | P1 | (1,2,1) ≤ (4,3,3) yes | (6, 3, 4) |
| 3 | P2 | (4,1,2) ≤ (6,3,4) yes | (9, 4, 5) |
| 4 | P3 | (2,2,2) ≤ (9,4,5) yes | (9, 5, 7) |

All finish, so the state is **safe** with safe sequence ⟨P0, P1, P2, P3⟩. Other safe sequences may exist; you need only one. Work always ends equal to the total resources, a useful check on your arithmetic.

**Request 1: P1 asks for (1, 0, 1).**

1. Request ≤ Need(P1) = (1, 2, 1)? Yes. (Otherwise it is an error: the process exceeded its declared maximum.)
2. Request ≤ Available = (3, 2, 3)? Yes. (Otherwise P1 must wait.)
3. Pretend to grant: Available = (2, 2, 2), Allocation(P1) = (3, 0, 2), Need(P1) = (0, 2, 0).
4. Run the safety algorithm. P0 needs (3, 2, 2) but only (2, 2, 2) is free, so skip it. P1 needs (0, 2, 0): yes, Work becomes (5, 2, 4). Now P0 fits, Work (6, 3, 4). Then P2, Work (9, 4, 5). Then P3, Work (9, 5, 7).

Safe sequence ⟨P1, P0, P2, P3⟩, so the request is **granted**.

**Request 2 (from the original state): P2 asks for (0, 1, 0).**

It passes both checks (≤ Need (4, 1, 2), ≤ Available (3, 2, 3)). Pretend to grant: Available = (3, 1, 3), Need(P2) = (4, 0, 2). Now check each process: P0, P1 and P3 each need 2 of B but only 1 is free; P2 needs 4 of A but only 3 are free. Nobody can finish, so the state would be **unsafe**. The request is **denied** and P2 waits, even though the resources are physically available.

```flow
title: Banker's algorithm for one request
Request arrives -> Within Need: else error, exceeds max claim
Within Need -> Within Available: else process waits
Within Available -> Pretend allocation
Pretend allocation -> Safety check
Safety check -> Grant: safe sequence found
Safety check -> Roll back and wait: unsafe
```

The safety check costs O(m × n²). General-purpose operating systems rarely use it, because processes cannot declare maximum needs in advance and the set of processes keeps changing.

## Strategy 3: detection and recovery

Let deadlocks happen, detect them periodically, and recover.

**Detection.** With single-instance resources, search the wait-for graph for a cycle (O(n²) with DFS over n processes). With multiple instances, run an algorithm like the banker's safety check, but using each process's current *Request* instead of its maximum *Need*: processes that can never be satisfied are deadlocked. How often to run it is a trade-off; databases check when a lock wait exceeds a short timeout.

**Recovery options:**

- **Terminate processes:** abort all deadlocked processes, or abort one at a time until the cycle breaks, choosing a victim by priority, work done, or resources held.
- **Preempt resources:** take a resource from a victim and give it to another, **rolling back** the victim to a safe checkpoint. Avoid always picking the same victim, or it starves.

This is exactly what databases do: they detect a cycle among waiting transactions, abort one victim with a deadlock error, and expect the application to retry.

## Strategy 4: ignore it

The **ostrich algorithm**: if deadlocks are rare and prevention is expensive, ignore them and let a human or watchdog restart things. General-purpose operating systems largely take this approach for user-level locks; the kernel itself avoids deadlock internally with strict lock ordering, and Linux has a runtime checker (lockdep) for kernel developers.

| Strategy | When it acts | Main cost |
|---|---|---|
| Prevention | Design time | Restrictive rules, lower utilisation |
| Avoidance | Every request | Must know maximum needs; overhead |
| Detection and recovery | After the fact | Lost work, rollbacks |
| Ignore | Never | Occasional manual restart |

> **Tip:** In application code, the practical toolkit is: lock ordering, holding locks for as short a time as possible, never calling unknown code (callbacks, network requests) while holding a lock, and using timeouts (`tryLock(timeout)`) so a stuck thread can back off and report.

## Interview questions

**Q:** What are the four necessary conditions for deadlock?

Mutual exclusion, hold and wait, no preemption and circular wait. All four must hold simultaneously, so breaking any one prevents deadlock.

**Q:** Which deadlock condition is easiest to break in practice, and how?

Circular wait, by imposing a global order on locks or resources and always acquiring them in that order. For example, always lock the account with the lower id first in a transfer.

**Q:** What is a safe state?

A state in which there is at least one order of processes such that each can obtain its maximum remaining need from the available resources plus those released by earlier processes, and finish. An unsafe state is not necessarily a deadlock, but deadlock becomes possible.

**Q:** Explain the banker's algorithm.

Processes declare maximum needs. On each request, the system checks the request against the process's remaining need and against available resources, pretends to grant it, and runs the safety algorithm. If a safe sequence exists, the request is granted; otherwise the allocation is rolled back and the process waits.

**Q:** Does a cycle in a resource allocation graph always mean deadlock?

Only if every resource involved has a single instance. With multiple instances, a cycle means deadlock is possible, but a process outside the cycle might release an instance and break it.

**Q:** What is the difference between deadlock, livelock and starvation?

In deadlock, processes are blocked forever waiting on each other. In livelock, they keep running and reacting to each other but make no progress. In starvation, one process waits indefinitely while others progress.

**Q:** How do databases handle deadlocks?

They build a wait-for graph of transactions waiting on locks, detect cycles, and abort one victim transaction with a deadlock error. The application is expected to retry the aborted transaction.

## Further reading

- [OSTEP: Common concurrency problems (including deadlock)](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf)
- [Wikipedia: Banker's algorithm](https://en.wikipedia.org/wiki/Banker%27s_algorithm)
- [Wikipedia: Dining philosophers problem](https://en.wikipedia.org/wiki/Dining_philosophers_problem)
- [cppreference: std::scoped_lock](https://en.cppreference.com/w/cpp/thread/scoped_lock)
