---
title: Concurrency in practice and OS interview favourites
summary: User and kernel mode, system calls, interrupts and traps, IPC mechanisms, choosing threads or processes, blocking versus async I/O with epoll, and step-by-step answers to the OS questions interviewers ask most.
level: advanced
minutes: 15
---
Some OS questions come up in almost every interview: "What happens when you call `read()`?", "Threads or processes?", "How does Node.js handle 10,000 connections on one thread?" After this article you will be able to explain the user/kernel boundary and what a system call costs, compare IPC mechanisms, choose between threads, processes and async I/O for a workload, and give crisp step-by-step answers to the classic "what happens when…" questions.

## User mode and kernel mode

The CPU runs in at least two privilege levels. In **user mode**, code cannot execute privileged instructions (changing page tables, disabling interrupts, talking directly to devices) and cannot touch kernel memory. In **kernel mode**, everything is allowed. On x86 these are rings 3 and 0.

This stops a buggy or malicious program from crashing the machine or reading other processes' memory; a privileged instruction in user mode raises an exception.

User code enters the kernel only through controlled gates:

- **System calls:** deliberate requests (`read`, `write`, `open`, `fork`, `mmap`).
- **Exceptions (traps):** errors or special conditions caused by the current instruction, such as division by zero, an invalid opcode or a page fault.
- **Interrupts:** asynchronous signals from hardware, such as the timer, a network card or a disk, unrelated to the current instruction.

| | Caused by | Synchronous? | Example |
|---|---|---|---|
| System call | The program, on purpose | Yes | `read()` |
| Exception | The current instruction | Yes | Page fault, divide by zero |
| Interrupt | A device or timer | No | Network packet arrived |

## System calls

A system call is how a user program asks the kernel to do something it is not allowed to do itself. Libraries hide the details: Python's `open()`, Java's `FileInputStream` and C's `fopen()` all end up in the `open`/`openat` system call on Linux.

```seq
title: What happens on a read() system call
actors: App, libc, Kernel, Disk
App -> libc: read(fd, buf, 4096)
libc -> Kernel: syscall number in a register, then the syscall instruction
note: The CPU switches to kernel mode and jumps to the kernel's single entry point.
Kernel -> Kernel: look up handler, validate fd and buffer address
Kernel -> Kernel: data in page cache? copy it to buf
Kernel -> Disk: if not, start I/O and block the thread
Disk --> Kernel: interrupt when data arrives
Kernel --> libc: return byte count, switch back to user mode
libc --> App: return value (or -1 and errno)
```

Every system call costs a mode switch, argument checking and cache and TLB disturbance (larger since the Meltdown mitigations of 2018). It is far cheaper than a context switch but far more expensive than a function call. That is why:

- buffered I/O libraries (`BufferedReader`, C's `stdio`, Python's file objects) gather many small reads and writes into fewer system calls
- Linux maps a few very common read-only calls such as `clock_gettime` into user space through the **vDSO**, avoiding the switch entirely
- batching interfaces like `io_uring` submit many operations per system call

On Linux, `strace -c ls` counts the system calls a program makes.

**Monolithic and microkernels.** Linux is a monolithic kernel: file systems, drivers and networking all run in kernel mode, which is fast but means a driver bug can crash the whole system. Microkernels (such as seL4, QNX and MINIX 3) keep only the essentials in the kernel and run drivers and file systems as user processes communicating by messages: more isolation, more IPC overhead. Windows and macOS use hybrid designs.

## Inter-process communication (IPC)

Processes have separate address spaces, so they need kernel help to communicate.

| Mechanism | What it is | Typical use |
|---|---|---|
| Pipe | One-way byte stream between related processes | `ls \| grep txt` in a shell |
| Named pipe (FIFO) | A pipe with a file system name, for unrelated processes | Simple local producer and consumer |
| Message queue | Kernel-managed queue of discrete messages | Passing structured requests |
| Shared memory | The same physical pages mapped into several processes | Highest bandwidth; needs separate synchronisation |
| Unix domain socket | Socket on the local machine, bidirectional | Docker daemon, PostgreSQL local connections |
| TCP/UDP socket | Communication across machines | Microservices |
| Signal | A tiny asynchronous notification (`SIGTERM`, `SIGKILL`, `SIGCHLD`) | Telling a process to stop or reload |

Shared memory is fastest because nothing is copied through the kernel, but processes must synchronise access themselves. Pipes and sockets copy data but give a natural queue with built-in blocking.

