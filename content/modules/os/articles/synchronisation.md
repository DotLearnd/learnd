---
title: Synchronisation - race conditions, mutexes, semaphores and monitors
summary: Why concurrent code breaks, how mutexes, semaphores, monitors and condition variables fix it, and how to solve producer-consumer, readers-writers and dining philosophers, with code in four languages.
level: intermediate
minutes: 16
---
Two threads add 1 to the same counter 100,000 times each, and the total comes out as 137,512. Nothing crashed; the answer is just wrong, and differently wrong each run. This article explains why, and gives you the tools that fix it. After reading it you will be able to identify a critical section, choose between a mutex, a semaphore and a condition variable, write a correct producer-consumer queue, and explain the classic readers-writers and dining philosophers problems in an interview.

## Race conditions

`counter += 1` looks like one step but compiles to three: load the value into a register, add 1, store it back. If two threads interleave those steps, an update is lost:

```seq
title: Lost update on a shared counter
actors: Thread 1, Memory, Thread 2
Thread 1 -> Memory: load counter
Memory --> Thread 1: 5
Thread 2 -> Memory: load counter
Memory --> Thread 2: 5
Thread 1 -> Memory: store 6
Thread 2 -> Memory: store 6
note: Two increments ran, but counter went from 5 to 6. One update was lost.
```

A **race condition** is any bug where the result depends on the timing of threads. The code that touches shared data and must not be interleaved is the **critical section**. A correct solution to the critical-section problem must provide:

1. **Mutual exclusion:** at most one thread is inside the critical section at a time.
2. **Progress:** if nobody is inside, a thread that wants to enter is not kept waiting forever by threads that do not want to.
3. **Bounded waiting:** a waiting thread gets in after a bounded number of other entries, so nobody starves.

