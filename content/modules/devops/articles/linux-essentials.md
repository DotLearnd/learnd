---
title: Linux essentials for DevOps interviews
summary: Processes, signals, permissions, the file system and networking commands, plus a step-by-step method for troubleshooting a slow server, the most common practical Linux interview question.
level: beginner
minutes: 15
---
Almost every server you will touch as a DevOps, SRE or backend engineer runs Linux, and interviewers test it with practical questions: "a server is slow, what do you check?", "what is the difference between kill and kill -9?", "the disk says full but I can't find the files". After this article you can answer those from first principles, read permissions at a glance, use the core networking commands, and walk through a structured performance investigation.

## Processes

A **process** is a running program with its own memory, a **process ID (PID)**, a parent (PPID), an owner and a state. New processes are created by **fork** (copy the parent) followed by **exec** (replace the copy's program with a new one). That is exactly what your shell does when you run `ls`.

```bash
ps aux | head -5                  # every process: user, PID, %CPU, %MEM, state, command
ps -ef --forest | less            # parent-child tree
pgrep -a nginx                    # PIDs and command lines matching a name
top                               # live view; press 1 for per-CPU, M to sort by memory
cat /proc/1234/status             # kernel's view of process 1234
```

The **STAT** column tells you what a process is doing:

| State | Meaning |
|---|---|
| R | Running or ready to run |
| S | Sleeping, waiting for an event (most processes, most of the time) |
| D | Uninterruptible sleep, usually waiting on disk or network storage |
| T | Stopped (for example by Ctrl+Z) |
| Z | Zombie: finished, but the parent has not collected its exit status |

A **zombie** holds only a process table entry. You cannot kill it because it is already dead; the parent must call `wait()`, or you kill the parent so that PID 1 adopts and reaps it. An **orphan** is the opposite: a running process whose parent died; it is adopted by PID 1 (systemd, or `init`) and carries on.

**Nice values** (−20 to 19) influence CPU priority: `nice -n 10 ./backup.sh` starts a polite low-priority job, and `renice` changes a running one. Lower means higher priority, and only root can go below 0.

## Signals

A **signal** is a small asynchronous notification sent to a process. The ones you must know:

| Signal | Number | Default action | Typical use |
|---|---|---|---|
| SIGHUP | 1 | Terminate | Terminal closed; many daemons reload config on it |
| SIGINT | 2 | Terminate | Ctrl+C |
| SIGKILL | 9 | Terminate, cannot be caught | Last resort |
| SIGTERM | 15 | Terminate | Polite "please shut down"; the default for `kill` |
| SIGSTOP | 19 | Stop, cannot be caught | Pause a process |
| SIGCONT | 18 | Continue | Resume a stopped process |

(Numbers shown are for x86 and Arm Linux; `kill -l` lists them on your system.)

`kill PID` sends SIGTERM. A well-written program catches it, finishes in-flight requests, flushes buffers, closes connections and exits. `kill -9 PID` sends SIGKILL, which the kernel enforces immediately: no cleanup, possible half-written files, orphaned temporary state. Always try SIGTERM first, wait, then escalate.

This matters for containers: `docker stop` and Kubernetes both send SIGTERM, wait a grace period (10 seconds for Docker, 30 seconds by default for Kubernetes pods), then send SIGKILL. If your app ignores SIGTERM, every deploy kills it mid-request.

```bash
#!/usr/bin/env bash
cleanup() {
  echo "SIGTERM received, finishing current job"
  rm -f /tmp/worker.lock
  exit 0
}
trap cleanup TERM INT             # run cleanup on SIGTERM or Ctrl+C
touch /tmp/worker.lock
while true; do sleep 1; done
```

> **Common mistake:** Starting your app in a container through a shell script without `exec`. The shell becomes PID 1, receives SIGTERM and does not forward it, so the app is SIGKILLed after the grace period. End the script with `exec your-app` so the app replaces the shell.

## Permissions

`ls -l` shows something like `-rwxr-x--- 1 deploy devops 4096 app.sh`. Read it in groups:

- First character: `-` file, `d` directory, `l` symbolic link.
- Then three triplets for **user (owner)**, **group**, **others**: `rwx`, `r-x`, `---`.

Each letter has a value: r = 4, w = 2, x = 1. So `rwx` = 7, `r-x` = 5, `---` = 0, and this file is **750**.

```bash
chmod 640 config.yml              # rw-r----- : owner edits, group reads, others nothing
chmod u+x deploy.sh               # add execute for the owner only
chown deploy:devops app.log       # change owner and group
umask                             # usually 0022: new files 644, new directories 755
```

For **directories** the letters mean different things: `r` lets you list names, `w` lets you create, delete or rename entries inside, and `x` lets you enter the directory and reach files in it. That is why deleting a file depends on write permission on the *directory*, not on the file.

Special bits:

- **setuid** on an executable runs it with the file owner's privileges. `/usr/bin/passwd` is setuid root so ordinary users can update the password database.
- **setgid** on a directory makes new files inherit the directory's group, handy for shared team folders.
- **Sticky bit** on a directory (`/tmp` shows `drwxrwxrwt`) means only a file's owner can delete it, even though everyone can write there.

Never fix a permissions problem with `chmod 777`. Work out which user the process runs as (`ps -o user= -p PID`) and grant exactly what it needs.

## The file system

Everything hangs off one tree starting at `/`:

| Path | Holds |
|---|---|
| `/etc` | System and service configuration |
| `/var/log` | Log files |
| `/var/lib` | Application state (databases, Docker images) |
| `/home`, `/root` | User home directories |
| `/tmp` | Temporary files, often cleared on reboot |
| `/proc`, `/sys` | Virtual files exposing kernel and process information |
| `/usr/bin`, `/usr/local/bin` | Installed programs |

Every file has an **inode**: a record of its permissions, owner, size, timestamps and where its data blocks live. The file *name* is just a directory entry pointing to an inode.

- A **hard link** is a second name for the same inode. Delete one name and the data survives through the other. Hard links cannot cross file systems or point to directories.
- A **symbolic (soft) link** is a small file containing a path. It can cross file systems and point to directories, but breaks ("dangles") if the target is moved.

Two classic disk puzzles:

1. **`df` says the disk is full, but `du` adds up to much less.** A process still has a deleted file open (often a log that someone `rm`-ed). The space is only freed when the last handle closes. Find it with `lsof +L1` and restart or signal that process to reopen its logs. Truncating with `: > file.log` instead of deleting avoids this.
2. **"No space left on device" while `df -h` shows free space.** You have run out of **inodes**, usually from millions of tiny files (session files, a cache directory). Check with `df -i`.

```bash
df -h                             # space per file system
df -i                             # inodes per file system
du -sh /var/log/* | sort -h       # which directories are biggest
lsof +L1                          # open files that have been deleted
```

## Networking commands

```bash
ip addr                           # interfaces and IP addresses (replaces ifconfig)
ip route                          # routing table and default gateway
ss -tulpn                         # listening TCP/UDP ports and owning processes (replaces netstat)
ping -c 4 10.0.1.20               # basic reachability (ICMP may be blocked)
dig api.example.com +short        # DNS lookup
curl -v https://api.example.com/health   # full HTTP exchange, TLS handshake and headers
nc -zv db.internal 5432           # is a TCP port open?
traceroute api.example.com        # hops along the path
sudo tcpdump -i eth0 port 443 -c 20      # capture packets for deep debugging
```

When "the app can't reach the database", work up the layers: does the name resolve (`dig`), is there a route (`ip route`), is the port reachable (`nc -zv`), is something listening on the server (`ss -tlnp` there), and is a firewall or cloud security group in the way?

## Logs and services

On most modern distributions, **systemd** manages services and **journald** collects their logs.

```bash
systemctl status nginx            # running? recent log lines, main PID
sudo systemctl restart nginx
journalctl -u nginx --since "10 min ago"
journalctl -p err -b              # errors since the last boot
dmesg -T | tail                   # kernel messages: OOM kills, disk errors
```

## Troubleshooting a slow server

This is the question. Interviewers want a method, not a random list of commands. A good method is: check the big picture, then go resource by resource (CPU, memory, disk, network), looking at **utilisation, saturation and errors** for each. That is Brendan Gregg's **USE method**.

```flow
title: Investigating a slow server
Slow server report -> Load and errors: uptime, dmesg
Load and errors -> CPU: top, mpstat
Load and errors -> Memory: free, vmstat
Load and errors -> Disk: iostat, df
Load and errors -> Network: ss, sar
CPU -> Culprit process: high user or steal time
Memory -> Culprit process: swapping or OOM kills
Disk -> Culprit process: high await, full disk
Network -> Culprit process: retransmits, drops
Culprit process -> Logs: journalctl, dmesg, app logs
note: Check each resource for utilisation, saturation (queues) and errors before guessing.
```

```bash
uptime                            # load averages over 1, 5, 15 minutes
dmesg -T | tail                   # OOM killer, hardware or disk errors
vmstat 1 5                        # r = run queue, si/so = swapping, wa = waiting on I/O
mpstat -P ALL 1 3                 # per-CPU usage; one core at 100% suggests a single-threaded hotspot
pidstat 1 3                       # which processes use CPU
iostat -xz 1 3                    # per-disk utilisation and await (latency)
free -m                           # look at "available", not "free"
sar -n DEV 1 3                    # network throughput per interface
ss -s                             # socket summary: lots of TIME_WAIT or established?
top                               # confirm the culprit
```

(`mpstat`, `pidstat`, `iostat` and `sar` come from the `sysstat` package.)

How to read the clues:

- **Load average** counts processes running or waiting to run, plus, on Linux, those in uninterruptible (D) sleep. Compare it to the number of CPUs (`nproc`). A load of 8 on 8 cores is busy; 30 on 8 cores means a queue. High load with low CPU usage usually points to I/O waits.
- **CPU**: high `us` (user) means application code; high `sy` (system) means kernel work such as heavy syscalls; high `wa` means CPUs idle waiting for I/O; high `st` (steal) on a cloud VM means the hypervisor is giving your CPU time to others.
- **Memory**: Linux uses spare RAM as page cache, so low "free" is normal. Worry about low "available", non-zero swap-in/out (`si`, `so`) and OOM-killer messages in `dmesg`.
- **Disk**: `%util` near 100 and high `await` (milliseconds per I/O) mean the disk is saturated. Also check `df -h`: a full disk makes many applications hang or fail strangely.
- **Network**: interface throughput at its limit, retransmissions (`nstat` or `netstat -s`), or thousands of connections.

Then explain what you would do: find the process responsible, read its logs, check what changed recently (a deploy, a cron job, traffic spike), mitigate (restart, scale out, roll back), and fix the root cause.

## Interview questions

**Q:** What is the difference between `kill` and `kill -9`?

`kill` sends SIGTERM by default, which a process can catch to shut down gracefully. `kill -9` sends SIGKILL, which cannot be caught or ignored, so the process dies immediately without cleanup. Use SIGTERM first and SIGKILL only if the process does not exit.

**Q:** What is a zombie process and how do you get rid of it?

A process that has exited but whose parent has not yet read its exit status with `wait()`. It uses no CPU or memory beyond a process table entry and cannot be killed directly. Fix the parent so it reaps children, or kill the parent so PID 1 adopts and reaps the zombie.

**Q:** What does `chmod 754` mean?

Owner gets read, write and execute (7), group gets read and execute (5), others get read only (4), shown as `rwxr-xr--`.

**Q:** The disk is full according to `df`, but `du` shows much less usage. Why?

Most likely a deleted file is still held open by a process, so its blocks are not freed. `lsof +L1` finds it; restarting the process or making it reopen its log file releases the space. Another possibility is files hidden under a mount point.

**Q:** What is the difference between a hard link and a soft link?

A hard link is another directory entry pointing to the same inode, so the data survives until every link is removed; it cannot span file systems or point to directories. A soft link stores a path to the target, can cross file systems, and breaks if the target is moved or deleted.

**Q:** A server is slow. How do you investigate?

Start with `uptime` and `dmesg` for load and obvious errors, then check CPU (`top`, `mpstat`), memory (`free`, `vmstat` for swapping), disk (`iostat`, `df`) and network (`sar`, `ss`), looking at utilisation, saturation and errors for each. Identify the responsible process, read its logs, check recent changes, mitigate, then fix the root cause.

**Q:** What does load average mean?

The average number of processes that are running, waiting for a CPU, or (on Linux) in uninterruptible sleep, over 1, 5 and 15 minutes. It is meaningful relative to the CPU count; a load well above the core count means work is queueing.

**Q:** How do you find which process is listening on port 8080?

`ss -tlnp | grep 8080` (or `sudo lsof -i :8080`) shows the listening socket with the owning process and PID.

## Further reading

- [The Linux Command Line, free book by William Shotts](https://linuxcommand.org/tlcl.php)
- [Linux man pages online (man7.org)](https://man7.org/linux/man-pages/)
- [The USE Method by Brendan Gregg](https://www.brendangregg.com/usemethod.html)
- [Linux Performance Analysis in 60,000 Milliseconds (Netflix Tech Blog)](https://netflixtechblog.com/linux-performance-analysis-in-60-000-milliseconds-accc10403c55)
