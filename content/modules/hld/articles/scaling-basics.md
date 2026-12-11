---
title: Scaling basics - load balancers, stateless services and CDNs
summary: How a web service grows from one server to many, using vertical and horizontal scaling, stateless app servers, load balancers, reverse proxies and CDNs.
level: beginner
minutes: 13
---
Every large system started as one server running one app and one database. This article follows that server as traffic grows. By the end you will know when to buy a bigger machine and when to add more machines, why app servers should be stateless, how a load balancer picks a server, what a reverse proxy adds, and how a CDN takes most of the load off your servers before it even reaches them.

## Starting point: one box

Picture a small college project that becomes popular. One virtual machine runs the web app and the database together. It works fine at 50 requests per second. At 500 the CPU sits at 100 percent and pages take seconds to load.

You have two ways out.

## Vertical vs horizontal scaling

**Vertical scaling (scale up)** means a bigger machine: more CPU cores, more RAM, faster disks. It needs no code changes, which is why it is usually the first step. Its limits:

- There is a ceiling. The biggest machine a cloud provider sells is large but finite, and price grows faster than capacity near the top.
- It is still one machine. If it dies, the whole service is down.
- Upgrading often means a restart, so some downtime.

**Horizontal scaling (scale out)** means more machines of the same size, sharing the work. In principle there is no ceiling: need double the capacity, add double the servers. One machine failing only removes a slice of capacity. The cost is complexity: you need something to spread traffic, and the servers must not depend on local state.

| | Vertical | Horizontal |
|---|---|---|
| How | Bigger machine | More machines |
| Code changes | None | App must be stateless; need a load balancer |
| Limit | Largest available machine | Practically none for stateless tiers |
| Failure | Single point of failure | Survives losing some machines |
| Good for | Early stage, databases that are hard to split | Web and API servers, workers |

In practice you use both. Databases are often scaled up first because splitting them is hard (see the articles on databases at scale and partitioning). App servers are scaled out because it is easy, once they are stateless.

The first concrete step is to split the single box: run the database on its own machine so the app and the database stop fighting for CPU and memory, and each can be sized separately.

## Stateless services

Suppose your app stores the logged-in user's session in the server's memory. You add a second server behind a load balancer. A user logs in on server A. Their next request goes to server B, which has never heard of them, and they are logged out. That is the problem with **state** on app servers.

A **stateless** service keeps nothing between requests that another instance would need. Every request carries what it needs (a session ID cookie or a token), and any shared state lives in a shared store:

- Sessions go to Redis or the database, keyed by session ID.
- Uploaded files go to object storage such as Amazon S3, not to the server's local disk.
- Caches that must be shared go to a shared cache cluster.

Once app servers are stateless, they are interchangeable. You can add ten during a sale, remove them after, and replace a crashed one without anyone noticing.

> **Tip:** In interviews, say "the app tier is stateless, so we scale it horizontally behind a load balancer" early. It removes a whole class of follow-up problems.

## Load balancers

A **load balancer** sits in front of a group of servers and spreads incoming requests across them. Clients only know the load balancer's address.

```flow
title: A horizontally scaled web tier
Users -> DNS: resolve api.example.com
Users -> Load balancer: HTTPS request
Load balancer -> App server 1: route
Load balancer -> App server 2: route
Load balancer -> App server 3: route
App server 1 -> Database
App server 2 -> Database
App server 3 -> Database
App server 2 -> Session store: look up session
note: Any app server can handle any request because sessions live in a shared store.
```

### What a load balancer does

- **Distributes requests** using an algorithm (below).
- **Health checks** each server, for example by calling `/health` every few seconds, and stops sending traffic to servers that fail.
- **Terminates TLS** in many setups, so app servers handle plain HTTP inside the private network.
- **Hides the fleet**, so you can add, remove or deploy servers without clients noticing.

The load balancer itself must not become a single point of failure. Managed cloud load balancers are run redundantly by the provider; self-hosted ones are usually run as a pair, with a floating IP that moves to the standby if the active one fails.

### Layer 4 vs layer 7