Software-only solutions exist for two threads (Peterson's algorithm), but on modern CPUs that reorder memory operations they need memory barriers to work. In practice we rely on hardware atomic instructions such as **test-and-set** and **compare-and-swap (CAS)**, which read and update a memory word in one indivisible step, and build locks on top of them.

## Mutex (lock)

A **mutex** has two operations: `lock` (acquire; wait if someone else holds it) and `unlock` (release). Only the thread that locked it should unlock it. Wrap the critical section and the race disappears:

```python
import threading

counter = 0
lock = threading.Lock()

def work():
    global counter
    for _ in range(100_000):
        with lock:              # remove the lock and the total can come out short
            counter += 1        # read, add, write: three steps, not one

threads = [threading.Thread(target=work) for _ in range(4)]
for t in threads: t.start()
for t in threads: t.join()
print(counter)                  # 400000
```

```cpp
#include <iostream>
#include <mutex>
#include <thread>
#include <vector>

long counter = 0;
std::mutex m;

void work() {
    for (int i = 0; i < 100000; ++i) {
        std::lock_guard<std::mutex> guard(m);   // unlocked automatically at end of scope
        ++counter;
    }
}

int main() {
    std::vector<std::thread> ts;
    for (int i = 0; i < 4; ++i) ts.emplace_back(work);
    for (auto& t : ts) t.join();
    std::cout << counter << "\n";                // 400000
}
```

```java
public class Counter {
    static long counter = 0;
    static final Object lock = new Object();

    public static void main(String[] args) throws InterruptedException {
        Runnable work = () -> {
            for (int i = 0; i < 100_000; i++) {
                synchronized (lock) { counter++; }   // or use AtomicLong.incrementAndGet()
            }
        };
        Thread[] ts = new Thread[4];
        for (int i = 0; i < 4; i++) { ts[i] = new Thread(work); ts[i].start(); }
        for (Thread t : ts) t.join();
        System.out.println(counter);              // 400000
    }
}
```

```javascript
// One JS thread, but async code can still interleave at every await
let balance = 100;
let tail = Promise.resolve();
function withLock(fn) {                 // a tiny async mutex: run callers one after another
  const run = tail.then(fn);
  tail = run.catch(() => {});
  return run;
}
const pause = () => new Promise((r) => setTimeout(r, 10));

async function withdraw(amount) {
  const current = balance;              // read
  await pause();                        // another withdraw can run here
  balance = current - amount;           // write a stale value
}

(async () => {
  await Promise.all([withdraw(30), withdraw(50)]);
  console.log(balance);                 // 50 or 70: one withdrawal was lost
  balance = 100;
  await Promise.all([withLock(() => withdraw(30)), withLock(() => withdraw(50))]);
  console.log(balance);                 // 20
})();
```

> **Common mistake:** "Python has the GIL, so I do not need locks." The GIL makes single bytecode steps atomic, but `counter += 1` is several bytecodes, and a thread switch can happen between them. Use a lock.

A thread waiting for a mutex can either **spin** (loop checking the lock, burning CPU) or **block** (sleep in the kernel until woken). Spinlocks suit very short critical sections on multicore machines, such as inside the kernel; blocking mutexes suit everything else. Real implementations, such as Linux futexes, spin briefly and then sleep.

## Semaphores

A **semaphore**, introduced by Dijkstra, is an integer counter with two atomic operations:

- `wait()` (also P, down, acquire): if the value is 0, block until it becomes positive; then decrement it.
- `signal()` (also V, up, release): increment; if threads are blocked, wake one.

A **counting semaphore** initialised to N lets N threads in at once, perfect for "at most 10 database connections". A **binary semaphore** (0 or 1) behaves like a lock, with one key difference: any thread may signal it, so it has no owner. That makes semaphores good for **signalling between threads** ("data is ready") and mutexes better for **protecting data** (ownership enables priority inheritance and error checking).

The classic producer-consumer solution with three semaphores:

```text
empty = Semaphore(N)    // free slots
full  = Semaphore(0)    // filled slots
mutex = Semaphore(1)    // protects the buffer

producer:                     consumer:
  wait(empty)                   wait(full)
  wait(mutex)                   wait(mutex)
  add item to buffer            remove item from buffer
  signal(mutex)                 signal(mutex)
  signal(full)                  signal(empty)
```

The order matters. If the producer did `wait(mutex)` before `wait(empty)` on a full buffer, it would sleep holding the mutex, the consumer could never get in to make space, and both would wait forever: a deadlock.

## Monitors and condition variables

Semaphores are easy to misuse because the rules are spread across the code. A **monitor** bundles shared data with the procedures that access it and guarantees that only one thread is active inside at a time. Java's `synchronized` methods and C#'s `lock` are monitors built into the language.

Inside a monitor, threads often need to wait for a condition ("buffer not empty"). A **condition variable** supports:

- `wait()`: atomically release the lock and sleep; reacquire the lock before returning.
- `signal()` / `notify()`: wake one waiter. `broadcast()` / `notifyAll()`: wake all.

Two rules make condition-variable code correct. First, always wait in a **while loop** that re-checks the condition, because another thread may have changed things before you reacquired the lock, and because of spurious wakeups. Second, only change the condition while holding the lock.

Here is a bounded buffer (producer-consumer) written as a monitor:

```python
import threading
from collections import deque

class BoundedBuffer:
    def __init__(self, capacity):
        self.items, self.capacity = deque(), capacity
        self.cond = threading.Condition()            # a lock plus a wait queue

    def put(self, item):
        with self.cond:
            while len(self.items) == self.capacity:  # while, not if: re-check after waking
                self.cond.wait()                     # releases the lock while sleeping
            self.items.append(item)
            self.cond.notify_all()

    def get(self):
        with self.cond:
            while not self.items:
                self.cond.wait()
            item = self.items.popleft()
            self.cond.notify_all()
            return item
```

```cpp
#include <condition_variable>
#include <deque>
#include <mutex>

class BoundedBuffer {
    std::deque<int> items;
    size_t capacity;
    std::mutex m;
    std::condition_variable notFull, notEmpty;
public:
    explicit BoundedBuffer(size_t cap) : capacity(cap) {}
    void put(int x) {
        std::unique_lock<std::mutex> lk(m);
        notFull.wait(lk, [&] { return items.size() < capacity; });  // loops on spurious wakeups
        items.push_back(x);
        notEmpty.notify_one();
    }
    int get() {
        std::unique_lock<std::mutex> lk(m);
        notEmpty.wait(lk, [&] { return !items.empty(); });
        int x = items.front(); items.pop_front();
        notFull.notify_one();
        return x;
    }
};
```

```java
import java.util.ArrayDeque;

public class BoundedBuffer {
    private final ArrayDeque<Integer> items = new ArrayDeque<>();
    private final int capacity;
    BoundedBuffer(int capacity) { this.capacity = capacity; }

    public synchronized void put(int x) throws InterruptedException {
        while (items.size() == capacity) wait();   // releases the monitor while waiting
        items.addLast(x);
        notifyAll();
    }

    public synchronized int get() throws InterruptedException {
        while (items.isEmpty()) wait();
        int x = items.removeFirst();
        notifyAll();
        return x;
    }
}
```

```javascript
// Single-threaded, so no lock is needed; promises play the role of condition variables
class BoundedBuffer {
  constructor(capacity) {
    this.items = []; this.capacity = capacity;
    this.waitingGetters = []; this.waitingPutters = [];
  }
  async put(x) {
    while (this.items.length === this.capacity) {
      await new Promise((resolve) => this.waitingPutters.push(resolve));
    }
    this.items.push(x);
    this.waitingGetters.shift()?.();          // wake one waiting consumer
  }
  async get() {
    while (this.items.length === 0) {
      await new Promise((resolve) => this.waitingGetters.push(resolve));
    }
    const x = this.items.shift();
    this.waitingPutters.shift()?.();          // wake one waiting producer
    return x;
  }
}
```

In production use the library version: Python's `queue.Queue`, Java's `ArrayBlockingQueue`, Go channels.

## Readers-writers

Many threads read a shared structure (a config or a cache); occasionally one writes. Readers can safely run together, but a writer needs exclusive access. A **read-write lock** allows either many readers or one writer.

The "first readers-writers" solution keeps a `read_count`. The first reader to arrive locks out writers; the last reader to leave lets them in. Its flaw: a steady stream of readers can **starve writers**. Writer-preferring variants block new readers once a writer is waiting, which can starve readers instead; fair variants queue everyone in arrival order. Libraries provide this as Java's `ReentrantReadWriteLock` and C++17's `std::shared_mutex`.

## Dining philosophers

Five philosophers sit around a table with one fork between each pair. To eat, a philosopher needs both neighbouring forks. If every philosopher picks up the left fork at the same moment, each waits forever for the right one: a **deadlock**, the cycle of waiting covered in the next article.

Standard fixes, each breaking one condition for deadlock:

- **Resource ordering:** number the forks and always pick up the lower-numbered fork first. The last philosopher then reaches for the right fork first, and the cycle cannot form.
- **Limit the diners:** allow at most four philosophers to try at once (a counting semaphore initialised to 4), so at least one can always get both forks.
- **Pick up both or neither:** use a monitor (a "waiter") that hands out both forks atomically.

Watch for **starvation** too: a philosopher whose neighbours keep eating alternately may never get both forks unless the solution is fair.

| Tool | Best for | Owner? |
|---|---|---|
| Mutex | Protecting shared data | Yes |
| Spinlock | Very short sections, kernel code | Yes |
| Counting semaphore | Limiting concurrent access to N resources | No |
| Binary semaphore | Signalling an event between threads | No |
| Condition variable | Waiting until a condition on shared data is true | Used with a mutex |
| Read-write lock | Read-heavy shared data | Yes |
| Atomic variable | Single counters and flags | No lock at all |

## Interview questions

**Q:** What is a race condition?

A bug where the outcome depends on the relative timing of threads accessing shared data, with at least one writing. The classic example is two threads incrementing a counter: the read-add-write steps interleave and an update is lost.

**Q:** What is the difference between a mutex and a binary semaphore?

A mutex has an owner: only the thread that locked it may unlock it, which enables checks and priority inheritance. A binary semaphore has no owner, so one thread can wait and another signal, which suits signalling events. Use a mutex for mutual exclusion and a semaphore for signalling or counting resources.

**Q:** Why must you wait on a condition variable inside a while loop?

Between being woken and reacquiring the lock, another thread may change the condition, and implementations allow spurious wakeups. Re-checking in a loop guarantees the condition actually holds before proceeding.

**Q:** What are the requirements of a critical-section solution?

Mutual exclusion, progress (if nobody is in the critical section, a thread that wants in is not blocked indefinitely by others' decisions) and bounded waiting (a thread enters after a bounded number of other entries).

**Q:** Solve producer-consumer with semaphores.

Use `empty = N`, `full = 0` and `mutex = 1`. The producer does `wait(empty)`, `wait(mutex)`, adds, `signal(mutex)`, `signal(full)`; the consumer mirrors it with `full` and `empty`. Waiting on the counting semaphore before taking the mutex avoids deadlock.

**Q:** How do you prevent deadlock in the dining philosophers problem?

Impose a global order on forks and always pick the lower-numbered one first, allow at most four philosophers to compete at once, or have philosophers pick up both forks atomically through a monitor. Each breaks circular wait.

**Q:** When would you use a spinlock instead of a mutex?

When the critical section is very short and threads run on different cores, so spinning for a few hundred nanoseconds is cheaper than sleeping and waking. On a single core, or for long sections, spinning wastes CPU and a blocking mutex is better.

## Further reading

- [OSTEP: Locks](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks.pdf)
- [OSTEP: Condition variables](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-cv.pdf)
- [OSTEP: Semaphores](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-sema.pdf)
- [Python docs: threading](https://docs.python.org/3/library/threading.html)
- [cppreference: std::condition_variable](https://en.cppreference.com/w/cpp/thread/condition_variable)