`SIGKILL` cannot be caught; `SIGTERM` can, so graceful shutdown code handles `SIGTERM` (Kubernetes sends it before `SIGKILL`).

## Threads or processes?

| Choose | When |
|---|---|
| Processes | You need isolation (a crash or memory leak should not take down others), security boundaries, or to bypass a global interpreter lock |
| Threads | Tasks share a lot of in-memory state, need cheap communication, and run in a language without a GIL |
| Async I/O on few threads | Many concurrent connections that mostly wait on the network |

Language specifics matter:

- **CPython** has a global interpreter lock (GIL): only one thread executes Python bytecode at a time, so threads help with I/O-bound work but not CPU-bound work. Use `multiprocessing` or a process pool for CPU-heavy Python. (Free-threaded builds without the GIL exist since Python 3.13 as an option; as of 2026 the default build still has the GIL.)
- **Java, C++, Go and C#** threads run truly in parallel on multiple cores.
- **Node.js** runs your JavaScript on one thread with an event loop; CPU-heavy work blocks every request, so offload it to `worker_threads` or another service.

Rule of thumb: **CPU-bound** work wants roughly one thread or process per core. **I/O-bound** work wants many concurrent tasks, best served by async I/O or lightweight threads.

## Blocking, non-blocking and async I/O

A thread-per-connection server needs 10,000 threads for 10,000 mostly idle connections (the "C10K problem"). The alternatives:

- **Blocking I/O:** `read()` puts the thread to sleep until data arrives. Simple, but one waiting connection costs one thread.
- **Non-blocking I/O:** the descriptor is set non-blocking, and `read()` returns immediately with `EAGAIN` if no data is ready. On its own this means busy polling.
- **I/O multiplexing:** ask the kernel "tell me which of these descriptors are ready". `select` and `poll` scan the whole list on every call (O(n)); Linux **`epoll`** registers descriptors once and returns only ready ones, scaling to hundreds of thousands of connections. macOS and BSD use `kqueue`.
- **Asynchronous I/O:** submit an operation and get notified when it has completed. Linux's **`io_uring`** uses shared ring buffers between user space and the kernel for submissions and completions, cutting system calls dramatically; Windows has I/O completion ports.

