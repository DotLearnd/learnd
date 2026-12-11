---
title: TCP and UDP, reliability, flow control and congestion control
summary: How TCP sets up, tears down and keeps a connection reliable, how flow control and congestion control differ, when UDP is the better choice, and where QUIC fits.
level: intermediate
minutes: 16
---
"Explain the TCP three-way handshake" is one of the most asked networking questions, and the follow-ups go deeper: why three steps, what TIME_WAIT is, how flow control differs from congestion control. After this article you will be able to answer all of them, read the state of a real connection with `ss`, and decide between TCP, UDP and QUIC for a design.

## What the transport layer adds

IP delivers packets from one machine to another, with no promises. Packets can be lost, duplicated, delayed or arrive out of order. IP also has no idea which program on the machine a packet is for.

The transport layer fixes the second problem for everyone and the first problem for those who want it:

- **Ports** let many programs share one IP address. A connection is identified by the **5-tuple**: protocol, source IP, source port, destination IP, destination port. Your browser can hold ten connections to the same server because each uses a different source port (an "ephemeral" port the OS picks).
- **Reliability** is optional. TCP provides it; UDP does not.

## UDP: send and forget

UDP adds the smallest possible header to IP: 8 bytes holding source port, destination port, length and checksum. That is all. There is no connection, no acknowledgement, no ordering and no retransmission. If a datagram is lost, it is gone, and the application decides whether to care.

That sounds bad, but it is exactly right when:

- **Old data is useless.** In a video call or an online game, a voice sample from 300 ms ago is worse than silence. Retransmitting it would delay newer data.
- **The exchange is one small question and answer.** A DNS lookup fits in one datagram each way. Setting up a TCP connection would triple the time.
- **You want to build your own reliability.** QUIC, and many game engines, run on UDP so they can choose exactly what to retransmit.
- **You need broadcast or multicast.** DHCP discovery and service discovery on a LAN use UDP because TCP is strictly one-to-one.

## TCP: a reliable byte stream

TCP gives the application a reliable, ordered stream of bytes in each direction. The application writes bytes; the other side reads the same bytes in the same order, or gets an error. TCP hides loss, reordering and duplicates. To do that it numbers every byte with a **sequence number** and the receiver sends back **acknowledgements**.

Key fields in the TCP header (20 bytes without options, up to 60 with):

| Field | Purpose |
|-------|---------|
| Source and destination port | Which processes are talking |
| Sequence number | Number of the first byte in this segment |
| Acknowledgement number | Next byte the receiver expects (everything before it arrived) |
| Flags | SYN (start), ACK (ack field valid), FIN (done sending), RST (abort), PSH, URG |
| Window | How many more bytes the receiver can accept right now |
| Checksum | Detects corruption |
| Options | MSS, window scale, SACK permitted, timestamps |

## Opening a connection: the three-way handshake

```seq
title: TCP three-way handshake
actors: Client, Server
note: The server has called listen() on port 443 and is waiting.
Client -> Server: SYN seq=1000
note: The client picks a random initial sequence number (ISN) and proposes options such as MSS and window scale.
Server --> Client: SYN-ACK seq=5000 ack=1001
note: The server acknowledges the client's ISN plus one and sends its own random ISN.
Client -> Server: ACK seq=1001 ack=5001
note: Both directions are now established. The client may even put data in this segment.
```

The SYN and FIN flags each use up one sequence number, which is why the acknowledgements are ISN + 1.

**Why three messages and not two?** Each side must send its own starting sequence number and hear the other side confirm it. The client's ISN is confirmed in step 2, the server's in step 3. With only two steps the server could never know that the client received its ISN. Three steps also protect against an old, delayed SYN from a previous connection: if one shows up, the client will not recognise the server's SYN-ACK and will reset it instead of opening a ghost connection.

**Why random ISNs?** Predictable sequence numbers let an attacker inject forged segments into someone else's connection. Random ISNs make that guesswork hard.

**SYN flood.** An attacker sends many SYNs from fake addresses and never completes step 3. Each half-open connection takes memory in the server's backlog queue. Servers defend with **SYN cookies**: the server encodes the connection details in its ISN and keeps no state until a valid ACK comes back.

## Closing a connection: FIN, TIME_WAIT and CLOSE_WAIT

TCP is full duplex, so each direction is closed separately. That takes four segments, although the middle two are often combined.

```seq
title: TCP connection teardown
actors: Client, Server
Client -> Server: FIN
note: Client state FIN_WAIT_1: "I have nothing more to send."
Server --> Client: ACK
note: Server state CLOSE_WAIT. It may still send data until its application calls close().
Server -> Client: FIN
note: Server state LAST_ACK.
Client --> Server: ACK
note: Client enters TIME_WAIT for 2 x MSL before the port pair can be reused.
```

**TIME_WAIT** happens on the side that closes first. It waits twice the maximum segment lifetime (on Linux, a fixed 60 seconds) for two reasons: if the last ACK is lost, the other side resends its FIN and the closer must still be around to ACK it; and any stray delayed segments from this connection must die before a new connection with the same 5-tuple starts.

