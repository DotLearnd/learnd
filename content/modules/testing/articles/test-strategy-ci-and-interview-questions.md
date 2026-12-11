---
title: Test strategy, testing in CI and SDET interview questions
summary: How to decide what to test with risk-based testing, what goes into a test plan, which quality metrics mean something, how tests run in a CI pipeline, and how to answer "how would you test a pen, a lift or a URL shortener".
level: intermediate
minutes: 15
---
Senior QA and SDET interviews move from "write a test" to "how would you test this product". The interviewer wants to see judgement: what you would test first, what you would automate, where tests run, and how you would know quality is improving. After this article you can build a risk-based strategy, outline a test plan, pick honest metrics, design a CI pipeline for tests, and handle the classic open-ended "how would you test X" questions.

## Risk-based testing

You never have time to test everything equally. A UPI payments app has a "change profile photo" feature and a "send money" feature. Both deserve tests; they do not deserve the same tests.

**Risk = likelihood of failure x impact of failure.** For each feature or area, rate both, roughly:

- **Likelihood** goes up with complexity, new or heavily changed code, many integrations, an inexperienced team on that area, and a history of bugs (defects cluster).
- **Impact** goes up with money, data loss, security, legal or regulatory exposure, the number of users affected, and whether a workaround exists.

| Area | Likelihood | Impact | Priority |
|---|---|---|---|
| Send money (new retry logic this release) | High | High | Test first, deepest, automate, add monitoring |
| Login with OTP | Medium | High | Strong regression suite, security tests |
| Transaction history filters | Medium | Medium | Functional tests, some automation |
| Profile photo upload | Low | Low | Light checks, exploratory |

Risk drives three decisions: the **order** you test in, the **depth** (techniques, number of cases, non-functional tests), and what you **automate** for regression. It also gives you an answer when the release date is fixed and time runs out: you have already tested the highest-risk areas, and you can state exactly what was tested lightly.

## The test plan

A **test strategy** is the general approach, often organisation-wide: levels of testing, automation approach, tools, environments. A **test plan** applies it to one project or release. Standards such as ISO/IEC/IEEE 29119-3 describe the contents; in practice a useful plan answers:

- **Scope**: what is in and explicitly out (for example, "the iPad layout is out of scope this release").
- **Approach**: levels and types of testing, techniques, what is automated and what is manual and exploratory.
- **Risks and mitigations**, product and project (for example, "the payment sandbox is unstable; mitigate with stubs plus a daily real-sandbox run").
- **Environments and test data**: where tests run and how data is created and reset.
- **Entry and exit criteria**: for example, exit when all high-risk cases pass, no open critical or high-severity defects, and regression has passed on the release candidate.
- **Schedule, roles and responsibilities.**
- **Deliverables**: test cases, automation, reports.

In agile teams the plan is often a short page per release plus acceptance criteria per story. What matters is that scope, risks and exit criteria are written down and agreed.

## Quality metrics that mean something

Metrics are useful when they drive a decision and dangerous when they become targets. Interviewers like candidates who know both.

| Metric | What it tells you | How it misleads |
|---|---|---|
| **Defect leakage / escaped defects**: bugs found in production per release | How many bugs slip past testing; the most honest outcome metric | Depends on users reporting them |
| **Defect removal efficiency (DRE)**: defects found before release / (before + after) x 100 | Share of bugs caught in-house; 90 found before and 10 after gives 90% | Counting rules vary between teams |
| **Defect density**: defects per module or per thousand lines | Which areas are risky, so you test them harder | Punishes teams that log bugs honestly |
| **Test pass rate** per run | Health of a build | 100% means nothing if tests check little |
| **Code coverage** | Which code no test touched | High coverage with weak assertions |
| **Automation coverage**: share of regression cases automated | Progress of the automation effort | Automating low-value cases inflates it |
| **Flaky test rate** | Trust in the suite | Hidden if failures are auto-retried silently |
| **Pipeline duration** | Feedback speed for developers | Can be cut by deleting useful tests |
| **Mean time to detect / restore** | How fast production problems are found and fixed | Needs good monitoring to measure |