An **event loop** (Node.js, Python's `asyncio`, Nginx, Netty, Redis) sits on `epoll` or `kqueue`: wait for ready events, run the callback or resume the coroutine for each, repeat. One thread can juggle thousands of connections because each spends most of its time waiting.

Here are three simulated one-second network calls run concurrently, finishing in about one second rather than three. Python and JavaScript use an event loop; C++ overlaps blocking calls on threads; Java 21's virtual threads make blocking calls cheap by parking the virtual thread instead of an OS thread.

```python
import asyncio, time

async def fetch(name, seconds):
    await asyncio.sleep(seconds)          # stands in for a network call; the thread is free meanwhile
    return name

async def main():
    start = time.perf_counter()
    results = await asyncio.gather(fetch("users", 1), fetch("orders", 1), fetch("stock", 1))
    print(results, f"{time.perf_counter() - start:.1f}s")   # about 1.0s, not 3.0s

asyncio.run(main())
```

```cpp
#include <chrono>
#include <future>
#include <iostream>
#include <string>
#include <thread>

std::string fetch(std::string name, int seconds) {
    std::this_thread::sleep_for(std::chrono::seconds(seconds));  // a blocking call
    return name;
}

int main() {
    auto start = std::chrono::steady_clock::now();
    // std::launch::async runs each call on its own thread, so the waits overlap
    auto a = std::async(std::launch::async, fetch, "users", 1);
    auto b = std::async(std::launch::async, fetch, "orders", 1);
    auto c = std::async(std::launch::async, fetch, "stock", 1);
    std::cout << a.get() << ' ' << b.get() << ' ' << c.get() << ' ';
    std::chrono::duration<double> took = std::chrono::steady_clock::now() - start;
    std::cout << took.count() << "s\n";                           // about 1s
}
```

```java
import java.util.List;
import java.util.concurrent.Executors;

public class Fetch {
    static String fetch(String name, long seconds) throws InterruptedException {
        Thread.sleep(seconds * 1000);          // a blocking call; cheap on a virtual thread
        return name;
    }

    public static void main(String[] args) throws Exception {
        long start = System.nanoTime();
        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {   // Java 21+
            var futures = List.of(
                pool.submit(() -> fetch("users", 1)),
                pool.submit(() -> fetch("orders", 1)),
                pool.submit(() -> fetch("stock", 1)));
            for (var f : futures) System.out.print(f.get() + " ");
        }
        System.out.printf("%.1fs%n", (System.nanoTime() - start) / 1e9);  // about 1.0s
    }
}
```

```javascript
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchData(name, seconds) {
  await sleep(seconds * 1000);          // stands in for a network call; the event loop stays free
  return name;
}

(async () => {
  const start = Date.now();
  const results = await Promise.all([fetchData('users', 1), fetchData('orders', 1), fetchData('stock', 1)]);
  console.log(results, `${((Date.now() - start) / 1000).toFixed(1)}s`);   // about 1.0s
})();
```

> **Common mistake:** Calling a blocking function (a synchronous HTTP client, `time.sleep`, a heavy loop) inside an async handler. It freezes the event loop, and every other request waits. Use the async version, or push the work to a thread or process pool.

## Classic "what happens when" answers

**What happens on a page fault?** The MMU finds the page not present and raises an exception. The kernel checks that the address belongs to a valid region (if not, it sends `SIGSEGV`), finds a free frame or evicts one using its replacement policy (writing it back if dirty), reads the page from disk or swap while the process sleeps (or simply zero-fills or copies it, for a minor fault), updates the page table, and restarts the instruction. The full walk-through is in the memory management article.

**What happens when you type `ls` in a shell and press Enter?** The terminal delivers the characters to the shell, which parses the line and searches `PATH` for `ls`. The shell calls `fork()`; the child calls `execve("/usr/bin/ls", …)`, so the kernel replaces its image, mapping the program and the dynamic loader, which maps shared libraries such as libc. `ls` calls `openat` and `getdents64` to read the directory and `write` to print to standard output (the terminal), then `exit`. Meanwhile the parent shell was in `wait()`; it collects the exit status and prints the next prompt.

**What happens when a process calls `malloc(100)`?** Usually no system call at all: the allocator hands out memory from a heap it already obtained from the kernel. When it runs out, it asks for more with `brk` or `mmap`. Even then the kernel only reserves virtual addresses; physical frames are assigned on first touch, through page faults. This is why a program can "allocate" more memory than the machine has, until it actually uses it.

## Interview questions

**Q:** Why do we need user mode and kernel mode?

To protect the system: user code cannot execute privileged instructions or access kernel and other processes' memory, so a bug or attack in one program cannot crash or take over the machine. Controlled entry points (system calls, exceptions, interrupts) let the kernel validate every request.

**Q:** What is the difference between a system call and a function call?

A function call stays in user mode and costs a few nanoseconds. A system call switches to kernel mode through a special instruction, the kernel validates arguments and does privileged work, then switches back, costing far more. Libraries batch work to reduce system calls.

**Q:** What is the difference between an interrupt and a trap?

An interrupt is asynchronous and comes from hardware such as a timer or network card, unrelated to the current instruction. A trap (exception) is synchronous, caused by the current instruction, either deliberately (a system call) or by an error (page fault, divide by zero).

**Q:** Which IPC mechanism is fastest, and what is the catch?

Shared memory, because processes read and write the same physical pages without copying data through the kernel. The catch is that they must synchronise access themselves with semaphores or similar, or they get race conditions.

**Q:** How does a single-threaded Node.js server handle thousands of connections?

It uses non-blocking sockets and an event loop built on `epoll` (Linux) or `kqueue` (macOS). The loop waits until some connections are ready, runs their callbacks, and goes back to waiting, so one thread serves many connections that are mostly idle. CPU-heavy work must be moved off the loop.

**Q:** For CPU-heavy work in Python, would you use threads or processes?

Processes, for example `multiprocessing` or `ProcessPoolExecutor`, because CPython's default build has a global interpreter lock that lets only one thread run Python bytecode at a time. Threads remain useful for I/O-bound Python work.

## Further reading

- [OSTEP: Limited direct execution (user mode, kernel mode, traps)](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-mechanisms.pdf)
- [Linux man page: syscalls(2)](https://man7.org/linux/man-pages/man2/syscalls.2.html)
- [Linux man page: epoll(7)](https://man7.org/linux/man-pages/man7/epoll.7.html)
- [Linux man page: pipe(7)](https://man7.org/linux/man-pages/man7/pipe.7.html)
- [Python docs: asyncio](https://docs.python.org/3/library/asyncio.html)
