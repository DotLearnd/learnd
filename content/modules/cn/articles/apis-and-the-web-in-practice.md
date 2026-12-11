---
title: APIs and the web in practice, REST, real-time, CORS, caching and load balancing
summary: How real web systems talk, designing REST APIs, choosing between polling, long polling, SSE and WebSockets, why CORS errors happen, how caching headers and CDNs work, and L4 versus L7 load balancers.
level: intermediate
minutes: 16
---
Knowing HTTP is the start. Building and debugging real applications means knowing the patterns on top of it: how to shape a REST API, how to push live updates to a browser, why your frontend gets a CORS error, how to make pages fast with caching and CDNs, and what a load balancer does with your traffic. After this article you will be able to make and defend these choices in a backend, frontend or system design interview.

## REST: resources and verbs

REST is a style, not a protocol. The core ideas: everything the API exposes is a **resource** with a URL, you act on it with **HTTP methods**, and each request carries everything the server needs (it is **stateless**, so any server instance can answer it).

| Action | Request | Success response |
|--------|---------|------------------|
| List orders | `GET /orders?status=paid&limit=20` | 200 with a page of orders |
| Read one | `GET /orders/1042` | 200, or 404 if missing |
| Create | `POST /orders` with JSON body | 201 with `Location: /orders/1043` |
| Replace | `PUT /orders/1042` | 200 or 204 |
| Update part | `PATCH /orders/1042` | 200 |
| Delete | `DELETE /orders/1042` | 204 |
| Nested | `GET /users/7/orders` | 200 |

Good habits that interviewers notice:

- **Nouns in paths, verbs in methods.** `POST /orders`, not `POST /createOrder`.
- **Use status codes honestly.** Do not return 200 with `{"error": "not found"}`.
- **Paginate lists.** Offset pagination (`?page=3`) is simple but slow and unstable on large, changing tables. Cursor pagination (`?after=1042`) uses the last seen key and stays fast.
- **Version the API** (`/v1/orders` or a header) so old mobile apps keep working.
- **Make retries safe.** For POST, accept an `Idempotency-Key` header and return the stored result if the same key arrives again. Payment APIs rely on this.

```http
POST /v1/orders HTTP/1.1
Host: api.shop.example
Content-Type: application/json
Authorization: Bearer eyJhbGciOi...
Idempotency-Key: 6f1c2a9e-3b7d-4c55-9a51-0d2f5e7b8c11

{"items": [{"sku": "BOOK-42", "qty": 1}]}
```

Two alternatives you should be able to name: **GraphQL** lets the client ask for exactly the fields it needs in one request (handy for mobile screens that combine many resources), and **gRPC** uses HTTP/2 with compact binary Protocol Buffers, popular for service-to-service calls.

## Getting live updates to the browser

HTTP is request and response: the server cannot speak first. For a chat app, live cricket scores or an order-status screen, you need a way around that. There are four common options.

### Short polling

The client asks every few seconds: "anything new?" It is trivial to build and works everywhere, but most responses are empty, and updates arrive up to one interval late.

### Long polling

The client asks, and the server **holds the request open** until it has something to say or a timeout (say 30 seconds) passes. The client immediately asks again.

```seq
title: Long polling
actors: Browser, Server
Browser -> Server: GET /updates?since=41
Server -> Server: wait until there is news (up to 30 s)
Server --> Browser: 200 [event 42]
Browser -> Server: GET /updates?since=42
note: The client re-asks immediately, so there is nearly always one request waiting at the server.
Server --> Browser: 204 (timeout, nothing new)
Browser -> Server: GET /updates?since=42
```

Updates arrive almost instantly, and it uses plain HTTP, so it passes through every proxy. The cost is a new request per event and many held connections on the server.

### Server-Sent Events (SSE)

One long-lived HTTP response that the server keeps writing to, with the content type `text/event-stream`. Each event is a few text lines. The browser's `EventSource` API reconnects automatically and can resume using the last event ID.

```javascript
const source = new EventSource("/orders/1042/status");
source.onmessage = (event) => {
  const update = JSON.parse(event.data);
  document.querySelector("#status").textContent = update.status;
};
source.onerror = () => console.log("connection lost, the browser will retry");
```

SSE is **one-way** (server to client) and text only, which is exactly right for feeds, notifications, progress bars and streaming AI responses. The client still sends normal HTTP requests for anything it wants to say.

### WebSockets

A WebSocket starts as an HTTP request asking to **upgrade** the connection. After the server agrees, the same TCP connection carries a **two-way, message-framed** channel with tiny overhead per message.

