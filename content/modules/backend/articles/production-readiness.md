---
title: Production readiness - config, deployments and surviving failure
summary: What makes a service safe to run in production - twelve-factor configuration, blue-green and canary deployments, timeouts, retries with backoff and jitter, circuit breakers, idempotency keys, health checks and graceful shutdown.
level: advanced
minutes: 16
---
Code that works on your laptop meets a harsher world in production: dependencies that hang, deploys in the middle of peak traffic, servers killed without warning, networks that drop responses after the work was done. Production readiness is the set of habits that keep a service healthy anyway. After this article you will be able to configure a service the twelve-factor way, choose a deployment strategy, set timeouts, write a correct retry loop, explain circuit breakers, make writes safe to retry, and shut a service down without dropping requests.

## Configuration: the twelve-factor way

The Twelve-Factor App is a short methodology for building services that deploy cleanly to any environment. Its config rule is the one every interviewer expects: **store config in the environment**, not in code.

Config is everything that changes between environments (development, staging, production): database URLs, API endpoints, credentials, feature switches, pool sizes. The same build artifact runs everywhere; only the environment differs.

The same container image is configured differently in each environment, for example in production:

```bash
export DATABASE_URL="postgres://app@db-prod.internal:5432/shop"
export REDIS_URL="redis://cache-prod.internal:6379/0"
export PAYMENT_TIMEOUT_MS=2000
export LOG_LEVEL=info
```

Practical rules:

- **Secrets** (passwords, API keys) never go into the repository. Inject them at runtime from a secrets manager (cloud secret stores, HashiCorp Vault, Kubernetes Secrets), and rotate them.
- **Validate config at startup** and fail fast with a clear message if something required is missing, rather than failing on the first request an hour later.
- Other twelve-factor ideas worth knowing: keep processes **stateless** (state in backing services), treat **logs as event streams** written to stdout, keep **dev and prod as similar as possible**, and make processes **disposable**: fast to start, graceful to stop.

## Deployments

Every deploy is a risk. Deployment strategies limit how many users a bad release can hurt and how fast you can undo it.

### Rolling deployment

Replace instances a few at a time: take one out of the load balancer, update it, put it back, repeat. No extra capacity needed, and it is the default in Kubernetes. During the rollout both versions serve traffic, so the two must be compatible (including with the database schema; see expand and contract migrations in the databases article). Rolling back means rolling forward again with the old version.

### Blue-green deployment

Run two full environments. **Blue** serves all traffic; you deploy the new version to **green**, test it, then switch the router to green in one step. Rollback is instant: switch back to blue. Costs: double the capacity during the switch, and the database is usually shared, so schema changes must still work for both versions.

### Canary release

Send a small slice of real traffic, say 1 to 5 percent, to the new version, compare its error rate and latency against the old version, and widen the slice in steps only if it looks healthy.

```flow
title: A canary rollout
Users -> Load balancer
Load balancer -> Stable v41: 95% of traffic
Load balancer -> Canary v42: 5% of traffic
Stable v41 -> Metrics
Canary v42 -> Metrics
Metrics -> Rollout controller: compare errors and p99
Rollout controller -> Load balancer: healthy, shift to 25% / 50% / 100%
note: If the canary's errors or latency are worse, the controller shifts traffic back to v41 automatically.
```

