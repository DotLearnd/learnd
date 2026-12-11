---
title: Processes, threads and the process lifecycle
summary: What a process and a thread are, the states a process moves through, what the PCB holds, what a context switch costs, and how fork, exec and wait create and reap processes.
level: beginner
minutes: 13
---
Every program you run becomes one or more processes, usually with several threads, and OS interviews almost always start here. After this article you will be able to explain the difference between a program, a process and a thread, walk through the process state diagram, say what the kernel saves during a context switch and why it costs time, and describe exactly what `fork`, `exec` and `wait` do, including zombies and orphans.

## Program versus process

A **program** is a file on disk: `/usr/bin/python3` or your compiled `a.out`. It is passive. A **process** is a program in execution: the code plus everything needed to run it right now. Run the same program twice and you get two processes with separate memory.

A process's memory (its **address space**) is laid out in regions:

| Region | Holds |
|---|---|
| Text (code) | Machine instructions, usually read-only and shared between processes running the same program |
| Data and BSS | Global and static variables (initialised and zero-initialised) |
| Heap | Memory from `malloc`, `new`, Python objects; grows upward |
| Stack | Function call frames, local variables, return addresses; grows downward |

A process also owns open files and sockets, a current directory, user IDs, signal handlers and at least one thread.

## The process control block (PCB)

The kernel keeps one data structure per process describing it, called the **process control block** (in Linux, `struct task_struct`). It typically holds:

- **Process ID (PID)** and parent PID
- **State** (ready, running, waiting…)
- **Saved CPU context:** program counter, stack pointer, general registers, flags
- **Scheduling information:** priority, time used, queue pointers
- **Memory management information:** pointer to page tables, memory limits
- **Open file table**, current directory, credentials
- **Accounting:** CPU time used, start time

When a process is not running, its PCB is the only thing that remembers where it was. That makes the PCB the centre of the context switch.

## Process states

A process moves through a small set of states:

- **New:** being created.
- **Ready:** loaded and able to run, waiting only for a CPU.
- **Running:** executing instructions on a CPU. With N cores, at most N processes (strictly, threads) are running at once.
- **Waiting (blocked):** cannot continue until something happens, such as disk I/O completing, a network packet arriving, or a lock becoming free.
- **Terminated:** finished; the kernel is cleaning up.

```flow
title: Process state transitions
New -> Ready: admitted
Ready -> Running: dispatched by scheduler
Running -> Ready: time slice over or preempted
Running -> Waiting: requests I/O or waits for an event
Waiting -> Ready: I/O done or event happened
Running -> Terminated: exit()
```

Two points interviewers check: a waiting process goes back to **ready**, not straight to running, because it still has to be picked by the scheduler; and only a running process can move to waiting, because only a running process can ask for I/O.

Some textbooks add **suspended** states for processes swapped out to disk.

## Context switch

A CPU core can run only one thread at a time. To share it, the kernel periodically stops one and starts another. Switching from process A to process B goes like this:

```seq
title: Context switch from process A to process B
actors: Process A, CPU, Kernel, Process B
note: A is running in user mode when the hardware timer fires.
CPU -> Kernel: timer interrupt, switch to kernel mode
Kernel -> Kernel: save A's registers, PC and stack pointer into A's PCB
Kernel -> Kernel: mark A ready, scheduler picks B
Kernel -> Kernel: load B's saved registers from B's PCB
Kernel -> CPU: switch page tables to B's address space
CPU -> Process B: return to user mode at B's saved PC
note: A will resume later exactly where it stopped, because everything it needs is in its PCB.
```

A context switch can also happen voluntarily, when A makes a blocking system call such as `read()` on a socket with no data.

### Why context switches cost time

Saving and restoring registers takes well under a microsecond on a modern CPU. The bigger costs are indirect:

- **Cache pollution:** B's data is not in the CPU caches, so B runs slowly for a while.
- **TLB flush:** switching address spaces invalidates cached address translations (CPUs with tagged TLBs, using PCIDs or ASIDs, reduce this).
- **Scheduler work** to pick the next task.