```http
GET /chat HTTP/1.1
Host: chat.example
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13

HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

```javascript
const socket = new WebSocket("wss://chat.example/chat");
socket.onopen = () => socket.send(JSON.stringify({ type: "join", room: "cn-batch" }));
socket.onmessage = (event) => console.log("received", event.data);
```

WebSockets suit chat, multiplayer games, collaborative editors and trading screens: anything with frequent messages in **both** directions. The cost is operational. Connections are long-lived and stateful, so load balancers must support them, you need a way to deliver a message to whichever server holds a given user's socket (often a pub/sub system like Redis), and you must handle reconnects yourself.

| | Short polling | Long polling | SSE | WebSocket |
|--|--------------|--------------|-----|-----------|
| Direction | Client pulls | Client pulls, server delays | Server to client | Both ways |
| Latency | Up to one interval | Near instant | Near instant | Near instant |
| Overhead | High (many empty requests) | Medium (one request per event) | Low | Lowest |
| Protocol | Plain HTTP | Plain HTTP | Plain HTTP stream | Upgraded connection |
| Auto reconnect | Not needed | Manual | Built in | Manual |
| Good for | Rare updates, simplicity | Fallback, legacy | Feeds, notifications, progress | Chat, games, collaboration |

## CORS: why the browser blocks your API call

Browsers enforce the **same-origin policy**: a script from one **origin** (scheme + host + port) cannot read responses from another origin. `https://app.example` and `https://api.example` are different origins, and so are `http://localhost:3000` and `http://localhost:8000`. Without this rule, any website you visit could read your bank's API responses using your cookies.

**CORS** (Cross-Origin Resource Sharing) lets a server say which other origins may read its responses. For simple requests (GET, HEAD or POST with basic content types), the browser sends the request with an `Origin` header and checks the response's `Access-Control-Allow-Origin`. For anything else, such as a PUT, a DELETE, a JSON body or an `Authorization` header, the browser first sends a **preflight**.

```seq
title: CORS preflight for a JSON PUT
actors: Browser, API
Browser -> API: OPTIONS /orders/7, Origin: https://app.example, Access-Control-Request-Method: PUT
note: The page's JavaScript did not send this; the browser did, automatically.
API --> Browser: 204, Access-Control-Allow-Origin: https://app.example, Allow-Methods: PUT, Allow-Headers: Content-Type, Authorization, Max-Age: 600
Browser -> API: PUT /orders/7 with JSON body
API --> Browser: 200, Access-Control-Allow-Origin: https://app.example
note: Only now does the browser let the script read the response. The Max-Age lets it skip the preflight for 10 minutes.
```

Points that save hours of debugging:

- **CORS is enforced by the browser, not the server.** curl and Postman ignore it. "It works in Postman but not in the browser" is the classic sign of a CORS problem.
- **CORS is not access control.** It controls which web pages may read responses in a browser. It does not stop anyone calling your API directly; authentication does that.
- **Credentials need care.** To send cookies cross-origin, the client sets `credentials: "include"` and the server must reply with `Access-Control-Allow-Credentials: true` and a **specific** origin, never `*`.
- **Do not reflect any origin blindly.** Echoing back whatever `Origin` arrives, with credentials allowed, lets any site read your users' data. Keep an allow list.

## Caching headers

The fastest request is one you never send. HTTP caching lets browsers, CDNs and proxies keep responses.

| Header | Meaning |
|--------|---------|
| `Cache-Control: max-age=3600` | Fresh for an hour; use without asking |
| `Cache-Control: no-cache` | May store, but must **revalidate** with the server before each use |
| `Cache-Control: no-store` | Never store (bank statements, personal pages) |
| `Cache-Control: private` | Only the user's browser may cache, not shared caches like CDNs |
| `Cache-Control: public, s-maxage=600` | Shared caches may keep it for 10 minutes |
| `Cache-Control: max-age=31536000, immutable` | Never changes; for fingerprinted files like `app.3f9a1c.js` |
| `ETag: "v42"` | A version tag for the content |
| `Vary: Accept-Encoding` | Keep separate cached copies per value of this request header |

> **Common mistake:** Thinking `no-cache` means "do not cache". It means "cache, but check with the server every time". Use `no-store` for "do not cache at all".

**Revalidation** saves bandwidth when content may have changed. The client sends the ETag it has; if nothing changed, the server replies `304 Not Modified` with no body.

```http
GET /api/catalogue HTTP/1.1
Host: shop.example
If-None-Match: "v42"

HTTP/1.1 304 Not Modified
ETag: "v42"
Cache-Control: no-cache
```

A common strategy for web apps: give HTML `no-cache` so users always get the latest page, and give CSS, JS and images long `max-age` with `immutable`, changing the file name whenever the content changes. Deploys then take effect instantly and returning visitors download almost nothing.

## CDNs

