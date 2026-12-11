---
title: IP addressing, subnetting, NAT, ARP and DHCP
summary: Read IPv4 addresses and CIDR prefixes, subnet a network by hand, and explain how NAT, ARP, DHCP and IPv6 fit into everyday networking.
level: beginner
minutes: 15
---
Subnetting questions show up in campus placement tests, networking interviews and cloud roles (every VPC asks you for a CIDR block). After this article you will be able to work out a subnet's network address, broadcast address and host range in your head, split a network into smaller ones, and explain how a laptop gets an address, finds its router and reaches the internet through NAT.

## What an IPv4 address really is

An IPv4 address is a 32-bit number. We write it as four bytes in decimal, separated by dots, because `11000000101010000000101001001101` is hard to read. That binary number is `192.168.10.77`.

Every address has two parts:

- a **network part** that says which network the host is on, and
- a **host part** that says which machine on that network.

Where the split happens is given by the **prefix length**, written after a slash. In `192.168.10.77/26`, the first 26 bits are the network and the last 6 bits are the host. This notation is **CIDR** (Classless Inter-Domain Routing).

The same split can be written as a **subnet mask**: 26 one-bits followed by 6 zero-bits, which is `255.255.255.192`.

| Prefix | Mask | Addresses | Usable hosts |
|--------|------|-----------|--------------|
| /8 | 255.0.0.0 | 16,777,216 | 16,777,214 |
| /16 | 255.255.0.0 | 65,536 | 65,534 |
| /24 | 255.255.255.0 | 256 | 254 |
| /25 | 255.255.255.128 | 128 | 126 |
| /26 | 255.255.255.192 | 64 | 62 |
| /27 | 255.255.255.224 | 32 | 30 |
| /28 | 255.255.255.240 | 16 | 14 |
| /30 | 255.255.255.252 | 4 | 2 |
| /32 | 255.255.255.255 | 1 | 1 (a single host) |

