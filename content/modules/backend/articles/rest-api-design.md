---
title: Designing REST APIs
summary: How to design clean HTTP APIs - resources and URLs, methods, status codes, idempotency, pagination, filtering, versioning and error formats - with a short look at GraphQL and gRPC.
level: beginner
minutes: 15
---
An API is a promise to every client that uses it. A badly designed one leaks into mobile apps you cannot update, partner integrations you do not control, and years of support tickets. After this article you will be able to design a REST API that other engineers find predictable: clear URLs, the right method and status code for each case, safe retries, sensible pagination, a versioning plan and useful errors. You will also know when GraphQL or gRPC is a better fit.

## Resources, not actions

REST models your system as **resources** (things) that clients act on with a small, fixed set of **methods** (verbs). The URL names the thing; the HTTP method says what to do with it.

Compare two designs for a food delivery app:

```http
POST /getOrders
POST /createOrder
POST /cancelOrder?id=981
```

```http
GET    /v1/orders            list orders
POST   /v1/orders            create an order
GET    /v1/orders/981        fetch one order
PATCH  /v1/orders/981        change part of it
DELETE /v1/orders/981        delete it
```

The second design is predictable: once you know one resource, you know them all. Guidelines:

- Use **plural nouns** for collections: `/orders`, `/restaurants`.
- Use IDs for single items: `/orders/981`.
- Nest only for real ownership, and only one level deep: `/orders/981/items` is fine; `/users/5/orders/981/items/3/notes` is not. Deep chains couple clients to your data model.
- Use lower case and hyphens in paths: `/delivery-partners`.
- Some operations are not plain CRUD, like cancelling an order or capturing a payment. Two acceptable styles: model the change as a field update (`PATCH /orders/981 {"status": "cancelled"}`) or as a sub-resource action (`POST /orders/981/cancel`). Pick one style and use it everywhere.

## Methods and their guarantees

Two properties of methods matter for retries and caching:

- **Safe**: the request does not change server state. Clients, browsers and crawlers may send it freely.
- **Idempotent**: sending the same request once or ten times leaves the server in the same state.

| Method | Use | Safe | Idempotent |
|---|---|---|---|
| GET | Read a resource or list | Yes | Yes |
| HEAD | Like GET, headers only | Yes | Yes |
| POST | Create, or run an action | No | No |
| PUT | Replace a resource fully at a known URL | No | Yes |
| PATCH | Change part of a resource | No | Not guaranteed |
| DELETE | Remove a resource | No | Yes |

Why does idempotency matter? Networks fail. A mobile client sends `PUT /users/5/address`, the connection drops before the response arrives, and the client cannot tell whether the update happened. Because PUT is idempotent, it simply retries. With POST it cannot safely retry: the order might be placed twice.

> **Common mistake:** Changing data in a GET handler, such as `GET /orders/981/cancel`. Link previewers, prefetching browsers and crawlers will happily call it.

## Making POST safe to retry: idempotency keys

Creating an order or a payment must be a POST, yet the client must be able to retry. The standard solution is an **idempotency key**: the client generates a unique value (a UUID) per logical operation and sends it in a header. The server remembers the key with the result for some time (often 24 hours). A repeat request with the same key returns the stored result instead of acting again.

```seq
title: A retried payment with an idempotency key
actors: App, API, Key store, Payments DB
App -> API: POST /v1/payments, Idempotency-Key: 7f3c...
API -> Key store: claim key 7f3c (insert if absent)
API -> Payments DB: create payment
API -> Key store: save response for 7f3c
API --> App: 201 Created (response lost on the network)
App -> API: retry with the same Idempotency-Key
API -> Key store: key 7f3c exists
Key store --> API: stored 201 response
API --> App: 201 Created, same payment ID
note: The payment was created once; the retry got the original answer.
```

Details that matter: claim the key atomically (a unique constraint or `SET NX`) so two parallel retries cannot both proceed; if the first request is still running, answer the second with `409 Conflict` or make it wait; and reject a reused key whose request body differs from the original. Stripe's API popularised this header pattern, and an IETF draft is standardising the `Idempotency-Key` header name.