A **content delivery network** is a large set of caching servers (edges) in many cities. Users reach the nearest edge through DNS or anycast. The edge serves cached responses directly and fetches misses from your **origin**, often through a regional "shield" cache to protect the origin from many edges missing at once.

What a CDN gives you: lower latency (the edge is a short round trip away), less load and bandwidth at the origin, TLS termination close to users, and absorption of traffic spikes and DDoS attacks. What you must think about: the **cache key** (which URL parts and headers make two requests "the same"), how to **purge** content after a change, and never letting personal responses be cached publicly. Mark them `private` or `no-store`.

## Load balancers: L4 versus L7

A load balancer spreads traffic across many servers so you can scale out and survive failures.

```flow
title: A typical layered setup
Clients -> L4 load balancer: TCP and UDP, very high throughput
L4 load balancer -> L7 proxy A
L4 load balancer -> L7 proxy B
L7 proxy A -> API servers: path /api
L7 proxy A -> Web servers: path /
L7 proxy B -> API servers: path /api
L7 proxy B -> Web servers: path /
note: L4 spreads connections cheaply; L7 reads HTTP to route, terminate TLS and retry.
```

| | Layer 4 | Layer 7 |
|--|---------|---------|
| Sees | IPs, ports, TCP/UDP | Full HTTP: method, path, headers, cookies |
| Routes by | Connection 5-tuple | Path, host, header, cookie, weight |
| TLS | Passes it through (usually) | Terminates it |
| Speed | Very fast, little state | More CPU per request |
| Features | Connection spreading | Path routing, retries, rate limits, header rewriting, canary releases |
| Examples | AWS Network Load Balancer, Linux IPVS | nginx, HAProxy, Envoy, AWS Application Load Balancer |

Common balancing algorithms:

- **Round robin**, optionally weighted for bigger servers.
- **Least connections**, better when requests vary a lot in cost.
- **Hashing** on client IP or a key, so the same client tends to reach the same server. **Consistent hashing** keeps most mappings stable when servers are added or removed, which matters for caches.

Two more ideas always come up. **Health checks**: the balancer probes each server (for example `GET /healthz`) and stops sending traffic to failing ones. **Sticky sessions**: pinning a user to one server because it holds their session in memory. It works but makes scaling and failover worse; storing sessions in a shared store like Redis, or using stateless tokens, is usually better.

## Interview questions

**Q:** How would you push live order-status updates to a web page?

Server-Sent Events are a good fit because updates only flow from server to client, they run over plain HTTP and the browser reconnects automatically. If the page also needs to send frequent messages, such as chat, I would use WebSockets. Long polling is a fallback where streaming is not possible.

**Q:** What is the difference between WebSockets and SSE?

SSE is a one-way stream of text events from server to client over a normal HTTP response, with built-in reconnection. WebSockets upgrade the connection to a full two-way message channel with low overhead, but need custom reconnection and load balancer support. Choose SSE for feeds and notifications, WebSockets for interactive two-way apps.

**Q:** Your frontend gets a CORS error but the same call works in Postman. Why, and how do you fix it?

The browser enforces the same-origin policy and needs the API to allow the frontend's origin, while Postman does not apply CORS at all. Fix it on the server by returning the right Access-Control-Allow-Origin, methods and headers, including for the OPTIONS preflight, with a specific origin if credentials are used.

**Q:** What is the difference between no-cache and no-store?

no-cache lets the response be stored but requires revalidation with the server before each use, typically via ETag and a 304 response. no-store forbids storing it at all. Sensitive personal data should use no-store.

**Q:** How does an ETag save bandwidth?

The server labels a response with a version tag. On the next request the client sends If-None-Match with that tag, and if the content has not changed the server replies 304 Not Modified with no body, so only headers cross the network.

**Q:** When would you use an L7 load balancer instead of L4?

When routing depends on the request content, such as path, host or header, or when you need TLS termination, retries, rate limiting or canary releases. L4 is better for raw throughput, non-HTTP protocols, or when you want TLS to pass through untouched.

**Q:** Why are sticky sessions often discouraged?

They tie a user to one server, so load spreads unevenly and a server failure loses those users' sessions. Keeping sessions in a shared store or using stateless tokens lets any server handle any request.

**Q:** How do you make a POST endpoint safe to retry?

Accept a client-generated idempotency key, store the result of the first request under that key, and return the stored result for repeats instead of performing the action again.

## Further reading

- [MDN: Cross-Origin Resource Sharing (CORS)](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
- [MDN: HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching)
- [MDN: Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)
- [MDN: The WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)
- [Cloudflare Learning Center: What is a CDN?](https://www.cloudflare.com/learning/cdn/what-is-a-cdn/)