A **layer 4** load balancer works with TCP or UDP connections. It sees IP addresses and ports, not HTTP. It is very fast but cannot route by URL.

A **layer 7** load balancer understands HTTP. It can route `/api/*` to API servers and `/images/*` to image servers, add headers, retry failed requests and do sticky sessions by cookie. It does more work per request.

### Balancing algorithms

- **Round robin**: server 1, 2, 3, 1, 2, 3. Simple and fair when servers are equal and requests cost about the same.
- **Weighted round robin**: a server with weight 2 gets twice as many requests. Useful when machines differ in size.
- **Least connections**: send to the server with the fewest open connections. Better when some requests are long (uploads, slow reports).
- **Least response time**: prefer the server answering fastest. Needs the balancer to track latency.
- **IP hash**: hash the client IP to pick a server, so the same client usually lands on the same server. A crude form of stickiness.
- **Consistent hashing**: used when servers hold data or caches and you want few keys to move when servers change (see the consistent hashing article).

Here are the two most common ones in code. Each picks a server for the next request.

```python
class RoundRobin:
    def __init__(self, servers):
        self.servers = servers
        self.i = 0

    def pick(self):
        server = self.servers[self.i % len(self.servers)]
        self.i += 1
        return server


def least_connections(active):  # active: dict server -> open connections
    return min(active, key=active.get)
```

```cpp
#include <map>
#include <string>
#include <vector>

class RoundRobin {
    std::vector<std::string> servers;
    size_t i = 0;
public:
    explicit RoundRobin(std::vector<std::string> s) : servers(std::move(s)) {}
    std::string pick() { return servers[i++ % servers.size()]; }
};

std::string leastConnections(const std::map<std::string, int>& active) {
    auto best = active.begin();
    for (auto it = active.begin(); it != active.end(); ++it)
        if (it->second < best->second) best = it;
    return best->first;
}
```

```java
import java.util.*;

class RoundRobin {
    private final List<String> servers;
    private int i = 0;
    RoundRobin(List<String> servers) { this.servers = servers; }
    String pick() { return servers.get(i++ % servers.size()); }
}

class Balancers {
    static String leastConnections(Map<String, Integer> active) {
        return Collections.min(active.entrySet(), Map.Entry.comparingByValue()).getKey();
    }
}
```

```javascript
class RoundRobin {
  constructor(servers) { this.servers = servers; this.i = 0; }
  pick() { return this.servers[this.i++ % this.servers.length]; }
}

function leastConnections(active) { // active: Map server -> open connections
  let best = null;
  for (const [server, n] of active) if (best === null || n < active.get(best)) best = server;
  return best;
}
```

Real balancers add health checks, weights and thread safety on top, but the core idea is this small.

### Sticky sessions

A sticky session pins a user to one server, usually with a cookie the balancer sets. It lets a stateful app work behind a balancer, but it weakens the benefits: load becomes uneven, and if that server dies the user's state is lost anyway. Prefer making the app stateless; use stickiness only when you cannot, for example to keep a WebSocket connection's follow-up requests on the same server.

## Reverse proxies

A **reverse proxy** is a server that sits in front of your app servers and handles requests on their behalf. Nginx, HAProxy and Envoy are common examples. A load balancer is one job a reverse proxy can do, but there are others:

- TLS termination and HTTP/2 or HTTP/3 support.
- Compression (gzip, brotli) of responses.
- Serving static files directly, without touching the app.
- Caching responses.
- Rate limiting and blocking bad traffic.
- Adding security headers in one place.

