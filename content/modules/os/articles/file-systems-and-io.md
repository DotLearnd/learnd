---
title: File systems, storage and I/O
summary: How files are stored with inodes and allocation methods, hard and soft links, journaling, disk scheduling with a worked example, RAID levels, and how the OS talks to devices with interrupts, DMA and buffering.
level: intermediate
minutes: 15
---
Everything you save ends up as blocks on a disk, and every byte crosses the I/O system. After this article you will be able to explain what an inode holds and compute a maximum file size, tell hard links from soft links, explain why journaling exists, solve disk scheduling problems, pick a RAID level, and describe how interrupts and DMA move data without wasting the CPU.

## Files, directories and descriptors

To a program, a file is a named sequence of bytes. The OS adds **metadata**: size, owner, permissions, timestamps, and where the data lives on disk. A **directory** is a special file that maps names to files.

When a process calls `open("notes.txt", O_RDONLY)`, the kernel:

1. Walks the path, one directory at a time, to find the file's metadata (checking permissions at each step).
2. Creates an entry in the system-wide **open file table** holding the current offset and access mode.
3. Returns a small integer, the **file descriptor**, indexing the process's own descriptor table. By convention 0, 1 and 2 are standard input, output and error.

Later `read(fd, buf, n)` calls use the descriptor, so the path is resolved once. After `fork()`, parent and child share the file offset.

## How file data is laid out

A disk is an array of fixed-size **blocks** (commonly 4 KB). The file system decides which blocks belong to which file.

| Method | Idea | Good | Bad |
|---|---|---|---|
| Contiguous | Each file occupies consecutive blocks | Fast sequential and random access | External fragmentation; files cannot grow easily |
| Linked | Each block points to the next (FAT keeps these pointers in one table) | No external fragmentation | Random access must follow the chain |
| Indexed | An index block lists all of a file's blocks | Fast random access, files grow easily | Index overhead; large files need multi-level indexes |

Unix file systems use indexed allocation through **inodes**.

## Inodes

An **inode** (index node) stores everything about a file **except its name**:

- file type and permissions, owner and group
- size, link count, timestamps (access, modify, change)
- pointers to data blocks

Names live only in directories, as (name, inode number) entries. This separation is what makes hard links possible.

In the classic ext2/ext3 design, an inode has 12 **direct** pointers, then one **single indirect** pointer (to a block full of pointers), one **double indirect** and one **triple indirect**.

**Maximum file size example.** Block size 4 KB, block pointers 4 bytes, so one block holds 4096 / 4 = 1024 pointers.

| Pointer type | Blocks reachable | Data |
|---|---|---|
| 12 direct | 12 | 48 KB |
| Single indirect | 1024 | 4 MB |
| Double indirect | 1024² | 4 GB |
| Triple indirect | 1024³ | 4 TB |

Maximum ≈ 4 TB + 4 GB + 4 MB + 48 KB, about 4 TB (other limits, like the size field, may be lower). Small files need no indirect blocks. Modern ext4 replaces block lists with **extents** (start block plus length), which describe large contiguous runs compactly.

The number of inodes is often fixed when the file system is created, so a disk can report "No space left on device" with free blocks remaining if millions of tiny files used up every inode. `df -i` shows inode usage.

### Hard links and soft links

```bash
ln notes.txt hard.txt        # hard link: a second name for the same inode
ln -s notes.txt soft.txt     # symbolic link: a small file containing the path "notes.txt"
ls -li                       # -i shows inode numbers
```

| | Hard link | Soft (symbolic) link |
|---|---|---|
| Points to | The inode directly | A path name |
| Same inode number | Yes | No, it has its own inode |
| If the original name is deleted | Data still reachable | Link dangles (broken) |
| Across file systems | No | Yes |
| To directories | Not allowed for users | Allowed |

The inode's **link count** tracks how many names point to it. Deleting a file (`unlink`) removes one name and decrements the count; the data is freed only when the count reaches zero and no process has the file open. That is why a log file deleted while a process still writes to it keeps consuming disk space.