Switching between two threads of the **same process** is cheaper because the address space, and therefore the page tables and TLB entries, stay the same. This is pure overhead: the CPU does no useful work for either program during the switch, so a system with far more runnable threads than cores spends a noticeable share of its time just switching.

## Threads

A **thread** is a single sequence of execution within a process. All threads of a process share:

- code, globals and the heap
- open files and sockets
- the process ID and credentials

Each thread has its own:

- **stack** (local variables and call frames)
- **registers**, including program counter and stack pointer
- **thread ID** and scheduling state
- thread-local storage

Because threads share the heap, they communicate simply by reading and writing the same objects, which is fast and also dangerous: two threads updating the same variable without coordination produce race conditions (the topic of the synchronisation article).

| | Process | Thread |
|---|---|---|
| Memory | Own address space | Shares the process's address space |
| Creation cost | Higher (new page tables, file table copy) | Lower |
| Switch cost | Higher (address space change) | Lower |
| Communication | IPC: pipes, sockets, shared memory | Shared variables (needs locks) |
| Crash isolation | A crash kills only that process | A crash in one thread kills the whole process |

So browsers isolate sites in separate processes, while a Java web server serves requests from a thread pool.

### User threads and kernel threads

**Kernel threads** are known to and scheduled by the OS. **User-level threads** (green threads) are managed by a library or runtime inside a process. The mapping models are:

- **One-to-one:** each user thread is a kernel thread. Linux pthreads, Java platform threads, Windows threads. True parallelism on multiple cores; creating thousands is expensive.
- **Many-to-one:** many user threads on one kernel thread. Cheap switches, but one blocking system call blocks them all and there is no parallelism.
- **Many-to-many (M:N):** many user threads multiplexed over a pool of kernel threads. Go's goroutines and Java's virtual threads (since Java 21) work this way, letting a program run hundreds of thousands of lightweight tasks.

In Linux, threads and processes are both "tasks" created by the `clone()` system call; a thread is just a task that shares its parent's address space, files and signal handlers.

## Creating processes: fork, exec, wait

On Unix-like systems a new process is created in two steps.

1. **`fork()`** creates a child that is a near-copy of the parent: same code, a copy of memory, copies of open file descriptors. It returns **twice**: `0` in the child, and the child's PID in the parent (or `-1` on failure).
2. **`exec()`** (a family: `execvp`, `execl`, …) replaces the current process's program with a new one. The PID stays the same; code, data, heap and stack are replaced. On success it never returns.
3. **`wait()`/`waitpid()`** lets the parent block until a child exits and collect its exit status.

Copying all memory on every fork would be slow, so modern kernels use **copy-on-write (COW)**: parent and child share the same physical pages, marked read-only, and a page is copied only when one of them writes to it. A fork followed immediately by exec copies almost nothing.

This is how your shell runs `ls -l`. Here is the same idea in four languages. Python and C++ call the POSIX functions directly; Java and Node.js do not expose `fork()` and instead start a new program in one step.

```python
import os

pid = os.fork()                      # POSIX only (Linux, macOS)
if pid == 0:                         # child
    os.execvp("echo", ["echo", "hello from the child"])
else:                                # parent
    _, status = os.waitpid(pid, 0)
    print("child", pid, "exited with", os.waitstatus_to_exitcode(status))
```

```cpp
#include <sys/wait.h>
#include <unistd.h>
#include <cstdio>

int main() {
    pid_t pid = fork();
    if (pid < 0) { perror("fork"); return 1; }
    if (pid == 0) {                                   // child
        execlp("echo", "echo", "hello from the child", (char*)nullptr);
        perror("exec");                               // reached only if exec failed
        _exit(127);
    }
    int status;
    waitpid(pid, &status, 0);                         // parent waits and reaps the child
    printf("child %d exited with %d\n", pid, WEXITSTATUS(status));
}
```

