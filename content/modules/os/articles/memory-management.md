---
title: Memory management - paging, TLB, virtual memory and page replacement
summary: How the OS maps virtual addresses to physical memory with paging and segmentation, why the TLB matters, what happens on a page fault, and worked FIFO, LRU and Optimal page replacement examples.
level: intermediate
minutes: 16
---
Hundreds of processes each believe they have a huge private memory, on a machine with perhaps 16 GB of RAM. Virtual memory makes that illusion work. After this article you will be able to translate a virtual address to a physical one, explain what the TLB does and calculate effective access time, describe step by step what happens on a page fault, and solve FIFO, LRU and Optimal page replacement problems, including Belady's anomaly and thrashing.

## Logical and physical addresses

Every address a program uses is a **logical (virtual) address**. The hardware **memory management unit (MMU)** translates it to a **physical address** in RAM on every access. This gives us:

- **Isolation:** a process cannot even name another process's memory.
- **Relocation:** a program does not care where in RAM it is loaded.
- **Overcommit:** processes can use more memory than physically exists, with the rest on disk.

Early systems gave each process one contiguous block of RAM. Over time free memory breaks into small gaps, so a large request fails although enough total memory is free: **external fragmentation**. Fixed-size units instead waste the unused tail of each unit: **internal fragmentation**. Paging eliminates external fragmentation.

## Paging

