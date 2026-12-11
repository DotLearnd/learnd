---
title: Network layers, the OSI and TCP/IP models
summary: Why networks are built in layers, what each OSI and TCP/IP layer does, how data is wrapped and unwrapped on its way, and which devices work at which layer.
level: beginner
minutes: 11
---
Every networking question in an interview leans on one mental model: data moves through a stack of layers, and each layer solves exactly one problem. After this article you will be able to name the OSI and TCP/IP layers, explain encapsulation with a concrete packet, and say what a hub, switch, router and load balancer actually look at.

## Why layers at all

Imagine sending a letter from Pune to a friend in Chennai. You write the message. You put it in an envelope with an address. The post office sorts it by PIN code, puts it in a bag, the bag goes on a train, and the train runs on tracks. You never think about the train, and the train driver never reads your letter.

Networks work the same way. Your browser only cares about the web page. It hands the request to something that makes delivery reliable, which hands it to something that knows how to reach the right machine on the internet, which hands it to something that moves bits over a cable or Wi-Fi. Each part has one job and talks to the part above and below through a fixed interface.

That separation is what lets the internet evolve. Wi-Fi replaced cables without changing HTTP. IPv6 is replacing IPv4 without changing your browser code. A **layer** is a group of functions with a clear interface to its neighbours, and a **protocol** is the set of rules two machines follow at the same layer.

## The OSI model: seven layers

The OSI (Open Systems Interconnection) model is a reference model from ISO. Almost nothing runs "pure OSI", but interviewers use its numbers, so learn them. A common memory aid from the bottom up is "Please Do Not Throw Sausage Pizza Away".

| # | Layer | Job | Unit of data | Examples |
|---|-------|-----|--------------|----------|
| 7 | Application | What the user's program wants | Data / message | HTTP, DNS, SMTP, SSH |
| 6 | Presentation | Format, encoding, encryption | Data | TLS (often placed here), JPEG, UTF-8 |
| 5 | Session | Opening, keeping and closing conversations | Data | RPC sessions, NetBIOS |
| 4 | Transport | Process-to-process delivery, reliability | Segment (TCP) / datagram (UDP) | TCP, UDP, QUIC |
| 3 | Network | Host-to-host delivery across networks, routing | Packet | IPv4, IPv6, ICMP |
| 2 | Data link | Delivery to the next hop on the same link | Frame | Ethernet, Wi-Fi (802.11), ARP |
| 1 | Physical | Bits as signals on a medium | Bits | Copper, fibre, radio |

A few points that interviewers like to probe:

- **Layer 2 vs layer 3 addressing.** Layer 2 uses MAC addresses (48 bits, burned into the network card, meaningful only on the local link). Layer 3 uses IP addresses (logical, meaningful across the whole internet). Your packet keeps the same source and destination IP across the journey, but the MAC addresses change at every router hop.
- **Ports live at layer 4.** An IP address finds the machine; a port finds the process on it. Port 443 is usually the HTTPS server, port 53 DNS, port 22 SSH.
- **TLS does not fit neatly.** It runs on top of TCP and below HTTP. People place it at layer 6 or call it "between 4 and 7". Say that honestly if asked.

## The TCP/IP model: what actually runs

The model the internet really uses has four layers (some books split the bottom one and show five).

| TCP/IP layer | Maps to OSI | Protocols |
|--------------|-------------|-----------|
| Application | 5, 6, 7 | HTTP, DNS, TLS, SSH, SMTP |
| Transport | 4 | TCP, UDP, QUIC (over UDP) |
| Internet | 3 | IP, ICMP |
| Link (network access) | 1, 2 | Ethernet, Wi-Fi, ARP |

The difference is mostly about where session and presentation work happens. In TCP/IP, the application does its own encoding, encryption and session handling. That is why HTTP has cookies for sessions and TLS is a library your program calls, not a separate layer in the operating system.

> **Tip:** If an interviewer asks "OSI or TCP/IP?", say that OSI is the vocabulary and teaching model, and TCP/IP is the implementation. Then map one to the other.