## Status codes

Status codes let clients react without parsing text. Use the specific code; do not return `200` with `{"error": ...}` in the body.

**2xx success**
- `200 OK`: success with a body.
- `201 Created`: a resource was created; include a `Location` header pointing at it.
- `202 Accepted`: the request was queued for async processing; return a way to check status.
- `204 No Content`: success with no body, common for DELETE.

**3xx redirection**
- `301` / `308`: moved permanently. `302` / `307`: temporary. `304 Not Modified`: the client's cached copy is still valid.

**4xx client errors** (the client must change something)
- `400 Bad Request`: malformed input or failed validation. Some APIs use `422 Unprocessable Content` for well-formed but invalid data; pick one convention.
- `401 Unauthorized`: not authenticated (missing or bad credentials). The name is historical.
- `403 Forbidden`: authenticated, but not allowed.
- `404 Not Found`: no such resource (also used to hide resources the caller may not know exist).
- `405 Method Not Allowed`, `409 Conflict` (state conflict, duplicate, version mismatch), `410 Gone`, `415 Unsupported Media Type`.
- `429 Too Many Requests`: rate limited; include `Retry-After`.

**5xx server errors** (the client did nothing wrong)
- `500 Internal Server Error`: an unexpected bug.
- `502 Bad Gateway` / `504 Gateway Timeout`: an upstream server failed or was too slow.
- `503 Service Unavailable`: overloaded or in maintenance; may include `Retry-After`.

A simple rule for clients: 4xx means "do not retry the same request unchanged" (except 429 and sometimes 409), 5xx and network errors mean "retry with backoff, if the request is idempotent".

## Pagination

Never return an unbounded list. Two styles:

**Offset pagination**: `GET /v1/orders?limit=20&offset=40`. Simple and allows jumping to page 50. Problems: the database still scans and discards the first 40 rows, which gets slow for deep pages; and if rows are inserted or deleted between requests, items shift, causing duplicates or gaps.

**Cursor (keyset) pagination**: `GET /v1/orders?limit=20&cursor=eyJpZCI6OTgxfQ`. The cursor is an opaque token encoding the last item seen (for example its `created_at` and `id`). The server queries "items after this one", which uses an index directly and stays stable when data changes.