## Crash consistency and journaling

Appending one block to a file updates several structures: the data block, the inode (size and pointer) and the free-block bitmap. A crash between these writes leaves them inconsistent, such as an inode pointing to a block still marked free. Old systems ran `fsck` at boot to scan and repair the entire disk, which took hours on large disks.

A **journaling** file system (ext4, XFS, NTFS) first writes a description of the update to a log (the journal), marks it committed, and only then applies it in place. After a crash it replays committed journal entries and discards incomplete ones, so recovery takes seconds. ext4's default mode journals only metadata, writing data blocks before the metadata that references them; full data journaling is safer but slower. **Copy-on-write** file systems (Btrfs, ZFS) never overwrite live data; they write new blocks and switch a pointer atomically.

Applications that need durability, such as databases, call `fsync()` to force their data out of the OS page cache to the device. A successful `write()` alone only means the data reached the kernel's memory.

## Disks and disk scheduling

A hard disk (HDD) reads data with a head on a moving arm over spinning platters. Access time = **seek time** (move the arm to the right track, milliseconds) + **rotational latency** (wait for the sector to come round, about 4 ms on average at 7,200 RPM) + transfer time. Seeks dominate, so the OS (or the drive itself) reorders pending requests to reduce arm movement.

### Worked example

Cylinders 0 to 199. Head at 60, moving towards higher numbers. Pending requests: 95, 180, 34, 119, 11, 123, 62, 64.

| Algorithm | Order served | Total head movement |
|---|---|---|
| FCFS | 95, 180, 34, 119, 11, 123, 62, 64 | 634 |
| SSTF | 62, 64, 34, 11, 95, 119, 123, 180 | 226 |
| SCAN | 62, 64, 95, 119, 123, 180, (199), 34, 11 | 327 |
| C-SCAN | 62, 64, 95, 119, 123, 180, (199), (0), 11, 34 | 372 |
| LOOK | 62, 64, 95, 119, 123, 180, 34, 11 | 289 |
| C-LOOK | 62, 64, 95, 119, 123, 180, 11, 34 | 312 |

- **FCFS:** fair, but the head swings back and forth.
- **SSTF (shortest seek time first):** always go to the closest request. From 60: 62 (2), 64 (2), 34 (30), 11 (23), 95 (84), 119 (24), 123 (4), 180 (57) = 226. Low movement, but requests far from the head can **starve** if new nearby ones keep arriving.
- **SCAN (elevator):** sweep up to the end of the disk, then reverse. (199 − 60) + (199 − 11) = 139 + 188 = 327.
- **C-SCAN:** sweep up to the end, jump back to cylinder 0, and sweep up again. Gives more uniform waiting times, since requests at both ends wait about one full sweep. Here 139 + 199 + 34 = 372, counting the return jump; some textbooks leave the return out, so state your convention.
- **LOOK and C-LOOK:** like SCAN and C-SCAN, but turn around at the last request instead of the disk edge. LOOK: (180 − 60) + (180 − 11) = 289. C-LOOK: 120 + (180 − 11) + (34 − 11) = 312.

**SSDs** have no moving parts, so seek-based scheduling does not apply. Their quirks are different: data is written in pages but erased in larger blocks, so the drive's controller does wear levelling and garbage collection, and the OS sends **TRIM** to tell it which blocks are free. Linux often uses the `none` I/O scheduler for fast NVMe drives.

## RAID

**RAID** (redundant array of independent disks) combines disks for speed, redundancy or both.

| Level | How | Usable capacity (n disks) | Survives | Notes |
|---|---|---|---|---|
| RAID 0 | Striping, no redundancy | n | No failures | Fastest; one failure loses everything |
| RAID 1 | Mirroring | n / 2 (with pairs) | One disk per mirror | Simple, fast reads, expensive |
| RAID 5 | Striping with distributed parity | n − 1 | One disk | Small writes cost extra (read-modify-write parity) |
| RAID 6 | Two parity blocks | n − 2 | Two disks | Safer during long rebuilds of large disks |
| RAID 10 | Stripe across mirrored pairs | n / 2 | One per pair | Fast and resilient; popular for databases |

