---
title: API and performance testing
summary: What to check in an API test, status codes that matter, Postman and REST Assured concepts, consumer-driven contract tests, and load, stress, spike and soak testing with JMeter and k6, including how to read latency percentiles.
level: intermediate
minutes: 16
---
Most of a modern app's logic sits behind APIs, so API tests catch more bugs per minute than UI tests and run in a fraction of the time. Performance testing then asks whether those APIs hold up when thousands of people use them at once. After this article you can design API test cases beyond "it returns 200", explain contract testing, plan a load test, and read a latency report the way an interviewer expects.

## What an API test checks

Take one endpoint: placing an order.

```http
POST /api/v1/orders HTTP/1.1
Host: staging.example.test
Authorization: Bearer <test-user-token>
Content-Type: application/json
Idempotency-Key: 5d1e9c2a-order-attempt-1

{"restaurantId": 42, "items": [{"itemId": 7, "qty": 2}]}
```

A good response:

```http
HTTP/1.1 201 Created
Location: /api/v1/orders/1042
Content-Type: application/json

{"id": 1042, "status": "PLACED", "total": 240, "currency": "INR"}
```

A weak test checks "status 200" and stops. A good one checks, in layers:

1. **Status code**: 201 Created for a new resource, not just "2xx".
2. **Headers**: `Content-Type`, `Location` pointing at the new order, caching and security headers where relevant.
3. **Body schema**: required fields present, correct types, no unexpected nulls. A JSON Schema check catches a renamed field instantly.
4. **Body values**: total equals 2 x the item price, status is PLACED.
5. **Side effects**: a GET on the `Location` returns the same order; the database row exists; an event was published.
6. **Response time** within an agreed budget for a single call.

Then the negative and edge cases, where most bugs live.

## Status codes worth knowing cold

| Code | Meaning | A test that should produce it |
|---|---|---|
| 200 OK | Success with a body | GET an existing order |
| 201 Created | New resource created | POST a valid order |
| 204 No Content | Success, nothing to return | DELETE a saved address |
| 400 Bad Request | Malformed or invalid input | qty = -1, missing restaurantId, broken JSON |
| 401 Unauthorized | Not authenticated | No token, expired token |
| 403 Forbidden | Authenticated but not allowed | User A reads user B's order |
| 404 Not Found | Resource does not exist | GET /orders/99999999 |
| 409 Conflict | Clashes with current state | Cancel an order that is already delivered |
| 422 Unprocessable Content | Well-formed but fails business rules (used by some APIs instead of 400) | Restaurant is closed |
| 429 Too Many Requests | Rate limit hit | 100 login attempts in a minute |
| 500 Internal Server Error | Unhandled server failure | Should never be producible by client input |
| 502 / 503 / 504 | Gateway or upstream problems, service unavailable, upstream timeout | Seen in performance tests and outages |

Two that interviewers probe:

- **401 versus 403**: 401 means "I do not know who you are"; 403 means "I know who you are and you may not do this".
- **Any 500 caused by user input is a bug.** Bad input should give a 4xx with a helpful message.

Here is the authorisation check every API suite needs, because broken object-level authorisation is consistently at the top of the OWASP API Security Top 10:

```http
GET /api/v1/orders/1042 HTTP/1.1
Host: staging.example.test
Authorization: Bearer <token-of-a-different-user>

HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": "FORBIDDEN", "message": "You cannot view this order"}
```

(Some APIs return 404 here on purpose, so they do not reveal that order 1042 exists. Either is fine if it is consistent and documented; returning the order is not.)

Other negative cases to list in an interview: wrong data types, very long strings, Unicode and emoji in names, boundary values on quantities, duplicate submission with the same idempotency key (should create one order, not two), unsupported HTTP method (405), wrong `Content-Type` (415), pagination edges (page 0, a page past the end, a page size of 10,000), and concurrent updates to the same resource.

## Postman and REST Assured

**Postman** is the common starting point. Its key ideas:

- **Collections** group requests; **environments** hold variables such as `baseUrl` and tokens for dev, staging and production-like setups.
- **Pre-request scripts** run before a request (generate a timestamp, fetch a token).
- **Tests** are JavaScript snippets that run after the response and assert on it. Values can be saved into variables to chain requests: create an order, then fetch it by the saved ID.
- **Newman** is Postman's command-line runner, used to run collections in CI.