## Encapsulation: wrapping data on the way down

When your browser sends `GET /index.html`, each layer adds its own header in front of what it received from the layer above. This is **encapsulation**. On the receiving side, each layer strips its header and hands the rest up. That is **decapsulation**.

```flow
title: Encapsulation as a request goes down the stack
HTTP request -> TCP segment: add TCP header (ports, seq, ack)
TCP segment -> IP packet: add IP header (source and destination IP)
IP packet -> Ethernet frame: add MAC header and checksum trailer
Ethernet frame -> Bits on the wire: NIC turns the frame into signals
note: The receiver runs the same steps in reverse, peeling one header per layer.
```

Here is what a small HTTPS request might look like with real sizes:

| Piece | Size | What it carries |
|-------|------|-----------------|
| Ethernet header | 14 bytes | Destination MAC, source MAC, EtherType (0x0800 for IPv4) |
| IPv4 header | 20 bytes (no options) | Version, TTL, protocol (6 = TCP), source and destination IP |
| TCP header | 20 bytes (no options) | Source port, destination port 443, sequence and ack numbers, flags |
| TLS record | 5-byte header plus encrypted data | The encrypted HTTP request |
| Ethernet trailer | 4 bytes | Frame check sequence (CRC) |

Two consequences of encapsulation come up often:

- **MTU.** Ethernet carries at most 1,500 bytes of payload per frame (the maximum transmission unit). Subtract 20 bytes of IP and 20 bytes of TCP and you get the classic **MSS** (maximum segment size) of 1,460 bytes. Larger data is split into many segments.
- **Overhead.** Headers cost bandwidth. A 1-byte keystroke over SSH still sends a full set of headers, which is why protocols batch small writes.

## Following one packet across two routers

Say your laptop (192.168.1.10) loads a page from a server at 203.0.113.5. Your home router is the default gateway. Watch which addresses change.

```seq
title: One packet, three links
actors: Laptop, Home router, ISP router, Server
note: Source IP 192.168.1.10 (rewritten by NAT later), destination IP 203.0.113.5 throughout.
Laptop -> Home router: frame to router MAC, IP dst 203.0.113.5
note: The laptop knows the server is not on its subnet, so it sends the frame to the gateway's MAC address (found with ARP).
Home router -> ISP router: new frame, new MACs, same IP dst
note: The router strips the old frame, decrements TTL, applies NAT, and builds a new frame for the next link.
ISP router -> Server: new frame again, same IP dst
note: Each hop repeats this. Only IP addresses carry end-to-end meaning.
Server --> Laptop: reply travels back the same way
```

The rule to remember: **MAC addresses are hop-by-hop, IP addresses are end-to-end** (NAT is the well-known exception that rewrites the IP and port at the edge of a private network).

## Devices and the layer they work at

A device "works at layer N" when it reads headers up to layer N to make its decision.

| Device | Layer | What it looks at | What it does |
|--------|-------|------------------|--------------|
| Hub / repeater | 1 | Nothing, only signals | Copies bits to every port. One collision domain. Mostly obsolete. |
| Switch (bridge) | 2 | Destination MAC | Learns which MAC lives on which port, forwards only there. Each port is its own collision domain. |
| Router | 3 | Destination IP | Picks the next hop using its routing table (longest prefix match). Separates broadcast domains. |
| Layer 3 switch | 2 and 3 | MAC and IP | A switch that can also route between VLANs in hardware. |
| Firewall | 3 and 4 (often 7) | IPs, ports, connection state | Allows or drops traffic by rules. Next-generation firewalls inspect applications too. |
| L4 load balancer | 4 | IP and port | Spreads TCP or UDP connections across servers without reading the payload. |
| L7 load balancer / reverse proxy | 7 | HTTP method, path, headers, cookies | Routes `/api` to one pool and `/images` to another, terminates TLS. |
| NIC | 1 and 2 | MAC | Turns frames into signals and back. |