Split virtual memory into fixed-size **pages** and physical memory into same-size **frames**, typically 4 KB. Any page can go in any free frame, so there is no external fragmentation (only a little internal fragmentation in each process's last page). A per-process **page table** maps page numbers to frame numbers.

A virtual address splits into two parts:

- the **page number** (high bits), used as an index into the page table
- the **offset** (low bits), copied unchanged into the physical address

### Worked translation

32-bit virtual addresses and 4 KB pages: 4 KB = 2¹² bytes, so the low 12 bits are the offset and the high 20 bits are the page number.

Translate virtual address `0x00403A7C`:

1. Offset = low 12 bits = `0xA7C`.
2. Page number = remaining high bits = `0x00403` (page 1027).
3. Look up page 1027 in the page table: suppose it maps to frame `0x1F2`.
4. Physical address = frame followed by offset = `0x1F2A7C`.

Each page table entry also has flag bits: **present**, **read/write/execute**, **user/kernel**, **dirty** (modified) and **accessed** (used recently).

### Multilevel page tables

A flat table for this example has 2²⁰ entries. At 4 bytes each, that is 4 MB per process, mostly describing unused addresses. **Multilevel (hierarchical) page tables** split the page number into several indices: the top-level table points to second-level tables, which are allocated only for regions actually in use. x86-64 uses four levels for 48-bit addresses (five on newer CPUs with 57-bit addressing). The cost is extra memory reads per translation, which the TLB hides.

## The TLB

With paging, every memory access needs a page table read first, which would double memory access time, or worse with multiple levels. The **translation lookaside buffer (TLB)** is a small, fast cache in the MMU holding recent page-to-frame translations, typically tens to a few thousand entries.

- **TLB hit:** translation in about a cycle, then one memory access.
- **TLB miss:** walk the page table in memory, then cache the result.

Thanks to **locality** (programs reuse recent data and touch nearby addresses), hit rates above 99% are common.

**Effective access time (EAT)** example: TLB lookup 10 ns, memory access 100 ns, single-level page table, hit ratio 98%.

- Hit: 10 + 100 = 110 ns
- Miss: 10 + 100 (page table) + 100 (data) = 210 ns
- EAT = 0.98 × 110 + 0.02 × 210 = 107.8 + 4.2 = **112 ns**

On a process switch, old TLB entries become invalid, so CPUs flush the TLB or tag entries with an address-space ID (ASID or PCID). **Huge pages** (2 MB or 1 GB) let one entry cover far more memory, which helps databases and large JVM heaps.

## Segmentation

**Segmentation** divides a program into variable-sized logical units, such as code, data, heap and stack, each with a **base** and a **limit**. An address is (segment, offset); the hardware checks offset < limit (else a segmentation fault) and adds the base.

Segments match program structure and make protection natural, but variable sizes bring back external fragmentation. Modern x86-64 systems use flat segments and rely on paging; the name survives in "segmentation fault".

## Virtual memory and demand paging

With **demand paging**, a page is loaded only when first accessed; until then it lives in the executable file, in swap, or nowhere yet (a fresh zero-filled page). Programs start fast and RAM holds only pages actually used.

### What happens on a page fault

```seq
title: Handling a page fault
actors: CPU, MMU, Kernel, Disk
CPU -> MMU: load from virtual address in page 1027
MMU -> MMU: TLB miss, page table says not present
MMU -> Kernel: page fault exception
Kernel -> Kernel: check address is valid, else send SIGSEGV
Kernel -> Kernel: find a free frame or evict a victim page
Kernel -> Disk: read page 1027 (write the victim first if dirty)
note: The faulting process is blocked during disk I/O, and another process runs.
Disk --> Kernel: I/O complete interrupt
Kernel -> MMU: update page table entry, mark present
Kernel -> CPU: restart the faulting instruction
CPU -> MMU: retry access, now succeeds
```

A **minor** fault needs no disk I/O (say, a copy-on-write page); a **major** fault reads from disk and is very expensive.

How expensive? Memory access 100 ns, page fault service 8 ms, fault rate p:

EAT = (1 − p) × 100 ns + p × 8,000,000 ns

With one fault per 1,000 accesses, EAT ≈ 8,100 ns: memory becomes about 80 times slower. Staying within 10% of normal speed needs fewer than one fault per 800,000 accesses.

## Page replacement

When no frame is free, the OS evicts a **victim** page (writing it back first if dirty), ideally the one least likely to be needed soon.

### Worked example

Reference string `1 2 3 1 4 1 5 2 1 3 4 1`, 3 frames, initially empty. F marks a fault, a dash marks a hit.

**FIFO:** evict the page that has been in memory longest.

| Ref | 1 | 2 | 3 | 1 | 4 | 1 | 5 | 2 | 1 | 3 | 4 | 1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Frames | 1 | 1 2 | 1 2 3 | 1 2 3 | 2 3 4 | 3 4 1 | 4 1 5 | 1 5 2 | 1 5 2 | 5 2 3 | 2 3 4 | 3 4 1 |
| Fault | F | F | F | - | F | F | F | F | - | F | F | F |

FIFO: **10 faults**. It evicted page 1, the most used page, just because it was oldest.

**LRU (least recently used):** evict the page whose last use is furthest in the past.

| Ref | 1 | 2 | 3 | 1 | 4 | 1 | 5 | 2 | 1 | 3 | 4 | 1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Frames | 1 | 1 2 | 1 2 3 | 1 2 3 | 1 3 4 | 1 3 4 | 1 4 5 | 1 5 2 | 1 5 2 | 1 2 3 | 1 3 4 | 1 3 4 |
| Fault | F | F | F | - | F | - | F | F | - | F | F | - |

When 4 arrives, the last uses are page 1 (just now), page 3, then page 2 (oldest), so 2 goes. LRU: **8 faults**.

**Optimal (OPT, Bélády's algorithm):** evict the page whose next use is furthest in the future (or never).

| Ref | 1 | 2 | 3 | 1 | 4 | 1 | 5 | 2 | 1 | 3 | 4 | 1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Frames | 1 | 1 2 | 1 2 3 | 1 2 3 | 1 2 4 | 1 2 4 | 1 2 5 | 1 2 5 | 1 2 5 | 1 3 5 | 1 4 5 | 1 4 5 |
| Fault | F | F | F | - | F | - | F | - | - | F | F | - |

When 4 arrives, the next uses are 1 (soon), 2 (later), 3 (latest), so 3 goes. When 3 and later 4 arrive, two pages are never used again; either may be evicted. Optimal: **7 faults**, the minimum possible.

| Algorithm | Faults | Practical? |
|---|---|---|
| FIFO | 10 | Easy; ignores usage |
| LRU | 8 | Good; exact LRU is costly to track |
| Optimal | 7 | Needs the future; used as a benchmark |

> **Tip:** Count the first loads into empty frames as faults unless told otherwise.

### Approximating LRU: the clock algorithm

Exact LRU needs bookkeeping on every memory access, which is too expensive, so hardware just sets an **accessed (reference) bit** when a page is used. The **clock (second-chance)** algorithm arranges frames in a circle with a hand. To evict, look at the page under the hand: if its bit is 1, clear it and move on (a second chance); if 0, evict it. Linux uses richer variants and prefers evicting clean pages, which need no write-back.

### Belady's anomaly

You would expect more frames to mean fewer faults. With FIFO that is not guaranteed. For the reference string `1 2 3 4 1 2 5 1 2 3 4 5`, FIFO causes 9 faults with 3 frames but **10 faults with 4 frames**. This is **Belady's anomaly**. LRU and Optimal never show it, because they are **stack algorithms**: the set of pages held with n frames is always a subset of the set held with n + 1 frames.

## Thrashing

If processes together actively use more pages than fit in RAM, each keeps faulting and evicting pages that someone needs next. The CPU idles waiting for the disk, and a naive scheduler that sees low CPU use admits even more processes. That is **thrashing**.

The cure is to give each process enough frames for its **working set**: the pages it has used in a recent window of time. If the sum of working sets exceeds RAM, suspend (swap out) some processes entirely rather than letting all of them thrash. The **page-fault frequency** approach uses feedback: more frames when a process faults often, fewer when it rarely does. On Linux servers, thrashing shows up as heavy swapping, and the last resort is the out-of-memory (OOM) killer.

## Interview questions

**Q:** What is virtual memory and why do we need it?

It gives each process its own large, private address space that the MMU maps to physical frames, with parts possibly on disk. It provides isolation between processes, lets programs ignore where they are loaded, and allows running programs whose total memory exceeds physical RAM.

**Q:** What is a TLB and why does it matter?

A small hardware cache of recent virtual-to-physical page translations. Without it, every memory access would need one or more extra page table reads; thanks to locality, the TLB hit rate is usually above 99%, keeping translation almost free.

**Q:** What happens on a page fault?

The MMU finds the page not present and raises an exception. The kernel checks the address is valid (otherwise it sends a segmentation fault), picks a free frame or evicts a victim (writing it back if dirty), reads the page from disk while the process sleeps, updates the page table, and restarts the faulting instruction.

**Q:** Compare FIFO, LRU and Optimal page replacement.

FIFO evicts the oldest loaded page; simple but can evict hot pages and suffers Belady's anomaly. LRU evicts the least recently used page; it performs well but exact tracking is costly, so systems approximate it with reference bits and the clock algorithm. Optimal evicts the page used furthest in the future; it gives the fewest faults but needs future knowledge, so it is only a benchmark.

**Q:** What is Belady's anomaly?

For some reference strings, FIFO page replacement produces more page faults when given more frames. LRU and Optimal are stack algorithms and never show it.

**Q:** What is thrashing and how do you prevent it?

The system spends most of its time servicing page faults because the active pages of running processes do not fit in RAM, so CPU utilisation collapses. Prevent it by keeping each process's working set in memory, reducing the number of running processes, using page-fault-frequency control, or adding RAM.

**Q:** What is the difference between paging and segmentation?

Paging uses fixed-size pages invisible to the programmer and suffers only internal fragmentation. Segmentation uses variable-size logical segments such as code and stack, which match program structure and make protection natural but cause external fragmentation.

## Further reading

- [OSTEP: Paging introduction](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-paging.pdf)
- [OSTEP: Translation lookaside buffers](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-tlbs.pdf)
- [OSTEP: Swapping policies (page replacement)](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys-policy.pdf)
- [Wikipedia: Page replacement algorithm](https://en.wikipedia.org/wiki/Page_replacement_algorithm)
