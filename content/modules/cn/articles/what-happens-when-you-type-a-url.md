---
title: What happens when you type a URL and press Enter
summary: The classic interview question answered end to end, from parsing the URL through DNS, TCP, TLS, load balancers and servers to rendering pixels, with a structure you can adapt to any depth.
level: intermediate
minutes: 14
---
"What happens when you type google.com into a browser and press Enter?" is asked at every level, from campus interviews to senior rounds, because it touches every layer of the stack and the candidate chooses where to go deep. After this article you will have a clear, ordered answer you can give in two minutes or stretch to twenty, and you will know which parts interviewers usually probe.

We will follow a request for `https://shop.example.in/cart` from a laptop on home Wi-Fi.

## The whole journey on one page

```seq
title: Loading https://shop.example.in/cart
actors: Browser, DNS resolver, CDN edge, Load balancer, App server, Database
Browser -> Browser: parse URL, check HSTS and caches
Browser -> DNS resolver: A/AAAA for shop.example.in?
DNS resolver --> Browser: 203.0.113.20 (the CDN edge)
Browser -> CDN edge: TCP handshake, then TLS 1.3 handshake
note: With HTTP/3 this is a single QUIC handshake over UDP instead.
Browser -> CDN edge: GET /cart with cookies
CDN edge -> Load balancer: cache miss, forward (cart is personal)
Load balancer -> App server: pick a healthy instance
App server -> Database: load cart items for this session
Database --> App server: rows
App server --> Load balancer: 200 OK, HTML
Load balancer --> CDN edge: 200 OK
CDN edge --> Browser: 200 OK, compressed HTML
Browser -> Browser: parse HTML, fetch CSS/JS/images, layout, paint
note: Sub-resources reuse the same connection; static files are often served straight from the CDN cache.
```

Now each step in turn.

## Step 1: the browser works out what you typed

The address bar is also a search box. The browser decides whether `shop.example.in/cart` is a URL or a search query. It looks like a host name, so it becomes a URL. Since you typed no scheme, the browser has to choose one.

- Modern browsers try **HTTPS first** for typed addresses, and fall back to HTTP only if needed.
- If the domain is on the **HSTS** list (either from an earlier `Strict-Transport-Security` header or the built-in preload list), the browser goes straight to HTTPS without ever trying HTTP.

The URL is then split into parts: scheme `https`, host `shop.example.in`, port `443` (the default for HTTPS), path `/cart`.

Before touching the network, the browser checks whether it can answer locally:

- a **service worker** registered by the site may intercept the request, and
- the **HTTP cache** may hold a fresh copy (unlikely for a personal page like a cart, which is usually marked `Cache-Control: no-store` or `private`).

## Step 2: DNS turns the name into an address