```sql
-- Page after the item (created_at = '2026-12-01 10:00', id = 981), newest first
SELECT id, total, created_at
FROM orders
WHERE customer_id = 42
  AND (created_at, id) < ('2026-12-01 10:00', 981)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

Return the next cursor in the response:

```json
{
  "data": [{"id": 980, "total": 349.0}, {"id": 975, "total": 120.5}],
  "next_cursor": "eyJjIjoiMjAyNi0xMS0zMCIsImlkIjo5NjB9",
  "has_more": true
}
```

Use cursors for feeds and large or fast-changing lists; offsets are acceptable for small admin tables. Always enforce a maximum `limit`.

## Filtering, sorting and field selection

Use query parameters on the collection:

```http
GET /v1/orders?status=delivered&created_after=2026-11-01&sort=-created_at&fields=id,total
```

- Filters as plain parameters, named after fields.
- `sort` with a minus prefix for descending is a common convention.
- Optional `fields` lets mobile clients fetch less data.
- Only allow filters and sorts that are backed by indexes, or a single request can scan a huge table.

## Versioning

Clients you do not control (old app versions, partners) keep calling your API for years. You may freely add fields and endpoints, as long as clients ignore unknown fields. **Breaking changes** need a new version: removing or renaming fields, changing types or meanings, making optional input required.

Common approaches:

- **In the path**: `/v1/orders`, `/v2/orders`. Most visible and easiest to route and cache. The most common choice.
- **In a header**: `Accept: application/vnd.example.v2+json` or a custom version header. Keeps URLs clean, but is easier to forget and harder to test in a browser.
- **Date-based versions** pinned per client, as some large payment APIs do.

Whatever you choose, announce deprecations early, add a `Deprecation` or `Sunset` header if you use them, and monitor which clients still call old versions before turning them off.

## Error format

Every error should be machine-readable and consistent. RFC 9457, "Problem Details for HTTP APIs", defines a standard JSON shape with the media type `application/problem+json`:

```json
{
  "type": "https://api.example.com/errors/insufficient-balance",
  "title": "Insufficient balance",
  "status": 422,
  "detail": "Wallet balance is 120.00 but the order total is 349.00.",
  "instance": "/v1/orders",
  "request_id": "req_8f2a91",
  "errors": [{"field": "payment_method", "message": "Choose another payment method"}]
}
```

Good habits: a stable `type` or error code clients can switch on; a human-readable message; field-level details for validation errors; a request ID that support can search for in logs; and no stack traces or internal details in production responses.

## Beyond REST: GraphQL and gRPC

**GraphQL** exposes one endpoint where clients send a query describing exactly the fields they want, across related objects, in one round trip. It fits apps with many screens that each need different slices of data, and it removes over-fetching. Costs: HTTP caching is harder because most requests are POSTs to one URL, a client can write very expensive queries (you need depth and cost limits), and the N+1 problem moves into your resolvers (solved with batching, for example the DataLoader pattern).

**gRPC** is a remote procedure call framework from Google. You define services and messages in Protocol Buffers; code generators create typed clients and servers in many languages. It runs over HTTP/2, uses a compact binary format, and supports streaming in both directions. It is a common choice for service-to-service calls inside a company. Browsers cannot call it directly without a proxy layer (gRPC-Web), so public APIs usually stay REST or GraphQL.

| | REST | GraphQL | gRPC |
|---|---|---|---|
| Shape | Many resource URLs | One endpoint, client-written queries | Typed methods from a schema |
| Format | Usually JSON | JSON | Protocol Buffers (binary) |
| Best for | Public APIs, simple CRUD | Varied client screens, aggregating data | Internal service calls, streaming |
| HTTP caching | Natural | Hard | Not applicable in the usual way |

## Interview questions

**Q:** What is the difference between PUT and PATCH?

PUT replaces the whole resource at a known URL with the representation sent, so it is idempotent: sending it twice gives the same result. PATCH applies a partial change, such as updating one field. PATCH can be idempotent (setting a field) or not (incrementing a counter), so clients should not assume it is safe to retry.

**Q:** How would you make a "create payment" endpoint safe to retry?

Require an idempotency key header generated by the client per payment attempt. The server atomically claims the key, performs the payment, and stores the response under the key. Retries with the same key get the stored response instead of creating a second payment, and a reused key with a different body is rejected.

**Q:** 401 versus 403?

401 means the request is not authenticated: credentials are missing, expired or invalid, so the client should log in or refresh its token. 403 means the server knows who the caller is but they are not allowed to do this. Retrying a 403 with the same credentials will not help.

**Q:** Offset or cursor pagination for an activity feed?

Cursor pagination. A feed changes constantly, so offsets shift and cause duplicates or missed items, and deep offsets force the database to skip many rows. A cursor encodes the last item seen and the query continues from there using an index, which is stable and fast.

**Q:** When do you need a new API version?

When a change would break existing clients: removing or renaming fields, changing a field's type or meaning, or adding a required input. Adding optional fields or new endpoints does not need a new version, provided clients ignore unknown fields. I would version in the path and deprecate old versions gradually while monitoring usage.

**Q:** When would you choose gRPC over REST?

For internal service-to-service calls where both sides are under our control, performance matters, and typed contracts help, or where streaming is needed. Protocol Buffers are compact and generated clients reduce mistakes. For public or browser-facing APIs I would keep REST or GraphQL because of tooling, caching and browser support.

**Q:** What should an API error response contain?

A correct HTTP status, a stable machine-readable error code or type, a human-readable message, field-level details for validation failures, and a request ID for tracing. A standard format such as RFC 9457 problem details keeps it consistent. It should never contain stack traces or internal system details.

## Further reading

- [HTTP request methods (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Methods)
- [HTTP response status codes (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status)
- [RFC 9457: Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457)
- [Introduction to GraphQL (graphql.org)](https://graphql.org/learn/)
- [Introduction to gRPC (grpc.io)](https://grpc.io/docs/what-is-grpc/introduction/)