> **Common mistake:** judging testers by number of bugs logged. It rewards splitting one bug into five and discourages preventing bugs early, which is the most valuable thing a tester does.

## Testing in CI

**Continuous integration (CI)** means every change is merged to the main branch frequently and verified automatically by a pipeline. Tests are arranged so that the fastest, most precise checks run first and give feedback in minutes, and slower checks run later or on a schedule.

```flow
title: Tests in a CI/CD pipeline
Commit -> Lint and unit tests: every push, under 10 minutes
note: Fast checks first. A failure here goes straight back to the developer with an exact location.
Lint and unit tests -> Build artifact: image tagged with commit
Build artifact -> Integration tests: real DB in containers
Integration tests -> Contract tests: verify consumer pacts
Contract tests -> Deploy to staging
Deploy to staging -> E2E smoke: critical journeys only
E2E smoke -> Canary release: small share of users
Canary release -> Full rollout: error rate and latency healthy
note: Production monitoring and alerts are the last safety net, not a replacement for tests.
Nightly schedule -> Full regression: long UI, performance, security scans
```

Principles that make this work:

- **Fail fast and cheap.** Linters, static analysis and unit tests on every push. If they fail, nothing else runs.
- **Gate merges on reliable tests only.** A flaky test that blocks merges teaches everyone to click "re-run". Quarantine flakes.
- **Run the same tests locally and in CI**, with the same commands and containerised dependencies, so "works on my machine" disappears.
- **Parallelise and shard** slow stages; cache dependencies.
- **Keep artefacts**: test reports (JUnit XML is the common format CI tools read), screenshots, videos, traces, logs.
- **Make the pipeline the source of truth** for release readiness: a release candidate is the exact artefact that passed every stage.
- **Shift right too**: feature flags, canary releases and monitoring catch what tests did not, and production incidents should turn into new regression tests.

A minimal job definition in GitHub Actions looks like this (GitLab CI, Jenkins and others have equivalents):

```yaml
name: tests
on: [push, pull_request]
jobs:
  unit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install -r requirements.txt
      - run: pytest -q --junitxml=reports/unit.xml
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: unit-report
          path: reports/
```

(Action versions change over time; check the current major versions when you write a real pipeline.)

## How to answer "How would you test X?"

These questions have no single right answer. The interviewer is grading structure and judgement. A reliable shape:

1. **Clarify**: who uses it, for what, under what constraints. Ask two or three questions, then state assumptions.
2. **Functional tests**: the core purpose, then edge cases and negative cases.
3. **Non-functional tests**: performance, reliability, usability, accessibility, security, compatibility.
4. **Prioritise** by risk and say what you would automate.

### How would you test a pen?

Clarify first: is it a ballpoint, gel or fountain pen? Who is it for: students, a bank counter, astronauts? Price point? Then:

- **Functional**: it writes; ink flows from the first stroke; line thickness matches the spec; the click or cap mechanism works; the refill can be replaced if it is designed to be.
- **Boundary and durability**: how many metres of line before the ink runs out (against the claim); the click mechanism after 10,000 clicks; writing at different angles and upside down.
- **Environment**: hot car, cold weather, high altitude in an aircraft (leakage), humidity; does the ink smudge, fade in sunlight, survive water?
- **Surfaces**: plain paper, glossy paper, cheque paper (is the ink tamper-resistant for a bank?).
- **Usability and safety**: grip comfort in long exam sessions, left-handed use and smudging, cap with an air hole for child safety, non-toxic ink.
- **Packaging and compliance**: labels, certifications.

Finish with priorities: for a student pen, smooth writing, ink life and price; for a bank, ink permanence and tamper resistance.

### How would you test a lift?

Model it with states and transitions (idle, moving, doors open, doors closing), test every valid transition and dangerous invalid ones (doors opening while moving), boundaries on weight capacity, door obstruction, emergency stop, alarm and intercom, power failure and fire mode, scheduling of many calls at once, and accessibility. The test design techniques article walks through this in detail.

### How would you test a URL shortener?