A busy client that opens and closes thousands of short connections can run out of ephemeral ports because they are stuck in TIME_WAIT. The usual fix is **connection reuse** (keep-alive, connection pools), not kernel tweaks.

**CLOSE_WAIT** that piles up is a different story: it means the peer closed, but your application never called `close()`. That is almost always a bug, such as a leaked connection in an error path.

**RST** aborts a connection immediately, for example when a packet arrives for a port with no listener ("connection refused").

## Reliability: ACKs, timeouts and fast retransmit

TCP acknowledgements are **cumulative**: `ack=5001` means "I have every byte before 5001". The sender keeps a copy of each unacknowledged segment and a **retransmission timer**, computed from measured round-trip times (RTT). If the timer expires, it resends.

Waiting for a timeout is slow, so TCP also uses **duplicate ACKs**. When a segment is lost, every later segment makes the receiver repeat its last ACK. Three duplicate ACKs strongly suggest one segment is missing, and the sender resends it at once. This is **fast retransmit**.

```seq
title: One lost segment and fast retransmit
actors: Sender, Receiver
Sender -> Receiver: bytes 1-1000
Receiver --> Sender: ack=1001
Sender -> Receiver: bytes 1001-2000 (lost)
Sender -> Receiver: bytes 2001-3000
Receiver --> Sender: ack=1001 (duplicate 1)
Sender -> Receiver: bytes 3001-4000
Receiver --> Sender: ack=1001 (duplicate 2)
Sender -> Receiver: bytes 4001-5000
Receiver --> Sender: ack=1001 (duplicate 3)
Sender -> Receiver: resend bytes 1001-2000
note: Three duplicate ACKs trigger fast retransmit without waiting for the timer.
Receiver --> Sender: ack=5001
note: The receiver had buffered 2001-5000, so one ACK now covers everything.
```

With the **SACK** (selective acknowledgement) option, the receiver can also say exactly which later ranges it holds, so the sender resends only the gaps.

## Flow control: do not drown the receiver

The receiver has a finite buffer. If the application reads slowly, the buffer fills. Every ACK carries the **receive window** (rwnd): how many more bytes the receiver can take. The sender may have at most that many unacknowledged bytes in flight. As ACKs come back, the window "slides" forward over the byte stream, hence **sliding window**.

Picture a window of 4,000 bytes. The sender sends bytes 1 to 4,000 and must stop. An ACK arrives for 1 to 1,000 with window still 4,000, so the sender may now send up to byte 5,000. If the application stops reading, the receiver advertises a smaller window and eventually **zero**. The sender then pauses and sends small **window probes** until space opens.

The header's window field is only 16 bits (64 KB), too small for fast long links. The **window scale** option, agreed during the handshake, multiplies it, allowing windows up to about 1 GB.

## Congestion control: do not drown the network

Flow control protects the receiver. **Congestion control** protects the network in between, which no single side can see. The sender keeps a second limit, the **congestion window** (cwnd), and may have at most `min(cwnd, rwnd)` bytes in flight.

The classic algorithm (TCP Reno) has these parts:

1. **Slow start.** A new connection starts with a small cwnd (modern stacks use about 10 segments, per RFC 6928). Every ACK grows cwnd by one segment, so cwnd **doubles every round trip**. "Slow" refers to the small start, not the growth, which is exponential.
2. **Congestion avoidance.** Once cwnd reaches the **slow start threshold** (ssthresh), growth becomes linear: about one segment per round trip. This is the **additive increase** of AIMD.
3. **Loss detected by three duplicate ACKs.** The network is congested but still delivering. Set ssthresh to half the current cwnd, cut cwnd to that value (**multiplicative decrease**), and carry on in congestion avoidance. This is fast recovery.
4. **Loss detected by timeout.** Something is badly wrong. Set ssthresh to half of cwnd, reset cwnd to one segment and go back to slow start.

Plotted over time, cwnd forms the famous **sawtooth**: climb linearly, halve on loss, climb again. AIMD is what lets many TCP flows share a link roughly fairly.

As of 2026, Linux uses **CUBIC** by default, which grows cwnd as a cubic function of time since the last loss so it refills fast long-distance links quickly. Google's **BBR** takes a different approach: it estimates the bottleneck bandwidth and minimum RTT and paces sending to match, instead of waiting for loss.

| | Flow control | Congestion control |
|--|--------------|--------------------|
| Protects | The receiver's buffer | The network path |
| Signal | rwnd advertised in every ACK | Loss, duplicate ACKs, delay |
| Window | Receive window (rwnd) | Congestion window (cwnd) |
| Who sets it | Receiver | Sender's own estimate |

> **Common mistake:** Saying that slow start grows cwnd linearly. Slow start is exponential (doubling per RTT); congestion avoidance is linear.

## Seeing TCP on your machine