A bad canary hurts a few percent of users for a few minutes instead of everyone. Automating the comparison (with tools such as Argo Rollouts or Flagger, or your cloud's deployment service) removes guesswork.

### Feature flags

Separate **deploying** code from **releasing** a feature. New code ships behind a flag that is off; you turn it on for staff, then 10 percent of users, then everyone, and off instantly if something goes wrong. Clean up old flags, or the codebase fills with dead branches.

## Timeouts

Every network call must have a timeout. Without one, a hung dependency holds your thread, connection and memory forever; as requests pile up, the whole service stops. Many client libraries have **no timeout by default** (Python's popular `requests` library is a well-known example), so you must set one.

- Set a **connect timeout** (short, around a second or less inside a data centre) and a **request or read timeout** based on the dependency's normal latency: a little above its p99.
- **Propagate deadlines.** If the client gave your API 2 seconds, and you have spent 1.5, your call to the next service should get at most the remaining 0.5. gRPC supports deadlines natively; with HTTP, pass a header or compute budgets yourself.
- Your timeout must be **shorter than your caller's**, or the caller gives up while you keep working on an answer nobody will read.

## Retries with exponential backoff and jitter

Many failures are transient: a dropped packet, a server restarting, a brief overload. Retrying fixes them, if done carefully. Done carelessly, retries turn a small outage into a big one: if every client immediately retries 3 times, a struggling service suddenly gets 4 times the traffic, a **retry storm**.

Rules for safe retries:

1. **Only retry what is retryable**: timeouts, connection errors, 502, 503, 504, 429. Do not retry 400 or 403; the same request will fail again.
2. **Only retry idempotent operations**, or make them idempotent with an idempotency key.
3. **Exponential backoff**: wait longer after each failure, for example 100 ms, 200 ms, 400 ms, 800 ms, up to a cap.
4. **Jitter**: randomise each wait. Without it, thousands of clients that failed together retry together, in synchronised waves. "Full jitter" picks a random wait between zero and the backoff value.
5. **Limit attempts** and respect the overall deadline. Retry at **one layer** only; if the browser, the gateway and each service all retry 3 times, one user action can become dozens of calls.
6. Honour a `Retry-After` header when the server sends one.

```python
import random
import time


class RetryableError(Exception):
    pass


def call_with_retry(fn, attempts=5, base=0.1, cap=5.0):
    for attempt in range(attempts):
        try:
            return fn()
        except RetryableError:
            if attempt == attempts - 1:
                raise
            backoff = min(cap, base * 2 ** attempt)
            time.sleep(random.uniform(0, backoff))      # full jitter
```

```cpp
#include <algorithm>
#include <chrono>
#include <cmath>
#include <random>
#include <stdexcept>
#include <thread>

struct RetryableError : std::runtime_error { using std::runtime_error::runtime_error; };

template <typename F>
auto callWithRetry(F fn, int attempts = 5, double base = 0.1, double cap = 5.0) {
    std::mt19937 rng{std::random_device{}()};
    for (int attempt = 0;; attempt++) {
        try {
            return fn();
        } catch (const RetryableError&) {
            if (attempt == attempts - 1) throw;
            double backoff = std::min(cap, base * std::pow(2.0, attempt));
            std::uniform_real_distribution<double> wait(0.0, backoff);   // full jitter
            std::this_thread::sleep_for(std::chrono::duration<double>(wait(rng)));
        }
    }
}
```

```java
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.Supplier;

class Retry {
    static class RetryableException extends RuntimeException {}

    static <T> T callWithRetry(Supplier<T> fn, int attempts, double base, double cap) {
        for (int attempt = 0; ; attempt++) {
            try {
                return fn.get();
            } catch (RetryableException e) {
                if (attempt == attempts - 1) throw e;
                double backoff = Math.min(cap, base * Math.pow(2, attempt));
                long waitMs = (long) (ThreadLocalRandom.current().nextDouble() * backoff * 1000);  // full jitter
                try { Thread.sleep(waitMs); } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    throw e;
                }
            }
        }
    }
}
```

```javascript
async function callWithRetry(fn, attempts = 5, baseMs = 100, capMs = 5000) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (!err.retryable || attempt === attempts - 1) throw err;
      const backoff = Math.min(capMs, baseMs * 2 ** attempt);
      await new Promise(resolve => setTimeout(resolve, Math.random() * backoff)); // full jitter
    }
  }
}
```

## Circuit breakers

Retries help with brief blips. When a dependency is properly down, retrying just wastes time and adds load to a service that is trying to recover. A **circuit breaker** wraps calls to a dependency and stops calling it when it is clearly failing.

```flow
title: Circuit breaker states
Closed -> Open: failures pass a threshold, e.g. 50% of the last 20 calls
Open -> Half-open: after a cool-down, e.g. 30 s
Half-open -> Closed: a few trial calls succeed
Half-open -> Open: a trial call fails
note: While open, calls fail immediately (or use a fallback) without touching the dependency.
```

- **Closed**: normal. Calls pass through; the breaker counts failures and slow calls.
- **Open**: calls fail fast without being sent. Your service answers quickly with an error or a **fallback** (cached data, a default, a reduced feature such as hiding recommendations), instead of hanging.
- **Half-open**: after a cool-down, a few trial calls go through. Success closes the breaker; failure opens it again.

Libraries such as Resilience4j (Java) and Polly (.NET) provide breakers; service meshes such as Envoy and Istio offer similar outlier detection at the network layer. A related idea is the **bulkhead**: give each dependency its own limited pool of threads or connections, so one slow dependency cannot use up resources needed for everything else.

## Idempotency keys

Retries, double clicks and at-least-once queues all mean the same request can arrive twice. For reads that is harmless; for "charge this card" it is a disaster. An **idempotency key** makes a non-idempotent operation safe to repeat: the client sends a unique key per logical operation, the server stores the result under that key, and any repeat with the same key gets the stored result instead of a second charge. (The REST API design article walks through the full flow.) Combine it with the retry loop above and retries become safe for writes too.

## Health checks and graceful shutdown

### Liveness and readiness

Orchestrators like Kubernetes ask two different questions:

- **Liveness**: is the process stuck beyond repair? If the liveness check fails, the process is restarted. Keep it simple ("the server can answer"), and do **not** check dependencies here; otherwise a database outage makes Kubernetes restart every healthy instance in a loop.
- **Readiness**: should this instance receive traffic right now? It fails during startup (caches warming, migrations checked) and during shutdown, and can fail when a critical dependency is unreachable. A failing readiness check removes the instance from the load balancer without killing it.

```yaml
containers:
  - name: api
    image: registry.example.com/shop-api:v42
    readinessProbe:
      httpGet: { path: /ready, port: 8080 }
      periodSeconds: 5
    livenessProbe:
      httpGet: { path: /live, port: 8080 }
      periodSeconds: 10
      failureThreshold: 3
    lifecycle:
      preStop:
        exec: { command: ["sleep", "10"] }
terminationGracePeriodSeconds: 45
```

### Graceful shutdown

Instances are stopped all the time: every deploy, every scale-down, every node upgrade. In Kubernetes, the process receives **SIGTERM**, and if it has not exited when the grace period ends (30 seconds by default), it is killed with **SIGKILL**. A service that exits immediately on SIGTERM drops every in-flight request.

```seq
title: Graceful shutdown during a deploy
actors: Orchestrator, Load balancer, Service, Database
Orchestrator -> Service: SIGTERM
Service -> Service: mark not ready, stop accepting new connections
Orchestrator -> Load balancer: remove this instance
Load balancer -> Service: (no new requests arrive)
Service -> Service: finish in-flight requests, up to a deadline
Service -> Database: close connection pool cleanly
Service -> Service: flush logs and metrics, exit 0
note: The preStop sleep gives the load balancer time to stop routing here before the server stops listening.
```

Steps for the service:

1. On SIGTERM, start failing readiness so no new traffic is routed. Because removal from load balancers takes a few seconds to propagate, keep serving during that window (the `preStop` sleep above is a common trick).
2. Stop accepting new connections; let in-flight requests finish, with a deadline shorter than the grace period.
3. Background workers stop taking new jobs and finish or release the current one (unacknowledged queue messages return to the queue).
4. Close database pools and other clients, flush telemetry, exit.

Make sure your process actually receives the signal: in containers, the app should run as PID 1 or under a small init that forwards signals, or SIGTERM never reaches it.

## Interview questions

**Q:** Why add jitter to exponential backoff?

Without jitter, clients that failed at the same moment retry at the same moments, creating synchronised waves of load that can keep a recovering service down. Randomising each wait spreads retries over time. Full jitter, a random wait between zero and the backoff value, is a common choice.

**Q:** Which requests should a client retry?

Transient failures, such as timeouts, connection resets, 429, 502, 503 and 504, and only for idempotent operations or operations protected by an idempotency key. Client errors like 400, 401 and 403 should not be retried unchanged. Retries need a cap on attempts, an overall deadline and should happen at one layer only.

**Q:** Explain a circuit breaker's states.

Closed passes calls through and counts failures. When failures cross a threshold, it opens and fails calls immediately, often with a fallback, giving the dependency time to recover. After a cool-down it goes half-open, letting a few trial calls through; success closes it and failure opens it again.

**Q:** Blue-green or canary?

Blue-green switches all traffic at once between two full environments, giving instant rollback but exposing everyone to the new version at the switch. Canary exposes a small percentage first and widens gradually based on metrics, limiting the blast radius of a bad release. I prefer canary for risky changes in high-traffic services, and blue-green when instant full rollback matters most.

**Q:** What is the difference between liveness and readiness probes?

Liveness asks whether the process is stuck and should be restarted, so it should not depend on external systems. Readiness asks whether the instance should get traffic now, failing during startup, shutdown or when it cannot serve. A failing readiness check removes the instance from the load balancer; a failing liveness check restarts it.

**Q:** How do you shut down a web service without dropping requests?

On SIGTERM, fail readiness so the load balancer stops sending traffic, keep serving briefly while that propagates, stop accepting new connections, finish in-flight requests within a deadline, then close pools and flush telemetry before exiting. The orchestrator's grace period must be longer than this whole sequence.

**Q:** Why should every outbound call have a timeout?

Without one, a hung dependency holds threads, connections and memory indefinitely, and requests pile up until the whole service fails. A timeout turns a hang into a fast, handleable error. Timeouts should be shorter than the caller's and respect the remaining request deadline.

## Further reading

- [The Twelve-Factor App](https://12factor.net/)
- [Timeouts, retries and backoff with jitter (Amazon Builders' Library)](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)
- [CircuitBreaker (martinfowler.com)](https://martinfowler.com/bliki/CircuitBreaker.html)
- [Canary release (martinfowler.com)](https://martinfowler.com/bliki/CanaryRelease.html)
- [Configure liveness, readiness and startup probes (Kubernetes docs)](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/)