```java
public class Spawn {
    public static void main(String[] args) throws Exception {
        // Java has no fork(); ProcessBuilder starts a child running a new program
        Process p = new ProcessBuilder("echo", "hello from the child").inheritIO().start();
        int code = p.waitFor();
        System.out.println("child " + p.pid() + " exited with " + code);
    }
}
```

```javascript
const { spawn } = require('node:child_process');

// Node cannot fork() its own process image; spawn starts a new program
const child = spawn('echo', ['hello from the child'], { stdio: 'inherit' });
child.on('exit', (code) => console.log(`child ${child.pid} exited with ${code}`));
```

> **Common mistake:** Node's `child_process.fork()` is not the Unix `fork()`. It starts a brand-new Node.js process running a given module, with a message channel to the parent.

A classic puzzle: how many times does `printf("hi\n")` run after three consecutive `fork()` calls? Each fork doubles the number of processes, so 2³ = 8 processes print it. In general n forks give 2ⁿ processes.

## Zombies and orphans

When a child exits, the kernel frees its memory but keeps a small entry (PID and exit status) so the parent can read it with `wait()`. Until the parent does so, the child is a **zombie**, shown as `Z` or `<defunct>` in `ps`. A few zombies are harmless; a buggy server that never calls `wait()` can accumulate thousands and run out of PIDs. Fixes: call `waitpid()` (often in a `SIGCHLD` handler), or ignore `SIGCHLD` so the kernel reaps children automatically.

If a parent exits before its child, the child becomes an **orphan**. It is re-parented to `init` (PID 1, usually systemd today) or a designated subreaper, which waits on it so it never stays a zombie. Daemons are deliberately orphaned this way.

```bash
ps -eo pid,ppid,stat,cmd | awk '$3 ~ /Z/'    # list zombie processes
```

## Interview questions

**Q:** What is the difference between a process and a thread?

A process is a running program with its own address space and resources; a thread is an execution path inside a process. Threads of one process share code, heap and open files but each has its own stack and registers. Threads are cheaper to create and switch, and communicate through shared memory, but a crash or memory bug in one thread affects the whole process.

**Q:** What does the PCB contain?

The process ID and parent ID, state, saved CPU registers and program counter, scheduling information such as priority, memory management information such as the page table pointer, the open file table, and accounting data. The kernel uses it to suspend and resume the process.

**Q:** What happens during a context switch, and why is it expensive?

The kernel saves the current thread's registers into its PCB or thread structure, picks the next thread, restores its registers and, if it belongs to another process, switches page tables. The direct cost is small; the indirect costs of cold caches and TLB misses make frequent switching expensive.

**Q:** What does fork return?

It returns 0 in the child, the child's PID in the parent, and -1 in the parent if the fork failed. Both processes continue from the instruction after the fork, which is why code checks the return value to decide which role it is playing.

**Q:** What is the difference between fork and exec?

`fork` creates a new process that is a copy of the caller. `exec` replaces the program running inside the current process with a new program, keeping the same PID. Shells combine them: fork a child, then exec the command in the child, while the parent waits.

**Q:** What is a zombie process, and how do you prevent zombies?

A process that has exited but whose parent has not yet collected its exit status with `wait`. It holds only a process table entry. Prevent buildup by having the parent call `waitpid` (for example in a `SIGCHLD` handler) or by ignoring `SIGCHLD`.

**Q:** What is copy-on-write in fork?

Instead of copying the parent's memory, the kernel lets parent and child share the physical pages marked read-only. A page is duplicated only when one process writes to it. This makes `fork` fast, especially when followed by `exec`.

**Q:** Can a process go directly from waiting to running?

No. When the awaited event happens, the process moves to ready and must be chosen by the scheduler before it runs again.

## Further reading

- [OSTEP: The abstraction of a process](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-intro.pdf)
- [OSTEP: Process API (fork, exec, wait)](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-api.pdf)
- [OSTEP: Limited direct execution and context switches](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-mechanisms.pdf)
- [Linux man page: fork(2)](https://man7.org/linux/man-pages/man2/fork.2.html)
