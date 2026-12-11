---
title: Observability and SRE - SLOs, error budgets, incidents and on-call
summary: Metrics, logs and traces; SLIs, SLOs, SLAs and error budgets with the maths worked out; alerting that pages on symptoms; incident response, blameless postmortems, healthy on-call and chaos engineering.
level: intermediate
minutes: 16
---
Site reliability engineering (SRE) is the practice of running production systems with software-engineering discipline, and its vocabulary now appears in DevOps, SRE, platform and senior backend interviews alike. After this article you can explain what observability adds to monitoring, define good SLIs and SLOs, calculate an error budget and a burn rate, design alerts that wake people only when users are hurting, run an incident, write a blameless postmortem, and explain chaos engineering.

## Monitoring versus observability

**Monitoring** answers questions you knew to ask in advance: is CPU high, is the error rate above 1%, is the disk filling? You define dashboards and alerts for known failure modes.

**Observability** is how well you can understand *any* internal state of a system from the outside, including failures you never predicted: "why are checkout requests from one app version slow only for users of one payment provider?" You get there by emitting rich, correlated telemetry and being able to slice it by any dimension.

### The three main signals

- **Metrics**: numbers aggregated over time, such as requests per second, error count, latency histograms, queue depth. Cheap to store and fast to query, ideal for dashboards and alerts. The catch is **cardinality**: every unique combination of labels is a separate time series, so a label like `user_id` can explode storage. Prometheus is the common open-source choice.
- **Logs**: timestamped records of individual events. Use **structured logs** (JSON with fields like `level`, `request_id`, `user_tier`, `duration_ms`) so they can be filtered and aggregated. Detailed, but expensive at high volume.
- **Traces**: the path of one request through many services. A trace is a tree of **spans**, each with a start time, duration and attributes; a **trace ID** propagated in request headers ties them together. Traces show where time goes in a distributed system.

The power comes from **correlation**: an alert on a metric links to a dashboard, which links to example traces of slow requests, whose trace ID finds the exact log lines. **OpenTelemetry** has become the vendor-neutral standard for generating and collecting all three, so you instrument once and send data to whichever backend you choose.

```flow
title: A typical telemetry pipeline
Services -> OTel collector: metrics, logs, traces
OTel collector -> Metrics store: Prometheus-compatible
OTel collector -> Log store: e.g. Loki, Elasticsearch
OTel collector -> Trace store: e.g. Tempo, Jaeger
Metrics store -> Dashboards: Grafana
Log store -> Dashboards
Trace store -> Dashboards
Metrics store -> Alertmanager: SLO burn-rate rules
Alertmanager -> On-call engineer: page or ticket
note: The collector decouples applications from backends, and can sample, filter and enrich data on the way.
```

### What to measure: golden signals, RED and USE

For **services**, Google's SRE book recommends the **four golden signals**: **latency** (separating successful from failed requests, since fast errors skew averages), **traffic**, **errors** and **saturation** (how full the most constrained resource is). The closely related **RED** method is Rate, Errors, Duration per endpoint. For **resources** like CPUs, disks and queues, the **USE** method checks Utilisation, Saturation and Errors.

Always look at latency **percentiles**, not averages. If the average is 120 ms but the 99th percentile (p99) is 3 seconds, one request in a hundred is painfully slow, and a single page that makes many backend calls hits that slow tail far more often than 1% of the time.

## SLIs, SLOs and SLAs

- A **service level indicator (SLI)** is a measurement of user experience, best expressed as a ratio of good events to total events. Examples: the proportion of checkout requests that return a non-5xx response; the proportion of search requests that complete in under 300 ms; the proportion of orders whose confirmation email arrives within 5 minutes.
- A **service level objective (SLO)** is a target for an SLI over a window: "99.9% of checkout requests succeed, measured over a rolling 30 days."
- A **service level agreement (SLA)** is a contract with customers that specifies consequences, typically service credits, if a promised level is missed. SLAs are set looser than internal SLOs so you get warning before you owe money.

