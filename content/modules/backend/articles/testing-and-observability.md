---
title: Testing and observability
summary: How backend teams know their code works before release and what it is doing after - unit, integration and contract tests, structured logs, metrics, distributed traces and alerts that wake people for the right reasons.
level: intermediate
minutes: 15
---
Tests answer "does my code do what I think, before users touch it?". Observability answers "what is my code actually doing in production, right now?". You need both: tests catch most bugs cheaply, and observability catches the rest, plus the problems no test could predict, such as a slow dependency or a traffic spike. After this article you will be able to plan a sensible test suite for a backend service, explain contract tests, write logs that can be searched, choose metrics, read a distributed trace and design alerts that are worth waking up for.

## The testing pyramid

Different tests trade speed for realism:

| Test type | Checks | Speed | How many |
|---|---|---|---|
| Unit | One function or class, dependencies replaced | Milliseconds | Many (hundreds to thousands) |
| Integration | Your code with real infrastructure: database, cache, queue | Seconds | A good number |
| Contract | Agreement between a consumer and a provider service | Seconds | One set per service pair |
| End-to-end | A full user journey through the deployed system | Seconds to minutes | Few |

The **pyramid** shape says: many fast unit tests at the bottom, fewer integration tests, a thin layer of end-to-end tests at the top. End-to-end tests are realistic but slow and flaky, because they depend on many moving parts; if they are your main safety net, your build takes an hour and fails randomly.

### Unit tests

A unit test checks one piece of logic in isolation. Business rules belong here: pricing, discounts, validation, state transitions. A good unit test is fast, deterministic and named after the behaviour it checks.

```python
import pytest


def final_price(price, percent_off):
    if not 0 <= percent_off <= 100:
        raise ValueError("percent_off must be 0 to 100")
    return round(price * (100 - percent_off) / 100, 2)


def test_applies_percentage_discount():
    assert final_price(500, 10) == 450


def test_rejects_discount_over_100_percent():
    with pytest.raises(ValueError):
        final_price(500, 120)
```

```cpp
#include <gtest/gtest.h>
#include <cmath>
#include <stdexcept>

double finalPrice(double price, double percentOff) {
    if (percentOff < 0 || percentOff > 100) throw std::invalid_argument("percentOff must be 0 to 100");
    return std::round(price * (100 - percentOff)) / 100;
}

TEST(FinalPrice, AppliesPercentageDiscount) { EXPECT_DOUBLE_EQ(finalPrice(500, 10), 450); }

TEST(FinalPrice, RejectsDiscountOver100Percent) {
    EXPECT_THROW(finalPrice(500, 120), std::invalid_argument);
}
```

```java
import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;

class PricingTest {
    static double finalPrice(double price, double percentOff) {
        if (percentOff < 0 || percentOff > 100) throw new IllegalArgumentException("percentOff must be 0 to 100");
        return Math.round(price * (100 - percentOff)) / 100.0;
    }

    @Test void appliesPercentageDiscount() { assertEquals(450.0, finalPrice(500, 10), 1e-9); }

    @Test void rejectsDiscountOver100Percent() {
        assertThrows(IllegalArgumentException.class, () -> finalPrice(500, 120));
    }
}
```

```javascript
import test from 'node:test';
import assert from 'node:assert/strict';

function finalPrice(price, percentOff) {
  if (percentOff < 0 || percentOff > 100) throw new RangeError('percentOff must be 0 to 100');
  return Math.round(price * (100 - percentOff)) / 100;
}

test('applies percentage discount', () => assert.equal(finalPrice(500, 10), 450));

test('rejects discount over 100 percent', () => {
  assert.throws(() => finalPrice(500, 120), RangeError);
});
```

Test behaviour at the edges: zero, empty, maximum, invalid input, and the boundaries of each rule (exactly 100 percent off). For dependencies like a payment client, use a fake or mock in unit tests, but do not mock everything; tests that only verify "method X was called with Y" break on every refactor and prove little.

### Integration tests

Many backend bugs live at the boundary with infrastructure: a SQL query with a wrong join, a migration that fails on real data types, a unique constraint the code did not expect, JSON serialisation of dates. Mocks cannot catch these. **Integration tests** run your code against real dependencies.

The modern standard is to start real services in throwaway containers for the test run, for example with the Testcontainers libraries (available for Java, Python, Node.js, Go and others) or Docker Compose in CI. Each test starts from a known state (a fresh schema, or a transaction rolled back after the test).