```bash
ss -tan
ss -tan state time-wait | wc -l
ss -ti dst example.com
sysctl net.ipv4.tcp_congestion_control
nc -u 127.0.0.1 9999
```

`ss -tan` lists every TCP socket with its state (LISTEN, ESTAB, TIME-WAIT, CLOSE-WAIT). `ss -ti` adds internal details such as cwnd, RTT and retransmissions for each connection. The `sysctl` line shows which congestion control algorithm the kernel uses. `nc -u` sends UDP datagrams to test a UDP service.

A tiny TCP echo server in Python shows how little of this the application sees:

```python
import socket

with socket.create_server(("127.0.0.1", 9000)) as server:
    conn, addr = server.accept()
    with conn:
        while data := conn.recv(4096):
            conn.sendall(data)
```

`create_server` calls `bind` and `listen`; the kernel completes the handshake; `accept` returns an established connection. `recv` returns an empty result when the peer sends FIN. The application never sees sequence numbers, windows or retransmissions.

## Head-of-line blocking and QUIC

TCP delivers one ordered stream. If one segment is lost, every byte after it waits in the receiver's buffer until the retransmission arrives, even if those bytes belong to unrelated requests. This is **head-of-line blocking**, and it hurts HTTP/2, which multiplexes many requests over one TCP connection.

**QUIC** (RFC 9000, the transport under HTTP/3) runs over UDP and rebuilds reliability itself, with these differences:

- Many independent **streams** in one connection; a loss on one stream does not stall the others.
- **TLS 1.3 is built in**, so the transport and encryption handshakes happen together: 1 round trip for a new connection, 0 for a resumed one.
- **Connection IDs** instead of the 5-tuple, so a phone moving from Wi-Fi to mobile data keeps its connection.
- It runs in user space, so it can evolve without operating system updates.

## When to choose which

| Need | Choose |
|------|--------|
| Every byte must arrive, in order (web pages, APIs, file transfer, databases) | TCP |
| Low latency matters more than completeness (voice, video calls, games) | UDP, often with a custom protocol on top |
| Tiny request and reply (DNS, NTP) | UDP |
| Broadcast or multicast | UDP |
| Modern web traffic on lossy or mobile networks | QUIC (HTTP/3) |

## Interview questions

**Q:** Explain the TCP three-way handshake and why it needs three steps.

The client sends SYN with its initial sequence number, the server replies SYN-ACK acknowledging it and sending its own, and the client ACKs the server's number. Three steps are the minimum for both sides to send and confirm a starting sequence number. They also let a client reject a stale SYN-ACK caused by an old delayed SYN.

**Q:** What is TIME_WAIT and why does it exist?

It is the state the actively closing side enters after sending the final ACK. It lasts twice the maximum segment lifetime so the final ACK can be resent if lost and so delayed segments from the old connection expire before the same 5-tuple is reused. Many TIME_WAIT sockets usually mean you should reuse connections.

**Q:** What is the difference between flow control and congestion control?

Flow control stops the sender from overflowing the receiver's buffer, using the receive window advertised in each ACK. Congestion control stops the sender from overloading the network, using a congestion window the sender adjusts based on loss or delay. The sender obeys the smaller of the two windows.

**Q:** Describe slow start and AIMD.

Slow start begins with a small congestion window and grows it by one segment per ACK, doubling it each round trip until it reaches ssthresh. Then congestion avoidance adds about one segment per round trip (additive increase) and halves the window on loss (multiplicative decrease). A timeout resets the window to one segment and restarts slow start.

**Q:** How does TCP detect and recover from a lost segment?

Either the retransmission timer expires, or the sender receives three duplicate ACKs and resends the missing segment immediately (fast retransmit). With SACK the receiver reports which later blocks it has, so only the gaps are resent.

**Q:** When would you use UDP over TCP?

When timeliness matters more than completeness (voice, video, games), for tiny request and response exchanges such as DNS, for broadcast or multicast, or when you want to build custom reliability on top, as QUIC does.

**Q:** What problem does QUIC solve that TCP cannot?

It removes transport-level head-of-line blocking by giving each stream independent delivery, combines the transport and TLS handshakes to cut connection setup time, and survives network changes through connection IDs. Because it runs over UDP in user space, it can be updated without changing operating system kernels.

**Q:** You see thousands of sockets in CLOSE_WAIT on a server. What does it mean?

The remote side has closed its half of the connection, but the local application has not called close(). It points to a connection leak in the application, often on an error path, and the fix is in the code, not in kernel settings.

## Further reading

- [RFC 9293: Transmission Control Protocol](https://www.rfc-editor.org/rfc/rfc9293)
- [RFC 5681: TCP Congestion Control](https://www.rfc-editor.org/rfc/rfc5681)
- [RFC 9000: QUIC](https://www.rfc-editor.org/rfc/rfc9000)
- [High Performance Browser Networking: Building Blocks of TCP](https://hpbn.co/building-blocks-of-tcp/)
- [Beej's Guide to Network Programming](https://beej.us/guide/bgnet/)