Why "usable hosts" is two less: in a normal subnet the all-zeros host part is the **network address** and the all-ones host part is the **broadcast address**. Neither is given to a machine. (A /31 is a special case for point-to-point links where both addresses are usable, and cloud providers often reserve a few more addresses per subnet. AWS, for example, reserves five per subnet; check your provider's docs.)

### Classes, briefly

Before CIDR (1993), addresses were split into fixed classes: class A (first octet 1 to 126, /8), B (128 to 191, /16) and C (192 to 223, /24). This wasted huge blocks, so CIDR replaced it. You still hear "class C network" meaning a /24, but routing today ignores classes.

### Special ranges to know

| Range | Use |
|-------|-----|
| 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 | Private addresses (RFC 1918), not routed on the internet |
| 127.0.0.0/8 | Loopback (`127.0.0.1` is "this machine") |
| 169.254.0.0/16 | Link-local; a host picks one when DHCP fails |
| 100.64.0.0/10 | Carrier-grade NAT, used inside ISP networks |
| 0.0.0.0 | "This host" or "any address" when a server binds |
| 255.255.255.255 | Limited broadcast on the local network |

## Subnetting by hand

The trick is the **block size**: 256 minus the mask value in the "interesting" octet (the one where the mask is neither 255 nor 0). Subnets start at multiples of the block size.

### Example 1: find the subnet of 192.168.10.77/26

1. /26 means the mask is `255.255.255.192`. The interesting octet is the fourth.
2. Block size = 256 − 192 = 64. Subnets start at 0, 64, 128, 192.
3. 77 falls in the block starting at 64.
4. Network address `192.168.10.64`, broadcast `192.168.10.127` (one less than the next block), usable hosts `.65` to `.126`, which is 62 hosts.

### Example 2: split 10.0.0.0/24 into four equal subnets

Four subnets need 2 extra network bits (2² = 4), so the prefix becomes /26 with block size 64:

- 10.0.0.0/26 (hosts .1 to .62)
- 10.0.0.64/26 (hosts .65 to .126)
- 10.0.0.128/26 (hosts .129 to .190)
- 10.0.0.192/26 (hosts .193 to .254)

### Example 3: variable-length subnets (VLSM)

You own 192.168.1.0/24 and need subnets for 100, 50 and 20 hosts. Always allocate the biggest first, so blocks stay aligned.

| Need | Smallest fit | Subnet | Usable range |
|------|--------------|--------|--------------|
| 100 hosts | /25 (126 usable) | 192.168.1.0/25 | .1 to .126 |
| 50 hosts | /26 (62 usable) | 192.168.1.128/26 | .129 to .190 |
| 20 hosts | /27 (30 usable) | 192.168.1.192/27 | .193 to .222 |
| spare | /27 | 192.168.1.224/27 | free for later |

### Example 4: are two hosts on the same subnet?

Are `172.16.5.10/20` and `172.16.18.3/20` neighbours? /20 has mask `255.255.240.0`, so the interesting octet is the third and the block size is 16. Third octet 5 is in block 0 to 15 (network `172.16.0.0/20`). Third octet 18 is in block 16 to 31 (network `172.16.16.0/20`). Different subnets, so traffic between them must go through a router.

> **Tip:** In an exam, write the powers of two (128, 64, 32, 16, 8, 4, 2, 1) and the mask values (128, 192, 224, 240, 248, 252, 254, 255) at the top of your sheet. Every subnetting question becomes a lookup.

### The same calculation in code

A computer does exactly what you did: AND the address with the mask to get the network, OR with the inverted mask to get the broadcast.

```python
def parse(ip):
    x = 0
    for part in ip.split("."):
        x = (x << 8) | int(part)
    return x

def show(x):
    return ".".join(str((x >> s) & 255) for s in (24, 16, 8, 0))

addr = parse("192.168.10.77")
prefix = 26
mask = (0xFFFFFFFF << (32 - prefix)) & 0xFFFFFFFF
network = addr & mask
broadcast = network | (~mask & 0xFFFFFFFF)
size = 1 << (32 - prefix)
usable = size if prefix >= 31 else size - 2
print(f"mask {show(mask)} network {show(network)} broadcast {show(broadcast)} usable {usable}")
```

```cpp
#include <cstdint>
#include <cstdio>
#include <string>

uint32_t parse(const std::string& ip) {
    unsigned a, b, c, d;
    std::sscanf(ip.c_str(), "%u.%u.%u.%u", &a, &b, &c, &d);
    return (a << 24) | (b << 16) | (c << 8) | d;
}

std::string show(uint32_t x) {
    return std::to_string(x >> 24) + "." + std::to_string((x >> 16) & 255) + "." +
           std::to_string((x >> 8) & 255) + "." + std::to_string(x & 255);
}

int main() {
    uint32_t addr = parse("192.168.10.77");
    int prefix = 26;
    uint32_t mask = prefix == 0 ? 0 : 0xFFFFFFFFu << (32 - prefix);
    uint32_t network = addr & mask;
    uint32_t broadcast = network | ~mask;
    unsigned long long size = 1ull << (32 - prefix);
    unsigned long long usable = prefix >= 31 ? size : size - 2;
    std::printf("mask %s network %s broadcast %s usable %llu\n", show(mask).c_str(),
                show(network).c_str(), show(broadcast).c_str(), usable);
}
```

```java
public class Subnet {
    static long parse(String ip) {
        long x = 0;
        for (String part : ip.split("\\.")) x = (x << 8) | Integer.parseInt(part);
        return x;
    }

    static String show(long x) {
        return (x >> 24 & 255) + "." + (x >> 16 & 255) + "." + (x >> 8 & 255) + "." + (x & 255);
    }

    public static void main(String[] args) {
        long addr = parse("192.168.10.77");
        int prefix = 26;
        long mask = prefix == 0 ? 0 : (0xFFFFFFFFL << (32 - prefix)) & 0xFFFFFFFFL;
        long network = addr & mask;
        long broadcast = network | (~mask & 0xFFFFFFFFL);
        long size = 1L << (32 - prefix);
        long usable = prefix >= 31 ? size : size - 2;
        System.out.printf("mask %s network %s broadcast %s usable %d%n",
                show(mask), show(network), show(broadcast), usable);
    }
}
```

```javascript
const parse = (ip) => ip.split(".").reduce((x, part) => ((x << 8) | Number(part)) >>> 0, 0);
const show = (x) => [x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255].join(".");

const addr = parse("192.168.10.77");
const prefix = 26;
const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
const network = (addr & mask) >>> 0;
const broadcast = (network | ~mask) >>> 0;
const size = 2 ** (32 - prefix);
const usable = prefix >= 31 ? size : size - 2;
console.log(`mask ${show(mask)} network ${show(network)} broadcast ${show(broadcast)} usable ${usable}`);
```

All four print `mask 255.255.255.192 network 192.168.10.64 broadcast 192.168.10.127 usable 62`. In real Python code, use the standard `ipaddress` module instead (`ipaddress.ip_network("192.168.10.77/26", strict=False)`).

## How a router uses prefixes: longest prefix match

A router's table might contain `10.0.0.0/8 via A`, `10.1.0.0/16 via B` and `0.0.0.0/0 via C` (the default route). A packet for `10.1.2.3` matches all three. The router picks the **most specific** match, the longest prefix, so it goes via B. A packet for `8.8.8.8` only matches the default route and goes via C. This is how one table can describe the whole internet.

## ARP: from IP address to MAC address

Your laptop wants to send a packet to its gateway, `192.168.1.1`. IP tells it *who*, but Ethernet needs a MAC address to build the frame. ARP (Address Resolution Protocol) fills the gap.

```seq
title: ARP finds the gateway's MAC address
actors: Laptop, Switch, Router, Printer
Laptop -> Switch: broadcast "Who has 192.168.1.1? Tell 192.168.1.10"
note: Destination MAC is ff:ff:ff:ff:ff:ff, so the switch floods it to every port.
Switch -> Router: broadcast copy
Switch -> Printer: broadcast copy (ignored, not its IP)
Router --> Laptop: unicast "192.168.1.1 is at 3c:84:6a:..."
Laptop -> Laptop: store in ARP cache for a few minutes
note: Later frames go straight to the router's MAC with no broadcast.
```

ARP has no authentication, so any machine on the LAN can answer falsely. That is **ARP spoofing**, a classic way to put an attacker in the middle on public Wi-Fi. Switch features like dynamic ARP inspection and, above all, encryption (TLS) limit the damage. IPv6 replaces ARP with the Neighbor Discovery Protocol.

## DHCP: how a machine gets its address

When you join a Wi-Fi network you do not type an IP address. DHCP (Dynamic Host Configuration Protocol) hands one out using four messages, remembered as **DORA**. The client uses UDP port 68 and the server UDP port 67.

```seq
title: DHCP DORA
actors: Laptop, DHCP server
Laptop -> DHCP server: DISCOVER (broadcast from 0.0.0.0)
note: The laptop has no address yet, so it broadcasts to 255.255.255.255.
DHCP server --> Laptop: OFFER 192.168.1.10, lease 24h
Laptop -> DHCP server: REQUEST 192.168.1.10
note: Sent as a broadcast so any other DHCP servers know their offers were declined.
DHCP server --> Laptop: ACK with mask, gateway, DNS servers
note: The client renews the lease halfway through (T1) so the address stays stable.
```

The ACK carries more than an address: the subnet mask, the default gateway, the DNS servers and the lease time. In a large office, a **DHCP relay** on each router forwards these broadcasts to a central server.

## NAT: many devices, one public address

There are only about 4.3 billion IPv4 addresses, far fewer than devices. Your home has one public IPv4 address from the ISP (or not even that, if the ISP uses carrier-grade NAT), yet ten devices browse at once. **NAT** (Network Address Translation), more precisely **PAT** or NAT overload, rewrites the private source address and port to the router's public address and a free port, and remembers the mapping.

```seq
title: NAT rewrites source address and port
actors: Laptop, Home router, Server
Laptop -> Home router: src 192.168.1.10:51000 dst 203.0.113.5:443
Home router -> Home router: add mapping 40001 to 192.168.1.10:51000
Home router -> Server: src 198.51.100.7:40001 dst 203.0.113.5:443
Server --> Home router: src 203.0.113.5:443 dst 198.51.100.7:40001
Home router --> Laptop: rewritten back to dst 192.168.1.10:51000
```

Two side effects matter in practice. First, outsiders cannot start a connection to a device behind NAT unless you set up **port forwarding**, which is why peer-to-peer apps and video calls need tricks like STUN and TURN. Second, NAT is not a firewall, although it often behaves a bit like one.

## IPv6 basics

IPv6 fixes address exhaustion with 128-bit addresses, written as eight groups of four hex digits: `2001:0db8:0000:0000:0000:0000:0000:0001`. Two shortening rules apply: drop leading zeros in a group, and replace **one** run of all-zero groups with `::`. That address becomes `2001:db8::1`.

| Feature | IPv4 | IPv6 |
|---------|------|------|
| Address size | 32 bits | 128 bits |
| Header | 20 to 60 bytes, has a checksum | Fixed 40 bytes, no checksum, extension headers |
| Address discovery | ARP | Neighbor Discovery (ICMPv6) |
| Auto configuration | DHCP | SLAAC or DHCPv6 |
| Broadcast | Yes | No; multicast instead |
| Loopback | 127.0.0.1 | ::1 |
| Fragmentation by routers | Allowed | Only the sender fragments |

A typical LAN gets a /64, so every device can have a globally routable address and NAT is not needed. Addresses starting with `fe80::` are link-local. Most networks today run **dual stack**: both IPv4 and IPv6, and clients try IPv6 first with a fast fallback (the "Happy Eyeballs" algorithm).

> **Common mistake:** Using `::` twice in one address, like `2001::1::5`. It is ambiguous because you cannot tell how many zero groups each `::` hides, so it is invalid.

## Interview questions

**Q:** How many usable hosts does a /27 have, and why?

A /27 leaves 5 host bits, so 2⁵ = 32 addresses. Two are reserved: the network address (host bits all zero) and the broadcast address (all ones). That leaves 30 usable hosts.

**Q:** Given 10.20.30.200/28, what is the network and broadcast address?

/28 has block size 16 in the last octet. 200 falls in the block 192 to 207. So the network is 10.20.30.192, the broadcast is 10.20.30.207 and hosts are .193 to .206.

**Q:** What is the difference between public and private IP addresses?

Private addresses (10/8, 172.16/12, 192.168/16) are reusable inside any organisation and are not routed on the internet. Public addresses are globally unique. Devices with private addresses reach the internet through NAT.

**Q:** Explain ARP and one attack on it.

ARP maps an IP address to a MAC address on the local network by broadcasting a request and receiving a unicast reply, which is then cached. Because replies are not authenticated, an attacker can send fake replies (ARP spoofing) and redirect traffic through their machine. Encryption such as TLS and switch protections like dynamic ARP inspection reduce the risk.

**Q:** Walk through DHCP.

The client broadcasts DISCOVER, a server replies with OFFER, the client broadcasts REQUEST for the offered address, and the server confirms with ACK including mask, gateway, DNS servers and lease time. The client renews before the lease expires.

**Q:** What is NAT and why is it used?

NAT rewrites addresses at the boundary of a private network. Port address translation lets many private hosts share one public IPv4 address by mapping each connection to a different public port. It exists mainly because IPv4 addresses ran out, and it complicates inbound and peer-to-peer connections.

**Q:** How is IPv6 different from IPv4, beyond address length?

IPv6 has a fixed 40-byte header with no checksum, no broadcast (multicast is used), Neighbor Discovery instead of ARP, stateless auto configuration (SLAAC), and only the sender fragments packets. The large address space removes the need for NAT in most designs.

**Q:** What is longest prefix match?

When several routing entries match a destination, the router uses the one with the longest prefix, because it is the most specific. The default route 0.0.0.0/0 matches everything and is used only when nothing more specific does.

## Further reading

- [Classless Inter-Domain Routing on Wikipedia](https://en.wikipedia.org/wiki/Classless_Inter-Domain_Routing)
- [RFC 1918: Address Allocation for Private Internets](https://www.rfc-editor.org/rfc/rfc1918)
- [Python ipaddress module documentation](https://docs.python.org/3/library/ipaddress.html)
- [IPv6 on Wikipedia](https://en.wikipedia.org/wiki/IPv6)