> **Common mistake:** Testing against SQLite or an in-memory fake when production runs PostgreSQL. Differences in types, locking and SQL dialects mean tests pass while production fails. Test against the same database engine and version you deploy.

### Contract tests

In a system of services, the order service calls the payment service's API. If the payment team renames a field, both teams' unit tests still pass, and production breaks. End-to-end tests would catch it, slowly and unreliably.

A **consumer-driven contract test** fixes this:

1. The consumer (order service) writes down the requests it sends and the response fields it relies on. This file is the **contract**.
2. The contract is shared, often through a broker.
3. The provider (payment service) runs the contract against its real API in its own CI. If a change would break a consumer, the provider's build fails before deployment.

Pact is the best-known tool for this. For APIs described by an OpenAPI schema or Protocol Buffers, schema compatibility checks in CI serve a similar purpose.

### End-to-end and smoke tests

Keep a small set of end-to-end tests for the journeys that make money or would be catastrophic to break: sign up, log in, place an order, pay. After every deployment, run a few quick **smoke tests** against production or the new version to confirm the basics work.

## Observability: logs, metrics, traces

Once code is in production, you need to answer questions you did not plan for: "why are payments in Pune failing since 14:05?" The three classic signals each answer different questions.

```flow
title: Telemetry from a service to the people who use it
Service -> Logs pipeline: structured JSON logs
Service -> Metrics store: counters, histograms
Service -> Trace collector: spans
Logs pipeline -> Dashboards
Metrics store -> Dashboards
Trace collector -> Dashboards
Metrics store -> Alerting: rules evaluated every minute
Alerting -> On-call engineer: page
note: Metrics tell you something is wrong; traces show where; logs show exactly what happened.
```

### Logs and structured logging

A log line records one event. Free-text logs like `User 42 paid 499 for order 981` are easy to write and hard to query at scale. **Structured logs** are machine-readable, usually one JSON object per line:

```json
{"ts": "2026-12-11T14:05:31.218Z", "level": "error", "service": "payments", "msg": "card charge failed", "order_id": 981, "user_id": 42, "amount_inr": 499, "provider": "acme-pay", "error_code": "timeout", "duration_ms": 30012, "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736", "request_id": "req_8f2a91"}
```

Now you can filter by `error_code = timeout AND provider = acme-pay` and count by minute.

Good logging habits:

- Use levels consistently: `error` for failures needing attention, `warn` for unusual but handled cases, `info` for important business events, `debug` off in production by default.
- Attach a **request ID and trace ID** to every log line of a request, so one request's story can be pulled together across services.
- **Never log secrets or sensitive personal data**: passwords, tokens, full card numbers, OTPs. Mask or omit them.
- Log events, not every line of code; log volume costs money and buries signal.

### Metrics

Metrics are numbers aggregated over time, cheap to store and fast to query, which makes them ideal for dashboards and alerts. The basic types:

- **Counter**: only goes up, such as `http_requests_total`. You look at its rate.
- **Gauge**: goes up and down, such as queue depth, memory in use, open connections.
- **Histogram**: counts observations in buckets, such as request durations, so you can compute p50, p95 and p99.

Two checklists tell you what to measure:

- **RED** for each service endpoint: **R**ate (requests per second), **E**rrors (failed requests per second or error ratio), **D**uration (latency distribution).
- **USE** for each resource (CPU, memory, disk, connection pool): **U**tilisation, **S**aturation (work waiting, such as queue length), **E**rrors.

Google's SRE book calls latency, traffic, errors and saturation the **four golden signals**.

Watch **label cardinality**: tagging a metric with `user_id` creates one time series per user and can overwhelm the metrics system. Put high-cardinality details in logs and traces, not metric labels.

### Distributed traces

A single request may pass through a gateway, three services, a queue and two databases. A **trace** records that whole journey as a tree of **spans**; each span is one operation with a start time, duration, and attributes. The trace ID travels between services in request headers; the W3C Trace Context standard defines the `traceparent` header:

```http
GET /v1/payments/981 HTTP/1.1
Host: payments.internal
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
```

The parts are a version, the 32-hex-digit trace ID, the caller's span ID, and flags (such as whether this trace is sampled).