Parity in RAID 5 is the XOR of the data blocks in a stripe: if any one block is lost, XOR of the others rebuilds it.

> **Common mistake:** "RAID is a backup." It protects against disk failure, not against deleting a file, ransomware or a bug that corrupts data; those changes are faithfully copied to every disk. Keep real backups.

## How the OS performs I/O

A device controller has registers for status, commands and data. The CPU can learn that a device is ready in two ways:

- **Polling (programmed I/O):** the CPU repeatedly reads the status register. Wasteful for slow devices, but very fast NVMe and network drivers sometimes poll under heavy load to avoid interrupt overhead.
- **Interrupts:** the device raises an interrupt when it is done. The CPU stops what it is doing, runs the kernel's interrupt handler, then resumes. Efficient when events are infrequent.

For large transfers, copying every byte through the CPU would waste it. **Direct memory access (DMA)** lets the controller copy data between the device and RAM itself, interrupting the CPU only once at the end.

```seq
title: Reading a disk block with DMA
actors: Process, Kernel, DMA controller, Disk
Process -> Kernel: read(fd, buf, 4096)
Kernel -> DMA controller: program it with source block, RAM address, length
note: The process is blocked; the scheduler runs something else on the CPU.
DMA controller -> Disk: read the sector
Disk --> DMA controller: data
DMA controller -> DMA controller: copy data straight into RAM
DMA controller -> Kernel: interrupt, transfer complete
Kernel --> Process: wake up, copy into buf, return 4096
```

Other techniques in the I/O subsystem:

- **Buffering:** holding data in memory between device and application to cope with speed mismatches (a fast producer and slow device) and different transfer sizes. **Double buffering** lets the device fill one buffer while the application drains the other.
- **Caching:** keeping copies of frequently used data in faster storage. Linux's **page cache** keeps recently read file pages in RAM, so a second read of the same file is served from memory.
- **Spooling:** queueing output for a device that serves one job at a time, such as a printer.

## Interview questions

**Q:** What is an inode and what does it contain?

A per-file data structure holding metadata (type, permissions, owner, size, timestamps, link count) and pointers to the file's data blocks. It does not contain the file name; directories map names to inode numbers.

**Q:** What is the difference between a hard link and a soft link?

A hard link is another directory entry for the same inode; the data survives until every hard link is removed, but hard links cannot cross file systems or (for users) point to directories. A soft link is a separate file containing a path; it can point anywhere but breaks if the target is moved or deleted.

**Q:** Why do file systems use journaling?

Updating a file touches several on-disk structures, and a crash midway leaves them inconsistent. Journaling writes the intended changes to a log first and applies them afterwards, so after a crash the system replays or discards log entries in seconds instead of scanning the whole disk.

**Q:** Compare SSTF and SCAN disk scheduling.

SSTF serves the nearest request next, giving low average seek time but possible starvation of distant requests. SCAN moves the head in one direction serving requests until the end, then reverses, which bounds waiting time and avoids starvation at a small cost in total movement.

**Q:** What is DMA and why is it useful?

Direct memory access lets a device controller transfer blocks of data directly between the device and RAM without the CPU copying each byte. The CPU only sets up the transfer and handles one interrupt at the end, so it is free to run other work.

**Q:** Which RAID level would you choose for a database server?

Often RAID 10, for fast writes and tolerance of one failure per mirrored pair. RAID 5 or 6 give more usable capacity but slower small writes due to parity updates. Whatever the level, keep separate backups.

## Further reading

- [OSTEP: File system implementation](https://pages.cs.wisc.edu/~remzi/OSTEP/file-implementation.pdf)
- [OSTEP: Hard disk drives](https://pages.cs.wisc.edu/~remzi/OSTEP/file-disks.pdf)
- [OSTEP: RAID](https://pages.cs.wisc.edu/~remzi/OSTEP/file-raid.pdf)
- [Linux man page: inode(7)](https://man7.org/linux/man-pages/man7/inode.7.html)