The browser needs an IP address. It checks its own DNS cache, then asks the operating system, which checks `/etc/hosts` and its cache, then sends a query to the configured **recursive resolver** (often the home router, which forwards to the ISP's resolver or a public one). On a miss, the resolver walks root, `.in` TLD and the domain's authoritative servers.

For a site behind a CDN, the authoritative server usually returns the address of a **CDN edge** close to the user, chosen by the resolver's location or by anycast. Browsers ask for both A (IPv4) and AAAA (IPv6) records and, if both exist, race the connections, preferring IPv6 (the "Happy Eyeballs" approach).

> **Tip:** Say "the DNS article has the details" in your head, not out loud. In the interview, give the resolution chain in one sentence and offer to go deeper. Interviewers often ask specifically about caching and TTL.

## Step 3: getting packets out of the laptop

Before the first packet leaves, a few things happen below the browser that interviewers love when you mention them briefly:

- The OS sees that `203.0.113.20` is not on the local subnet, so the packet must go to the **default gateway** (the Wi-Fi router).
- It needs the router's MAC address to build an Ethernet or Wi-Fi frame. If it is not in the ARP cache, it sends an **ARP** request.
- The home router applies **NAT**, rewriting the private source address and port to its public address, then forwards the packet to the ISP.
- Routers across the internet forward it hop by hop using **longest prefix match** on their routing tables, with the IP addresses unchanged and the MAC addresses rewritten on each link.

## Step 4: TCP and TLS handshakes

With an address, the browser opens a connection to port 443.

1. **TCP three-way handshake:** SYN, SYN-ACK, ACK. One round trip.
2. **TLS 1.3 handshake:** the ClientHello carries the server name (SNI) and a key share; the server replies with its key share, certificate and a signature; both derive session keys. One more round trip.
3. The browser **validates the certificate**: the chain leads to a trusted root, the dates are valid, and `shop.example.in` matches a name in the certificate. Failure stops everything with a warning page.
4. During TLS, client and server agree on the application protocol using **ALPN**, usually `h2` (HTTP/2).

If the server supports **HTTP/3**, a returning browser may connect with **QUIC** over UDP instead, doing transport and TLS in a single round trip. If the browser has talked to this server recently, **TLS session resumption** can shorten the handshake further.

## Step 5: the HTTP request

Now the browser sends the request, encrypted inside TLS:

```http
GET /cart HTTP/2
Host: shop.example.in
Accept: text/html
Accept-Encoding: gzip, br, zstd
Accept-Language: en-IN,en;q=0.9
Cookie: session=7f3a9c
User-Agent: Mozilla/5.0 ...
```

(In HTTP/2 the request line and Host travel as pseudo-headers in a binary frame, but the content is the same.) The cookie identifies the logged-in user. `Accept-Encoding` tells the server which compression formats the browser understands.

## Step 6: inside the data centre

The request now passes through several layers of infrastructure, each with one job.

```flow
title: Server-side path of the request
CDN edge -> WAF: TLS terminated at the edge
WAF -> Load balancer: blocks obviously malicious requests
Load balancer -> App server: health-checked instance
App server -> Cache: session and cart lookup
App server -> Database: on a cache miss
App server -> Load balancer: rendered HTML
note: Static files (CSS, JS, images) never get this far; the CDN serves them from its cache.
```

- The **CDN edge** terminates TLS close to the user. It serves cacheable content (images, scripts) directly. A personal cart page is a cache miss, so the CDN forwards it to the origin over a separate, usually long-lived and encrypted connection.
- A **web application firewall (WAF)** may filter known attack patterns and apply rate limits.
- The **load balancer** (usually layer 7) picks a healthy application server using a policy such as round robin or least connections, and adds headers like `X-Forwarded-For` so the app knows the real client IP.
- The **application server** runs your code: it checks the session, reads the cart from a **cache** like Redis or from the **database**, renders HTML or JSON, and returns a response.

## Step 7: the response comes back

```http
HTTP/2 200
Content-Type: text/html; charset=utf-8
Content-Encoding: br
Cache-Control: private, no-store
Set-Cookie: session=7f3a9c; Path=/; Secure; HttpOnly; SameSite=Lax
Strict-Transport-Security: max-age=31536000
```

The browser checks the status code. A **3xx** would make it follow the `Location` header and start again. A **200** means it decompresses the body and starts parsing. It stores any cookies and the HSTS policy for next time.

## Step 8: from bytes to pixels

The browser's rendering engine now does a lot of work, and frontend interviews often focus here.

```flow
title: The critical rendering path
HTML bytes -> DOM: parse tokens into a tree
CSS files -> CSSOM: parse rules
DOM -> Render tree: visible nodes only
CSSOM -> Render tree: computed styles
Render tree -> Layout: sizes and positions
Layout -> Paint: draw into layers
Paint -> Composite: GPU combines layers on screen
```

1. **Parse HTML into the DOM.** The parser reads the HTML as it streams in.
2. **Discover sub-resources.** Each `<link rel="stylesheet">`, `<script>` and `<img>` triggers more requests. They reuse the existing HTTP/2 connection to the same host, or open new connections (with new DNS, TCP and TLS work) for other hosts such as a CDN domain.
3. **CSS blocks rendering.** The browser will not paint until it has built the **CSSOM**, otherwise the page would flash unstyled.
4. **Plain scripts block parsing.** A `<script>` without `async` or `defer` pauses HTML parsing until it downloads and runs, because it might change the DOM. `defer` runs scripts in order after parsing; `async` runs them as soon as they arrive.
5. **Render tree, layout, paint, composite.** The browser combines DOM and CSSOM into the render tree, computes each box's size and position (layout, or reflow), paints pixels into layers, and the GPU composites the layers on screen.
6. **Events fire.** `DOMContentLoaded` when the HTML is parsed; `load` when images and other resources finish. JavaScript may then fetch more data and update the page.

## Step 9: afterwards

The connection stays open (keep-alive) for further requests, so clicking to the next page skips DNS, TCP and TLS. DNS answers, TLS session tickets, cookies and cacheable files are all reused, which is why the second visit to a site is so much faster than the first.

## Where the time goes

You can measure each stage with curl:

```bash
curl -o /dev/null -s -w "dns %{time_namelookup}s\ntcp %{time_connect}s\ntls %{time_appconnect}s\nfirst byte %{time_starttransfer}s\ntotal %{time_total}s\n" https://example.com/
```

The numbers are cumulative from the start. A rough picture for a first visit from India to a nearby CDN edge might be tens of milliseconds for DNS, one round trip each for TCP and TLS, then server time before the first byte. For a server on another continent, each round trip can cost 150 ms or more, which is why CDNs, connection reuse, HTTP/3 and TLS 1.3 matter so much. Browser developer tools show the same breakdown in the Network tab's "Timing" view.

## How to answer in an interview

1. **Give the outline first** in about a minute: URL parsing and HSTS, DNS, TCP and TLS, HTTP request, server side (CDN, load balancer, app, database), response, rendering.
2. **Ask where to go deep**, or pick the area that matches the role: networking roles want DNS, TCP and TLS detail; backend roles want load balancing, caching and the database; frontend roles want the critical rendering path.
3. **Mention the shortcuts**: caching at every level, connection reuse, HTTP/2 and HTTP/3, CDNs. It shows you think about performance.

> **Common mistake:** Jumping straight to "the browser sends an HTTP request". Skipping DNS and the handshakes is the most common reason this answer feels shallow.

## Interview questions

**Q:** What happens when you type a URL and press Enter? Give the short version.

The browser parses the URL, upgrades to HTTPS if HSTS applies, and checks its caches. It resolves the host name through DNS, opens a TCP connection and performs a TLS handshake (or one QUIC handshake for HTTP/3), then sends the HTTP request. The request passes through a CDN, load balancer and application server, which may query a cache or database, and the response comes back. The browser parses HTML, fetches sub-resources, builds the DOM and CSSOM, lays out and paints the page.

**Q:** How does the browser find the server's IP address?

It checks its own cache, then the operating system's cache and hosts file, then asks the recursive resolver. The resolver answers from cache or walks root, TLD and authoritative servers, caching each answer for its TTL.

**Q:** Why might the IP address you get back belong to a CDN rather than the origin server?

The domain's DNS is configured to point at the CDN, which returns the address of an edge server near the user. The edge serves cached content directly and forwards uncached requests to the origin, which reduces latency and protects the origin.

**Q:** What does the load balancer do in this flow?

It receives the request, chooses a healthy backend server using a policy such as round robin or least connections, and forwards the request, often adding headers with the client's real IP. A layer 7 balancer can also route by path or host and terminate TLS.

**Q:** Why do CSS and synchronous JavaScript slow the first render?

The browser does not paint until it has the CSSOM, to avoid showing unstyled content, so CSS is render-blocking. A synchronous script pauses HTML parsing until it downloads and runs. Using `defer` or `async` on scripts and keeping critical CSS small speeds up the first paint.

**Q:** Why is the second visit to a site faster?

Many steps are cached or reused: DNS answers, TLS session tickets for faster handshakes, open keep-alive connections, and static files in the browser's HTTP cache. Often only the HTML itself is fetched again.

**Q:** Where does HSTS come in?

If the site sent a Strict-Transport-Security header before, or is on the browser's preload list, the browser converts the request to HTTPS before sending anything. That prevents an attacker on the network from intercepting a first plain-HTTP request.

## Further reading

- [What happens when... (community-written deep dive on GitHub)](https://github.com/alex/what-happens-when)
- [MDN: How browsers work](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work)
- [web.dev: How browsers work, behind the scenes](https://web.dev/articles/howbrowserswork)
- [High Performance Browser Networking (free online book)](https://hpbn.co/)