Good SLIs measure what users feel, as close to the user as practical (at the load balancer or from client telemetry rather than from inside one server). CPU usage is not an SLI; users do not care about your CPU.

> **Tip:** Do not aim for 100%. Users cannot tell 99.99% from 100% because their own Wi-Fi and phones fail more often than that, each extra nine costs dramatically more, and a 100% target forbids all change. Pick the lowest target that keeps users happy.

## Error budgets

If the SLO is 99.9%, then 0.1% of requests (or time) is allowed to fail. That allowance is the **error budget**. Over 30 days, 0.1% of time is 30 × 24 × 60 × 0.001 = **43.2 minutes**. In request terms, with 10 million requests a month, the budget is 10,000 failed requests.

| SLO | Allowed downtime per 30 days |
|---|---|
| 99% | 7.2 hours |
| 99.5% | 3.6 hours |
| 99.9% | 43.2 minutes |
| 99.95% | 21.6 minutes |
| 99.99% | 4.3 minutes |

The error budget turns reliability from an argument into a number both product and SRE teams agree on. While budget remains, ship features quickly; that risk is what the budget is for. When it is spent, an agreed **error budget policy** applies: for example, pause risky launches and prioritise reliability work until the service is back within its SLO.

The **burn rate** is how fast you are spending the budget relative to plan. A burn rate of 1 uses exactly the whole budget over the window; a burn rate of 10 would exhaust a 30-day budget in 3 days. It is simply the current error rate divided by the budget fraction:

```python
def error_budget(slo, window_days, error_rate):
    budget_fraction = 1 - slo                        # e.g. 0.001 for 99.9%
    allowed_minutes = window_days * 24 * 60 * budget_fraction
    burn_rate = error_rate / budget_fraction         # 1.0 = spending exactly on schedule
    days_to_exhaust = window_days / burn_rate if burn_rate > 0 else float("inf")
    return allowed_minutes, burn_rate, days_to_exhaust

mins, burn, days = error_budget(0.999, 30, 0.005)    # 0.5% of requests failing right now
print(f"{mins:.1f} min budget, burn rate {burn:.1f}, exhausted in {days:.1f} days")
```

```cpp
#include <cstdio>

int main() {
    double slo = 0.999, windowDays = 30, errorRate = 0.005;
    double budgetFraction = 1 - slo;
    double allowedMinutes = windowDays * 24 * 60 * budgetFraction;
    double burnRate = errorRate / budgetFraction;
    double daysToExhaust = windowDays / burnRate;
    std::printf("%.1f min budget, burn rate %.1f, exhausted in %.1f days\n",
                allowedMinutes, burnRate, daysToExhaust);
}
```

```java
public class ErrorBudget {
    public static void main(String[] args) {
        double slo = 0.999, windowDays = 30, errorRate = 0.005;
        double budgetFraction = 1 - slo;
        double allowedMinutes = windowDays * 24 * 60 * budgetFraction;
        double burnRate = errorRate / budgetFraction;
        double daysToExhaust = windowDays / burnRate;
        System.out.printf("%.1f min budget, burn rate %.1f, exhausted in %.1f days%n",
                allowedMinutes, burnRate, daysToExhaust);
    }
}
```

```javascript
function errorBudget(slo, windowDays, errorRate) {
  const budgetFraction = 1 - slo;
  const allowedMinutes = windowDays * 24 * 60 * budgetFraction;
  const burnRate = errorRate / budgetFraction;
  const daysToExhaust = burnRate > 0 ? windowDays / burnRate : Infinity;
  return { allowedMinutes, burnRate, daysToExhaust };
}

const r = errorBudget(0.999, 30, 0.005);
console.log(`${r.allowedMinutes.toFixed(1)} min budget, burn rate ${r.burnRate.toFixed(1)}, exhausted in ${r.daysToExhaust.toFixed(1)} days`);
```

