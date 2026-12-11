---
title: CPU scheduling - FCFS, SJF, SRTF, round robin, priority and MLFQ
summary: How the OS picks the next process to run, the metrics used to compare schedulers, and worked Gantt charts for FCFS, SJF, SRTF, round robin and a multilevel feedback queue.
level: intermediate
minutes: 15
---
When several processes are ready and one CPU core is free, the scheduler decides who runs next and for how long. Scheduling numericals (draw the Gantt chart, compute average waiting time) are a staple of GATE, placement tests and OS interviews. After this article you will be able to solve them correctly and explain the trade-off each algorithm makes.

## The vocabulary

For each process:

- **Arrival time (AT):** when it becomes ready.
- **Burst time (BT):** how much CPU time it needs.
- **Completion time (CT):** when it finishes.
- **Turnaround time (TAT) = CT − AT:** total time in the system.
- **Waiting time (WT) = TAT − BT:** time spent ready but not running.
- **Response time = first run − AT:** how long until it first gets the CPU. This is what interactive users feel.

System-wide metrics include **throughput**, **CPU utilisation** and **fairness**.

A scheduler is **non-preemptive** if a running process keeps the CPU until it finishes or blocks, and **preemptive** if the OS can take the CPU away (on a timer interrupt or when a more important process arrives).

## The running example

| Process | Arrival | Burst |
|---|---|---|
| A | 0 | 6 |
| B | 1 | 3 |
| C | 2 | 8 |
| D | 4 | 2 |
| E | 6 | 4 |

Total work is 23 units, so every schedule ends at 23. Ties go to the earlier arrival.

## First come, first served (FCFS)

Run processes in arrival order, each to completion. Non-preemptive and simple, like a queue at a ticket counter.

```text
| A 0-6 | B 6-9 | C 9-17 | D 17-19 | E 19-23 |
```

| Process | CT | TAT | WT |
|---|---|---|---|
| A | 6 | 6 | 0 |
| B | 9 | 8 | 5 |
| C | 17 | 15 | 7 |
| D | 19 | 15 | 13 |
| E | 23 | 17 | 13 |

Average waiting time = (0 + 5 + 7 + 13 + 13) / 5 = **7.6**. Average TAT = **12.2**.

FCFS suffers from the **convoy effect**: short jobs (D needs just 2 units) wait behind long ones, and I/O devices sit idle while I/O-bound jobs queue behind a CPU hog.

## Shortest job first (SJF)

Whenever the CPU becomes free, pick the ready process with the **smallest burst**. Non-preemptive.

At time 0 only A is ready, so A runs 0-6. At 6, B (3), C (8), D (2) and E (4) are ready; D is shortest, then B, then E, then C.

```text
| A 0-6 | D 6-8 | B 8-11 | E 11-15 | C 15-23 |
```

| Process | CT | TAT | WT |
|---|---|---|---|
| A | 6 | 6 | 0 |
| B | 11 | 10 | 7 |
| C | 23 | 21 | 13 |
| D | 8 | 4 | 2 |
| E | 15 | 9 | 5 |

Average waiting time = 27 / 5 = **5.4**. Average TAT = **10.0**.

SJF gives the minimum average waiting time among non-preemptive schedules when all jobs are available together; running short jobs first means fewer jobs are kept waiting. Its two problems: the OS does not know burst times in advance (real schedulers predict the next burst from past ones, often with an exponential average: `next = α × last_actual + (1 − α) × last_prediction`), and long jobs can **starve** if short ones keep arriving.

## Shortest remaining time first (SRTF)

The preemptive version of SJF: when a new process arrives, if its burst is shorter than the **remaining** time of the running process, it takes over.

Walk through it:

- 0: A starts (remaining 6).
- 1: B arrives needing 3, less than A's remaining 5. B preempts A.
- 2: C arrives needing 8. B continues.
- 4: B finishes. Ready: A (5), C (8), D (2, just arrived). D runs.
- 6: D finishes; E arrives (4). Ready: A (5), C (8), E (4). E runs.
- 10: E finishes. A (5) runs, then C (8).

```text
| A 0-1 | B 1-4 | D 4-6 | E 6-10 | A 10-15 | C 15-23 |
```