### How a switch learns

A switch starts with an empty MAC table. When a frame arrives on port 3 from MAC `aa:bb:...`, it records "aa:bb lives on port 3". If it does not yet know where the destination MAC lives, it **floods** the frame to all other ports. Once the destination replies, it learns that port too. After a few frames, traffic goes only where it needs to.

### Collision domains and broadcast domains

- A **collision domain** is the set of devices whose signals can collide. A hub puts everything in one; a switch gives each port its own.
- A **broadcast domain** is the set of devices that receive a layer 2 broadcast (destination MAC `ff:ff:ff:ff:ff:ff`), like an ARP request. Switches forward broadcasts; routers stop them. VLANs split one physical switch into several broadcast domains.

> **Common mistake:** Saying "a switch works with IP addresses". A plain switch never reads the IP header. If it routes between VLANs it is a layer 3 switch, which is really a router built into a switch.

## Seeing the layers yourself

You can watch every layer on your own machine.

```bash
ip addr show
ip route show
ip neigh show
traceroute example.com
sudo tcpdump -i any -n port 443 -c 5
```

`ip addr` shows your layer 2 MAC (`link/ether`) and layer 3 IP. `ip route` shows your default gateway. `ip neigh` shows the ARP cache that maps neighbour IPs to MACs. `traceroute` lists each router hop by sending packets with increasing TTL. `tcpdump` prints real packets; open the same capture in Wireshark and you will see Ethernet, IP, TCP and TLS headers nested exactly as described above. On Windows, use `ipconfig /all`, `route print`, `arp -a` and `tracert`.

## Interview questions

**Q:** Name the OSI layers and give one protocol for each.

Physical (copper, fibre, radio), data link (Ethernet, Wi-Fi), network (IP, ICMP), transport (TCP, UDP), session (RPC session handling), presentation (encoding such as UTF-8, often TLS), application (HTTP, DNS, SMTP). Mention that real stacks follow the four-layer TCP/IP model and fold 5 to 7 into the application.

**Q:** What is encapsulation?

As data moves down the stack, each layer adds its own header (and Ethernet adds a trailer) around the data from the layer above. The receiver removes the headers in reverse order. The result is that each layer only reads its own header and treats the rest as opaque payload.

**Q:** What is the difference between a switch and a router?

A switch forwards frames inside one network using MAC addresses and a learned MAC table. A router connects different networks and forwards packets by destination IP using a routing table. A router also separates broadcast domains, while a switch forwards broadcasts to all its ports in the same VLAN.

**Q:** Do MAC addresses or IP addresses change as a packet crosses the internet?

The MAC addresses change at every hop, because each router builds a new frame for the next link. The source and destination IP stay the same end to end, except where NAT rewrites them at a private network's edge.

**Q:** At which layer does a load balancer work?

It depends on the type. An L4 load balancer decides using IP addresses and ports and forwards whole connections. An L7 load balancer understands HTTP, so it can route by path, header or cookie and usually terminates TLS.

**Q:** Why is the TCP MSS usually 1,460 bytes?

Ethernet's MTU is 1,500 bytes of payload. Taking away a 20-byte IPv4 header and a 20-byte TCP header leaves 1,460 bytes for data. With IPv6 (40-byte header) or TCP options the MSS is smaller.

**Q:** Where does TLS sit?

Above TCP and below the application protocol. In OSI terms it is usually placed at the presentation layer; in TCP/IP terms it is part of the application layer. Saying "it sits between transport and application" is a good, honest answer.

## Further reading

- [OSI model on Wikipedia](https://en.wikipedia.org/wiki/OSI_model)
- [Internet protocol suite on Wikipedia](https://en.wikipedia.org/wiki/Internet_protocol_suite)
- [Cloudflare Learning Center: What is the network layer?](https://www.cloudflare.com/learning/network-layer/what-is-the-network-layer/)
- [High Performance Browser Networking (free online book)](https://hpbn.co/)