```javascript
// Postman "Tests" tab for POST /orders
pm.test('order is created', () => {
  pm.response.to.have.status(201);
  const body = pm.response.json();
  pm.expect(body.status).to.eql('PLACED');
  pm.expect(body.total).to.eql(240);
  pm.collectionVariables.set('orderId', body.id); // used by the next request
});
```

```bash
newman run orders.postman_collection.json -e staging.postman_environment.json
```

**REST Assured** is a Java library for API tests written as code, usually inside JUnit or TestNG. Its given/when/then style reads like the test case:

```java
import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;
import io.restassured.http.ContentType;

given()
    .baseUri("https://staging.example.test")
    .auth().oauth2(token)
    .contentType(ContentType.JSON)
    .body("{\"restaurantId\": 42, \"items\": [{\"itemId\": 7, \"qty\": 2}]}")
.when()
    .post("/api/v1/orders")
.then()
    .statusCode(201)
    .header("Location", matchesPattern("/api/v1/orders/\\d+"))
    .body("status", equalTo("PLACED"))
    .body("total", equalTo(240))
    .time(lessThan(800L)); // milliseconds, single-call budget
```

Python teams do the same with `requests` plus pytest; JavaScript teams use Playwright's request API or Supertest.

## Contract testing

The orders service calls the restaurants service for prices. Both teams have passing tests. Then the restaurants team renames `price` to `priceInPaise`, their tests are updated and pass, and orders break in production. Each side tested itself; nobody tested the agreement between them.

End-to-end tests across both services would catch it, but they are slow and need both deployed together. **Consumer-driven contract testing** catches it cheaply. The consumer writes down exactly what it needs from the provider; the provider checks it still meets every consumer's contract on each build. **Pact** is the best-known tool.

```seq
title: Consumer-driven contract test with Pact
actors: Orders tests, Pact mock, Pact Broker, Restaurants CI
Orders tests -> Pact mock: GET /restaurants/42/menu
Pact mock --> Orders tests: canned response defined in the test
note: The consumer test passes against the mock and records the interaction into a contract (pact) file.
Orders tests -> Pact Broker: publish contract v1.8
Restaurants CI -> Pact Broker: fetch contracts from all consumers
Restaurants CI -> Restaurants CI: replay each request against the real service
note: If restaurants renamed price, replay fails here, before deployment.
Restaurants CI -> Pact Broker: publish verification result
```

Contract tests check the shape and meaning of messages, not business logic. They complement, not replace, functional tests.

## Performance testing: the types

Performance testing measures speed, capacity and stability under load. The terms are often confused, so be precise:

| Type | Question | Shape of the load |
|---|---|---|
| Load test | Do we meet our targets at expected peak traffic? | Ramp up to the expected peak, hold, ramp down |
| Stress test | Where and how does it break? | Keep increasing beyond the peak until errors or latency explode |
| Spike test | Can it survive a sudden burst? | Jump from normal to many times normal in seconds (a flash sale, an IPL match break) |
| Soak (endurance) test | Does it degrade over hours? | Normal load for 4 to 24 hours; watch memory, connections, disk |
| Capacity / scalability test | How much does adding servers help? | Repeat load at different instance counts |

A soak test is how you find memory leaks and connection-pool exhaustion that never show in a 10-minute run. A stress test tells you whether the system fails gracefully (returns 503 quickly and recovers) or badly (corrupts data, never recovers).

### Planning a load test

1. **Set goals from real data**: for example, "at 1,200 requests per second on the menu API, p95 under 300 ms, p99 under 800 ms, error rate under 0.5%".
2. **Model the workload**: the mix of endpoints (80% browse, 15% cart, 5% checkout), think time between actions, and realistic data so caches are not unnaturally warm.
3. **Use a production-like environment** and isolate it, or your results measure someone else's test.
4. **Monitor the server side** as well: CPU, memory, garbage collection, database connections, queue lengths. The client tells you that it is slow; the server tells you why.
5. **Run a baseline**, change one thing, run again.

**Little's law** links the numbers: concurrent requests in flight = throughput x response time. At 200 requests per second and 0.5 seconds per request, about 100 requests are in flight at any moment. This helps size thread pools and the number of virtual users.

## JMeter and k6

**Apache JMeter** is a long-standing Java tool. A test plan is a tree: a **thread group** (number of users, ramp-up, loops), **samplers** (HTTP requests), **config elements** (CSV data set for test users, HTTP defaults), **timers** (think time), **assertions** and **listeners** (results). Build the plan in the GUI, but run real tests in non-GUI mode, which is lighter:

```bash
jmeter -n -t checkout.jmx -l results.jtl -e -o report/
```

**Grafana k6** scripts are JavaScript, which makes them easy to review and keep in version control. You describe **virtual users (VUs)** and stages, and set **thresholds** that fail the run, so it can gate a CI pipeline.

```javascript
// load-test.js, run with: k6 run load-test.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '2m', target: 100 },  // ramp up to 100 virtual users
    { duration: '10m', target: 100 }, // hold at peak
    { duration: '2m', target: 0 },    // ramp down
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],                 // under 1% errors
    http_req_duration: ['p(95)<500', 'p(99)<1500'], // in milliseconds
  },
};

export default function () {
  const res = http.get('https://staging.example.test/api/v1/restaurants?city=pune');
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1); // think time between user actions
}
```

Gatling (Scala, Java, Kotlin) and Locust (Python) are other common choices.

## Reading latency percentiles

Ten requests took these times, sorted, in milliseconds: 80, 85, 90, 95, 100, 110, 120, 150, 400, 2000.

- **Mean**: 3230 / 10 = 323 ms. Not one request actually took about 323 ms. One very slow request dragged the average up, while the typical user saw about 100 ms.
- **p50 (median)**: half the requests were faster than about 105 ms. This is the typical experience.
- **p90**: 90% were at or below 400 ms (the 9th value).
- **p99**: with only 10 samples this is just the slowest request, 2000 ms. Percentiles need many samples to mean anything.

Why the tail matters: a page that makes 20 backend calls is likely to hit at least one slow call. If each call has a 1% chance of being slower than the p99, the chance that a page with 20 calls avoids all of them is 0.99 to the power 20, about 82%. So roughly one page load in five feels the p99. That is why teams set targets on p95 and p99, not on the mean.

Two traps:

- **You cannot average percentiles.** The p99 of three servers is not the mean of their three p99s; compute it from the combined data (or merge histograms).
- **Coordinated omission**: if your load tool waits for a slow response before sending the next request, it sends fewer requests exactly when the system is slow, and under-reports the bad latencies. Open-model tools that keep the arrival rate fixed (k6's arrival-rate executors, for example) avoid this.

Throughput (requests per second), error rate and resource usage go alongside latency. A run where latency looks great because half the requests failed fast is not a pass.

## Interview questions

**Q:** What would you check in an API test apart from the status code?

Headers such as Content-Type and Location, the body schema and field types, the actual values, side effects like the record existing on a follow-up GET or in the database, and the response time. Then negative cases: invalid input, missing auth, another user's resource, duplicates and pagination edges.

**Q:** What is the difference between 401 and 403?

401 Unauthorized means the request is not authenticated, for example a missing or expired token. 403 Forbidden means the server knows who you are but you are not allowed to do this, such as reading another user's order.

**Q:** What is contract testing and why use it?

It verifies that a consumer and provider agree on the requests and responses between them. In consumer-driven contract testing, such as with Pact, the consumer records its expectations and the provider verifies them on every build. It catches breaking API changes early without slow, fragile end-to-end environments.

**Q:** Explain load, stress, spike and soak testing.

Load testing checks targets at expected peak traffic. Stress testing increases load beyond the peak to find the breaking point and see how the system fails and recovers. Spike testing applies a sudden burst, and soak testing runs normal load for hours to find leaks and slow degradation.

**Q:** Why do we look at p95 and p99 instead of average response time?

The average is distorted by outliers and describes nobody's actual experience. Percentiles show what most users see and how bad the slow tail is. Pages make many backend calls, so tail latency affects a large share of real page loads.

**Q:** Your load test shows p99 rising sharply after 40 minutes at constant load. What do you suspect?

Something that accumulates over time: a memory leak causing long garbage collection pauses, a connection or thread pool slowly exhausting, growing caches or queues, or log and disk pressure. I would correlate the timing with server metrics such as heap usage, GC time, pool usage and database connections.

**Q:** How would you add performance testing to CI?

Run a short, fixed load test against a stable environment on each merge or nightly, with thresholds on p95, p99 and error rate that fail the build. Keep longer soak and stress tests on a schedule, and compare results to a baseline to catch regressions.

## Further reading

- [MDN: HTTP response status codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status)
- [Pact documentation](https://docs.pact.io/)
- [Grafana k6 documentation](https://grafana.com/docs/k6/latest/)
- [Apache JMeter user manual](https://jmeter.apache.org/usermanual/index.html)
- [REST Assured](https://rest-assured.io/)