| Process | CT | TAT | WT |
|---|---|---|---|
| A | 15 | 15 | 9 |
| B | 4 | 3 | 0 |
| C | 23 | 21 | 13 |
| D | 6 | 2 | 0 |
| E | 10 | 4 | 0 |

Average waiting time = 22 / 5 = **4.4**, the lowest. SRTF is optimal for average waiting time in general, but it switches more often and starves long jobs even more aggressively.

## Round robin (RR)

Give each ready process a fixed **time quantum** (time slice). If it is not finished when the quantum expires, it goes to the back of the ready queue. Preemptive, fair, and the basis of time-sharing systems.

With quantum 3 (write the ready queue after every slice; a process arriving as another is preempted joins the queue first):

- 0-3: A runs (3 left). Queue: B, C, A.
- 3-6: B runs and finishes. D arrived at 4, E at 6. Queue: C, A, D, E.
- 6-9: C runs (5 left). Queue: A, D, E, C.
- 9-12: A finishes. 12-14: D finishes. 14-17: E runs (1 left). 17-20: C (2 left). 20-21: E finishes. 21-23: C finishes.

```text
| A 0-3 | B 3-6 | C 6-9 | A 9-12 | D 12-14 | E 14-17 | C 17-20 | E 20-21 | C 21-23 |
```

| Process | CT | TAT | WT | Response |
|---|---|---|---|---|
| A | 12 | 12 | 6 | 0 |
| B | 6 | 5 | 2 | 2 |
| C | 23 | 21 | 13 | 4 |
| D | 14 | 10 | 8 | 8 |
| E | 21 | 15 | 11 | 8 |

Average waiting time = 40 / 5 = **8.0**, worse than FCFS here, but average **response** time is 4.4 against 7.6 for FCFS. RR trades turnaround for responsiveness.

Choosing the quantum matters:

- **Too large:** RR degenerates into FCFS.
- **Too small:** the CPU spends a large fraction of time on context switches.
- A common rule of thumb: most CPU bursts (about 80%) should finish within one quantum. Typical values are a few milliseconds, compared with context switch costs of microseconds.

## Priority scheduling

Each process has a priority and the highest-priority ready process runs. It can be preemptive or non-preemptive. SJF is a special case where priority is the inverse of burst length. (Watch the convention: in many textbooks and in Linux nice values, a **lower number means higher priority**.)

The danger is **starvation**: a low-priority process may never run. The fix is **aging**: gradually raise the priority of processes that have waited a long time.