## Alerting that respects people's sleep

Good alerts are **urgent, actionable and about user-visible symptoms**. "Error rate on checkout is burning the monthly budget fast" is a good page. "CPU on one node at 85%" is not: maybe users are fine, maybe autoscaling will handle it, and nobody knows what to do at 3 a.m. Put causes on dashboards and in tickets; page on symptoms.

**Burn-rate alerts** are the modern way to alert on SLOs. Page when the budget is burning fast over both a long and a short window, so the alert fires quickly for big outages and also resets quickly once the problem is fixed. The Google SRE workbook suggests, for a 30-day SLO, paging when 2% of the budget is spent in one hour (burn rate 14.4) or 5% in six hours (burn rate 6), and opening a ticket for slower burns such as 10% in three days (burn rate 1).

```yaml
groups:
  - name: checkout-slo
    rules:
      - alert: CheckoutErrorBudgetFastBurn
        expr: |
          (
            sum(rate(http_requests_total{job="checkout",code=~"5.."}[1h]))
            / sum(rate(http_requests_total{job="checkout"}[1h]))
          ) > (14.4 * 0.001)
          and
          (
            sum(rate(http_requests_total{job="checkout",code=~"5.."}[5m]))
            / sum(rate(http_requests_total{job="checkout"}[5m]))
          ) > (14.4 * 0.001)
        labels:
          severity: page
        annotations:
          summary: "Checkout is burning its 99.9% error budget about 14x too fast"
          runbook: "https://wiki.example.com/runbooks/checkout-errors"
```

Every page should link to a **runbook**: what this alert means, how to confirm impact, first mitigation steps and who to escalate to. Review alerts regularly and delete or fix any that fire without needing action; **alert fatigue** trains people to ignore pages, including the real ones.

## Incident response

An **incident** is any unplanned event that degrades service for users. The priorities, in order: **restore service, communicate, then understand**. Mitigation first (roll back, fail over, scale out, switch off a feature flag), root cause later.

```seq
title: Lifecycle of a production incident
actors: Monitoring, On-call, Incident lead, Team, Status page
Monitoring -> On-call: page: checkout fast burn
On-call -> On-call: acknowledge, confirm user impact
On-call -> Incident lead: declare SEV-2, open incident channel
Incident lead -> Team: assign roles: ops, comms, scribe
Incident lead -> Status page: investigating degraded checkout
Team -> Team: mitigate: roll back the 14:05 deploy
Team --> Incident lead: error rate back to normal
Incident lead -> Status page: resolved, monitoring
note: The incident ends when users are no longer affected; the postmortem and follow-up actions come next.
```

Key practices:

- **Severity levels** (for example SEV-1 for a full outage or data loss, down to SEV-4 for minor issues) decide who gets pulled in and how fast.
- **Clear roles**: the **incident commander** coordinates and makes decisions but does not debug; an operations lead works the problem; a communications lead updates stakeholders and the status page; a scribe keeps a timeline.
- **One incident channel** and regular updates, even if the update is "still investigating, next update in 30 minutes".
- **Recent changes first**: most incidents follow a deploy, config change or traffic shift. Make rollback fast and boring.

## Blameless postmortems

After a significant incident, write a **postmortem**. "Blameless" means you assume everyone acted reasonably given what they knew at the time, and look for the system conditions that allowed a mistake to cause harm. If one engineer could take down production with one command, the problem is the system that allowed it, not the engineer. People who fear blame hide information, and then nobody learns.

A good postmortem includes:

1. **Summary** and **impact** (who was affected, for how long, how much error budget was spent).
2. **Timeline** from first trigger to detection, mitigation and resolution, with timestamps.
3. **Root cause and contributing factors**. Complex failures usually have several; techniques such as "five whys" help but should not stop at "human error".
4. **What went well and what went poorly**, including detection and response.
5. **Action items**, each with an owner and a due date, focused on prevention, faster detection and faster recovery. Track them to completion; a postmortem without finished action items is just a story.