```seq
title: One trace across three services
actors: Gateway, Orders, Payments, Database
Gateway -> Orders: POST /orders (trace 4bf9, span A)
Orders -> Database: INSERT order (span B, child of A)
Database --> Orders: 4 ms
Orders -> Payments: POST /charge (span C, child of A)
Payments -> Payments: call card network (span D, 2.9 s)
Payments --> Orders: 200 after 3.0 s
Orders --> Gateway: 201 after 3.1 s
note: The trace view shows span D taking almost all the time, so the slowness is in the card network call, not the database.
```

**OpenTelemetry** is the vendor-neutral standard (APIs, SDKs and a collector) for producing traces, metrics and logs; most observability backends accept its data. Because tracing every request is expensive at high traffic, systems **sample**, for example keeping all traces with errors or high latency and a small percentage of the rest.

## Alerts

An alert interrupts a human, possibly at 3 a.m. Bad alerting trains engineers to ignore pages, and then a real incident is missed. Principles:

- **Alert on symptoms users feel**, not on every cause. "Checkout error rate above 2 percent for 10 minutes" is a good page. "CPU at 85 percent" usually is not; high CPU with happy users is fine. Cause-based signals belong on dashboards.
- **Every page must be actionable** and urgent. If the response is "wait and see", it should be a ticket or a dashboard, not a page.
- **Use a duration** (`for: 10m`) so brief blips do not page anyone.
- **Link a runbook**: what this alert means, how to check, how to mitigate.
- **Alert on SLO burn rate** in mature setups: if the service promises 99.9 percent success over 30 days, page when errors are consuming that budget fast enough to exhaust it within hours or days.

A Prometheus-style alerting rule:

```yaml
groups:
  - name: checkout
    rules:
      - alert: CheckoutHighErrorRate
        expr: |
          sum(rate(http_requests_total{service="checkout", status=~"5.."}[5m]))
            / sum(rate(http_requests_total{service="checkout"}[5m])) > 0.02
        for: 10m
        labels:
          severity: page
        annotations:
          summary: "Checkout 5xx error rate above 2% for 10 minutes"
          runbook_url: "https://wiki.example.com/runbooks/checkout-errors"
```

## Interview questions

**Q:** What is the testing pyramid and why that shape?

Many fast, isolated unit tests at the bottom, fewer integration tests with real infrastructure in the middle, and a few end-to-end tests at the top. Lower tests are fast, cheap and precise about what broke; higher tests are realistic but slow and flaky. The shape gives broad coverage with a fast, reliable build.

**Q:** Why are integration tests important for backend code when unit tests already pass?

Many bugs live where code meets infrastructure: SQL, migrations, constraints, serialisation, transactions. Mocks only behave the way the test author assumed. Running the code against the real database engine in a container catches these before production.

**Q:** What problem do contract tests solve?

They catch breaking API changes between services before deployment. The consumer records what it sends and which response fields it depends on, and the provider verifies that contract in its own CI, failing the build if a change would break the consumer. That is faster and more reliable than end-to-end tests for this purpose.

**Q:** Logs, metrics and traces: when do you use each?

Metrics are cheap aggregates for dashboards and alerts, telling you that something is wrong and how much. Traces follow one request across services and show where time or errors occur. Logs record detailed events, explaining exactly what happened in a given request, found via request or trace IDs.

**Q:** Why use structured logging?

JSON logs with consistent fields can be filtered, grouped and counted by fields like error code, user ID or trace ID, which free text does not allow reliably at scale. Including a trace ID links logs to traces. It also makes it easier to enforce redaction of sensitive fields.

**Q:** What makes a good alert?

It fires on a user-facing symptom, such as error rate or latency against an SLO, persists long enough to rule out blips, is urgent and actionable, and links to a runbook. Cause metrics like CPU usage belong on dashboards. Noisy, non-actionable alerts lead to alert fatigue and missed real incidents.

**Q:** How does a trace follow a request across services?

The first service starts a trace with a unique trace ID and creates a span for its work. When it calls another service, it passes the trace ID and its span ID in a header such as W3C traceparent. The next service creates child spans with the same trace ID, and the tracing backend assembles all spans into one tree.

## Further reading

- [The practical test pyramid (martinfowler.com)](https://martinfowler.com/articles/practical-test-pyramid.html)
- [Monitoring distributed systems (Google SRE book)](https://sre.google/sre-book/monitoring-distributed-systems/)
- [OpenTelemetry documentation](https://opentelemetry.io/docs/)
- [Pact documentation (contract testing)](https://docs.pact.io/)
- [Alerting rules (Prometheus docs)](https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/)