A related bug is **priority inversion**: a high-priority task waits for a lock held by a low-priority task, which cannot run because medium-priority tasks keep preempting it (the famous case was NASA's Mars Pathfinder in 1997). The fix is **priority inheritance**: the lock holder temporarily runs at the waiter's high priority.

## Multilevel queue and multilevel feedback queue (MLFQ)

A **multilevel queue** keeps separate ready queues (system, interactive, batch), each with its own algorithm; a process stays in its queue for life. The **multilevel feedback queue** lets processes move between queues based on behaviour, favouring short and interactive jobs without knowing burst times. A common rule set (as taught in OSTEP):

1. Higher-priority queues run first; within a queue, round robin.
2. A new job enters the top queue.
3. If a job uses up its time allotment at a level (whether in one go or across several bursts), it moves down one level. A job that gives up the CPU early, for example to wait for I/O, stays where it is.
4. Periodically, **boost** every job back to the top queue, so CPU-heavy jobs do not starve and jobs that became interactive are treated as such.

Lower queues usually get longer quanta, since jobs there are long-running anyway.

```flow
title: How a job moves through a three-level MLFQ
New job -> Q0 quantum 2: always starts at the top
Q0 quantum 2 -> Q1 quantum 4: used its full quantum
Q1 quantum 4 -> Q2 FCFS: used its full allotment
Q0 quantum 2 -> Done: finished early
Q2 FCFS -> Q0 quantum 2: periodic priority boost
```

### A worked MLFQ example

Queues: Q0 (quantum 2), Q1 (quantum 4), Q2 (FCFS). A job in a higher queue preempts one in a lower queue. Three jobs: X arrives at 0 needing 9 units, Y arrives at 1 needing 3, Z arrives at 6 needing 1.

- 0-2: X runs in Q0, uses its whole quantum, drops to Q1. (Y arrived at 1 and waits in Q0.)
- 2-4: Y runs in Q0, uses its whole quantum, drops to Q1 with 1 unit left.
- 4-6: Q0 is empty, so Q1 runs. X is first in Q1 and runs 2 of its 4 units.
- 6-7: Z arrives in Q0 and preempts X. Z finishes.
- 7-9: X resumes in Q1 and uses up its 4-unit allotment there. It has now run 2 + 4 = 6 units, with 3 left, and drops to Q2.
- 9-10: Y runs in Q1 and finishes.
- 10-13: X runs in Q2 and finishes.

```text
| X 0-2 | Y 2-4 | X 4-6 | Z 6-7 | X 7-9 | Y 9-10 | X 10-13 |
```

Turnaround times: X 13, Y 9, Z 1. The short job Z was served immediately without the scheduler knowing it was short, while the long job X sank to the bottom queue. That is MLFQ's whole point; variants have been used in BSD Unix, Solaris and Windows.

## What real systems use (as of 2026)

- **Linux** schedules normal tasks with EEVDF (Earliest Eligible Virtual Deadline First), which replaced the Completely Fair Scheduler (CFS) in kernel 6.6. Both aim to give each task a fair share of CPU weighted by its nice value. Real-time tasks use `SCHED_FIFO` and `SCHED_RR`, which beat normal tasks.
- On multicore machines each core has its own run queue, with load balancing between cores and attempts to keep a thread on the same core (processor affinity) so its cache stays warm.

| Algorithm | Preemptive? | Strength | Weakness |
|---|---|---|---|
| FCFS | No | Simple, no starvation | Convoy effect, poor response |
| SJF | No | Minimum average wait (all arrive together) | Needs burst estimates, starvation |
| SRTF | Yes | Minimum average wait | Starvation, frequent switches |
| Round robin | Yes | Fair, good response | Higher turnaround, quantum tuning |
| Priority | Either | Expresses importance | Starvation (fix: aging) |
| MLFQ | Yes | Adapts without knowing bursts | Many parameters to tune |

## Interview questions

**Q:** What is the difference between preemptive and non-preemptive scheduling?

In non-preemptive scheduling a running process keeps the CPU until it finishes or blocks. In preemptive scheduling the OS can interrupt it, on a timer or when a higher-priority process becomes ready. Preemption improves responsiveness but adds context switches and requires care with shared data.

**Q:** Which algorithm minimises average waiting time, and why is it not used directly?

SRTF (and SJF when all jobs arrive together), because running the shortest job first keeps the fewest jobs waiting. The OS does not know future burst times, so it can only estimate them, and long jobs can starve.

**Q:** How do you choose a round robin time quantum?

Large enough that most CPU bursts finish within one quantum and context switch overhead is a small fraction, but small enough to keep response times low. Too large and RR becomes FCFS; too small and the CPU spends its time switching.

**Q:** What is starvation and how does aging fix it?

Starvation is a ready process waiting indefinitely because others are always preferred, as with low priorities in priority scheduling. Aging gradually increases a process's priority the longer it waits, so it eventually runs.

**Q:** How does MLFQ approximate SJF without knowing burst times?

Every job starts at the highest priority. Jobs that use their whole time allotment are demoted, so long CPU-bound jobs sink, while short and interactive jobs finish or block before demotion and stay high. Periodic priority boosts prevent starvation.

**Q:** What is priority inversion?

A high-priority task waits on a lock held by a low-priority task, while medium-priority tasks preempt the low-priority one, so the high-priority task waits indefinitely. Priority inheritance temporarily raises the lock holder to the waiter's priority.

## Further reading

- [OSTEP: Scheduling introduction](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched.pdf)
- [OSTEP: The multi-level feedback queue](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched-mlfq.pdf)
- [Linux kernel docs: Scheduler](https://docs.kernel.org/scheduler/index.html)
- [Wikipedia: Multilevel feedback queue](https://en.wikipedia.org/wiki/Multilevel_feedback_queue)