## On-call and toil

Healthy on-call has a sensible **rotation** (enough people that each is on call perhaps one week in several), a primary and secondary, clear **escalation** paths, runbooks, compensation or time off, and a **handover** at each shift change. The SRE book suggests aiming for no more than a couple of incidents per 12-hour shift, so there is time to handle each one properly and follow up.

**Toil** is manual, repetitive, automatable work that scales with the service and has no lasting value: restarting a stuck job by hand every week, manually rotating certificates. SRE teams cap toil (Google targets keeping it under 50% of an SRE's time) and invest the rest in engineering it away.

## Chaos engineering

**Chaos engineering** is running deliberate, controlled experiments that inject failure, to build confidence that the system withstands real-world turbulence. It is a scientific method, not random breakage:

1. Define the **steady state** in terms of business metrics (orders per minute, SLI values).
2. Form a **hypothesis**: "if one availability zone loses its app instances, checkout success stays above 99.9%."
3. **Inject** a realistic failure: kill instances or pods, add latency to a dependency, drop packets, exhaust a disk, fail over a database.
4. **Minimise the blast radius**: start in staging or with a small slice of production traffic, with a stop button and monitoring in place.
5. **Learn and fix** whatever the experiment revealed, then automate the experiment so it keeps running.

Netflix's Chaos Monkey, which randomly terminated production instances, popularised the idea. Many teams start with **game days**: scheduled sessions where the team simulates an outage and practises the response, testing runbooks and alerting as much as the software.

## Interview questions

**Q:** What is the difference between an SLI, an SLO and an SLA?

An SLI is a measured indicator of service quality, such as the fraction of requests that succeed. An SLO is the internal target for that indicator over a window, such as 99.9% over 30 days. An SLA is an external contract with consequences if a level is missed, usually set looser than the SLO.

**Q:** How much downtime does a 99.9% monthly SLO allow?

About 43 minutes in a 30-day month: 30 × 24 × 60 × 0.001 = 43.2 minutes. For 99.99% it is about 4.3 minutes.

**Q:** What is an error budget and how is it used?

It is the amount of unreliability the SLO permits, 1 minus the SLO. While budget remains, teams can ship and take risks; when it is exhausted, an agreed policy shifts effort to reliability, for example freezing risky releases. It aligns product and reliability goals with a shared number.

**Q:** What should you alert on?

User-visible symptoms that need urgent human action, ideally SLO burn rates over multiple windows. Causes like high CPU belong on dashboards or in low-priority tickets. Every page should be actionable and link to a runbook.

**Q:** Why use percentiles instead of averages for latency?

Averages hide the slow tail. A low average can coexist with a p99 of several seconds, and pages that make many backend calls are very likely to hit that tail. Percentiles show what real users experience.

**Q:** What happens in a blameless postmortem?

The team reconstructs the timeline, impact, root cause and contributing factors, focusing on system and process weaknesses rather than individual fault, and agrees owned, dated action items to prevent recurrence and improve detection and recovery.

**Q:** Metrics, logs and traces: when do you use each?

Metrics for dashboards, trends and alerting because they are cheap and fast to aggregate; logs for detailed records of individual events when debugging; traces to see how a single request flows across services and where its time goes. They are most useful when linked by shared IDs and labels.

**Q:** What is chaos engineering?

Deliberately injecting controlled failures, such as killing instances or adding latency, to test a hypothesis about how the system behaves, starting with a small blast radius. It reveals weaknesses before real incidents do.

## Further reading

- [Google SRE book (free online)](https://sre.google/sre-book/table-of-contents/)
- [The Site Reliability Workbook (free online)](https://sre.google/workbook/table-of-contents/)
- [OpenTelemetry documentation](https://opentelemetry.io/docs/)
- [Prometheus overview](https://prometheus.io/docs/introduction/overview/)
- [Principles of Chaos Engineering](https://principlesofchaos.org/)