The difference from a **forward proxy**: a forward proxy acts for clients (a company proxy that employees' browsers go through), while a reverse proxy acts for servers. Clients talking to a reverse proxy think it is the server.

Even with one app server, a reverse proxy is useful. With many, it usually also load balances.

## CDNs

Your servers are in Mumbai. A user in Chennai is a few tens of milliseconds away; a user in New York is about 200 ms away for every round trip, and a web page needs many. A **content delivery network (CDN)** is a set of servers spread around the world, called edge locations or points of presence, that keep copies of your content close to users.

```flow
title: A static file served through a CDN
User in Delhi -> Nearest edge: GET /logo.png
Nearest edge -> Origin server: cache miss, fetch once
Origin server -> Nearest edge: logo.png + Cache-Control
Nearest edge -> User in Delhi: served from the edge
note: The next user near that edge gets the file straight from the edge; the origin is not touched.
```

How it works with a **pull CDN** (the common kind): your domain points at the CDN. The first request for a file at an edge is a miss, so the edge fetches it from your server (the **origin**) and keeps it for as long as the `Cache-Control` header allows. Later requests at that edge are hits. A **push CDN** works the other way: you upload files to the CDN ahead of time, which suits large files that change rarely.

What CDNs are good for:

- Static assets: images, CSS, JavaScript, fonts, videos. This is the classic use.
- Cutting origin load dramatically. A popular image may be requested millions of times but fetched from the origin a few hundred times.
- Absorbing traffic spikes and many denial-of-service attacks.
- Increasingly, caching some API responses and running small pieces of code at the edge.

The hard part is **invalidation**. If you change `logo.png`, edges may serve the old one until it expires. The standard fix is versioned file names: `logo.3f9a2c.png`. A new version gets a new URL, so you can cache files for a year and never purge.

> **Common mistake:** Putting user-specific or private responses on a shared CDN cache without `Cache-Control: private`. One user could see another's data.

## Putting it together

A typical first scaled design reads, from the outside in: DNS points users to a CDN for static files and to a load balancer for API calls; the load balancer spreads requests over stateless app servers; the app servers share a session store, a cache and a database (scaled up first, then given read replicas). Each later article adds one more piece to this picture.

## Interview questions

**Q:** What is the difference between vertical and horizontal scaling?

Vertical scaling makes one machine bigger, which is simple but has a hardware ceiling and stays a single point of failure. Horizontal scaling adds more machines and spreads load across them, which scales further and survives failures but needs a load balancer and stateless servers. Most systems scale the app tier horizontally and the database vertically first.

**Q:** Why should app servers be stateless?

So any server can handle any request, which makes adding, removing and replacing servers trivial. State such as sessions and uploads moves to shared stores like Redis and object storage. Without this you need sticky sessions, which unbalance load and lose state when a server dies.

**Q:** When would you choose least connections over round robin?

When requests vary a lot in duration, for example uploads, long polling or heavy reports. Round robin would keep sending new requests to a server busy with slow ones, while least connections sends them to the server with the least work in flight. For short, uniform requests, round robin is simpler and fine.

**Q:** What is the difference between an L4 and an L7 load balancer?

An L4 balancer works on TCP or UDP connections using IPs and ports, which makes it fast but blind to HTTP. An L7 balancer reads HTTP, so it can route by path or header, retry requests and use cookies for stickiness, at a higher cost per request. Many systems use L4 at the edge and L7 closer to the services.

**Q:** How is a reverse proxy different from a load balancer?

A reverse proxy is any server that accepts requests on behalf of backend servers; load balancing is one of its jobs. It can also terminate TLS, compress, cache, serve static files and rate limit. So every load balancer in front of web servers is a kind of reverse proxy, but a reverse proxy in front of a single server is not balancing anything.

**Q:** How do you update a file that a CDN has cached for a year?

Do not update it in place. Publish it under a new versioned name, such as one containing a content hash, and update the HTML to point to the new name. The old file can stay cached harmlessly, and users get the new one immediately. Purging the CDN is a fallback for mistakes.

## Further reading

- [What is a CDN? (Cloudflare Learning Center)](https://www.cloudflare.com/learning/cdn/what-is-a-cdn/)
- [What is load balancing? (Cloudflare Learning Center)](https://www.cloudflare.com/learning/performance/what-is-load-balancing/)
- [Using nginx as an HTTP load balancer (nginx docs)](https://nginx.org/en/docs/http/load_balancing.html)
- [The System Design Primer (GitHub)](https://github.com/donnemartin/system-design-primer)