Clarify: public or internal? Custom aliases? Expiry? Analytics? Expected scale? Then:

- **Functional**: shortening a valid URL returns a short code; visiting it redirects (301 or 302, as designed) to the original; the same long URL twice gives the same or a new code, per spec; custom aliases work and collisions are rejected; expired links return 404 or 410.
- **Input validation**: invalid URLs, very long URLs (around 2,000 characters and beyond), Unicode and internationalised domains, URLs with query strings and fragments preserved exactly, `javascript:` and `data:` schemes rejected.
- **Security**: open-redirect and phishing abuse (blocklists, malware scanning), no guessable sequential codes if links should be private, rate limiting on creation, authorisation on analytics and deletion.
- **Performance**: redirects are read-heavy, so test p99 redirect latency at peak and cache behaviour; creation throughput; behaviour when the database is slow.
- **Reliability and data**: links survive restarts and failover; no two URLs ever get the same code under concurrent creation (a race condition test).
- **Analytics**: click counts are accurate under concurrency and bots are handled as designed.

Then say what you would automate: API tests for creation, redirect and validation in CI; a load test on the redirect path; a concurrency test for code uniqueness.

### Other classics

The same shape works for a vending machine (state transitions, coins and change as boundaries, out-of-stock, power cut mid-transaction), a login page (see the test design article), a search box (relevance, empty and very long queries, typos, special characters, performance), and a chat app (delivery order, offline sending, read receipts, group size limits, notification behaviour).

## What else SDET interviews include

Expect a coding round at an easier DSA level than SDE interviews: strings, arrays, hash maps, and practical tasks such as parsing a log file, finding duplicate records, or validating a JSON response. Expect to write an automation framework skeleton (page objects, config, test data, reporting) and to discuss how you would make it run in parallel in CI. And expect questions about a bug you found that you are proud of, which is a good place for a story about a high-risk area you tested deliberately.

## Interview questions

**Q:** What is risk-based testing?

Prioritising testing effort by risk, where risk is the likelihood of a failure multiplied by its impact. High-risk areas such as payments or newly rewritten code are tested first, most deeply and get the most automation. It also lets you state clearly what was tested lightly when time runs out.

**Q:** What is the difference between a test strategy and a test plan?

A test strategy is a high-level, often organisation-wide approach: levels, types, tools, automation and environments. A test plan applies it to a specific project or release, with scope, risks, schedule, resources, and entry and exit criteria.

**Q:** Which quality metrics would you track?

Escaped defects per release and defect removal efficiency for outcomes, flaky test rate and pipeline duration for suite health, and defect density by module to find risky areas. I would avoid using bug counts to judge people, because that creates the wrong incentives.

**Q:** How do you decide which tests run on every commit and which run nightly?

Fast, reliable, precise tests such as lint, unit and key integration tests run on every commit and gate merges. Slow or broad tests such as full UI regression, long performance runs and security scans run nightly or before a release. A small end-to-end smoke set runs after each deployment to staging.

**Q:** How would you test a URL shortener?

Clarify scope, then test creation and redirection, custom aliases, expiry and analytics. Add input validation for malformed, long and dangerous URLs, security checks for open redirects and abuse, concurrency tests for code uniqueness, and load tests on the redirect path. Automate the API and concurrency tests in CI.

**Q:** What would you do if the release date is fixed and testing is not finished?

Make sure the highest-risk areas are covered first, then report clearly what is tested, what is not and the remaining risk, so the product owner can decide. Options include releasing behind a feature flag, a canary rollout, or deferring the untested feature.

**Q:** What is defect removal efficiency?

The percentage of all defects that were found before release: defects found before release divided by defects found before plus after, times 100. If 90 bugs were caught in testing and 10 escaped to production, DRE is 90%.

## Further reading

- [Martin Fowler: Continuous Integration](https://martinfowler.com/articles/continuousIntegration.html)
- [GitHub Actions documentation](https://docs.github.com/en/actions)
- [Google Testing Blog: Flaky tests at Google and how we mitigate them](https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html)
- [ISTQB Glossary of testing terms](https://glossary.istqb.org/)
