---
title: Testing fundamentals - SDLC, STLC and writing a good bug report
summary: Where testing fits in the software life cycle, verification versus validation, the levels and types of testing, severity versus priority, and how to write a bug report a developer can act on.
level: beginner
minutes: 11
---
Every QA and SDET interview starts here. After this article you will be able to explain where testing sits in a project, tell verification from validation without mixing them up, name the levels and types of testing with an example of each, sort bugs by severity and priority, and write a bug report that gets fixed instead of bounced back.

## Why testing exists

Imagine a food delivery app that adds a "Reorder" button. The developer clicks it once, sees the old order in the cart, and ships it. In production, users with an expired coupon get a 500 error, users whose restaurant closed see an empty cart with no message, and the button double-charges anyone who taps it twice quickly.

None of these are exotic. They are the cases nobody thought about. Testing is the discipline of thinking about them on purpose, before users do. A tester's job is not to "prove the software works" (you can never prove that) but to find information about risk: what breaks, how badly, and how likely it is. A useful principle from the ISTQB syllabus says it well: testing shows the presence of defects, not their absence.

Three words get mixed up, so fix them now:

- An **error** (or mistake) is a human action, such as misreading a requirement.
- A **defect** (bug, fault) is the resulting flaw in code or a document.
- A **failure** is what you observe when the defect runs: the wrong total, the crash.

A defect can sit in code for years without causing a failure if nobody runs that path.

## SDLC and where testing fits

The **software development life cycle (SDLC)** is the set of phases a product goes through: requirements, design, implementation, testing, deployment and maintenance. In the old **waterfall** model these happen one after another, and testing comes near the end. The problem is cost: a misunderstanding found in requirements costs a conversation; the same misunderstanding found after release costs a hotfix, a support backlog and lost trust.

The **V-model** pairs each development phase with a test level. Requirements are paired with acceptance testing, system design with system testing, detailed design with integration testing, and coding with unit testing. The point is that you plan each level of tests at the same time as the matching phase, not after the code is done.

In **agile** teams, all phases happen inside every sprint. Testers review stories before they are built, automate checks while the feature is developed, and test continuously. This idea of testing earlier is called **shift-left testing**. Its partner, **shift-right**, means learning from production: monitoring, feature flags, canary releases and A/B tests.

## STLC: the testing life cycle

The **software testing life cycle (STLC)** describes the testing work itself. Interviewers often ask you to list its phases and what comes out of each.

```flow
title: Software testing life cycle (STLC)
Requirement analysis -> Test planning: testable requirements list
note: Testers question requirements early. "What happens if the coupon expired?" is cheaper to ask now.
Test planning -> Test case design: test plan, scope, estimates
Test case design -> Environment setup: test cases, test data
Environment setup -> Test execution: ready environment, smoke test passed
Test execution -> Test closure: results, bug reports
note: Closure produces a summary report, metrics and lessons learned for the next cycle.
Test execution -> Test case design: new cases from bugs found
```

| Phase | Main output |
|---|---|
| Requirement analysis | List of testable requirements, open questions, a traceability matrix started |
| Test planning | Test plan: scope, approach, tools, schedule, risks, entry and exit criteria |
| Test case design | Test cases, test data, automation scripts |
| Environment setup | A test environment that mirrors production closely enough, plus a smoke test |
| Test execution | Executed cases, logged defects, retests and regression runs |
| Test closure | Summary report, metrics, lessons learned |

**Entry criteria** say when a phase may start (for example, "build deployed and smoke test passed"). **Exit criteria** say when it is done (for example, "all critical cases passed, no open severity-1 bugs"). A **requirements traceability matrix (RTM)** maps each requirement to the tests that cover it, so you can show that nothing was missed.

## Verification versus validation

This is the most asked definition in QA interviews.

- **Verification** asks "are we building the product right?" It checks the work against its specification. It is often static: reviews, walkthroughs, inspections, static analysis. Reviewing a design document against the requirements is verification.
- **Validation** asks "are we building the right product?" It checks that the product meets the user's real need, usually by running it: system testing, user acceptance testing, beta tests.

A product can pass verification and fail validation. If the spec says "export as PDF" and you build a perfect PDF export, verification passes. If the accountants who use it actually needed Excel, validation fails.

Related terms: **static testing** examines work products without executing them (reviews, linters); **dynamic testing** executes the code.

## Levels of testing

Levels describe how much of the system a test covers.

1. **Unit testing**: one function or class in isolation, usually written by developers. Fast and precise.
2. **Integration testing**: units or services working together, such as your code talking to a real database or another service's API. Approaches include big bang (everything at once), top-down (with **stubs** standing in for lower modules) and bottom-up (with **drivers** calling lower modules).
3. **System testing**: the whole application end to end, against the requirements, in an environment like production.
4. **Acceptance testing**: the customer or product owner checks it meets their needs. **Alpha** testing happens in-house; **beta** testing is with real users outside.

## Types of testing

Types describe what you are testing for. They cut across levels.

**Functional testing** checks what the system does: a correct login, a correct total. **Non-functional testing** checks how well it does it: performance, security, usability, accessibility, compatibility, reliability.

A few types every fresher should be able to define:

- **Smoke testing**: a quick, shallow check that a new build's most important paths work at all, so it is worth testing further. "Does the app start, can I log in, does the home page load?"
- **Sanity testing**: a quick, narrow check after a small change or fix that the changed area behaves sensibly.
- **Regression testing**: re-running existing tests to make sure a change did not break something that used to work. This is the main thing automation pays for.
- **Retesting** (confirmation testing): running the exact failed test again after the fix, to confirm the bug is gone.
- **Exploratory testing**: designing and executing tests at the same time, guided by what you learn. Usually time-boxed in sessions with a charter such as "explore checkout with expired payment methods for 45 minutes".
- **Black-box testing** uses only the inputs and outputs. **White-box testing** uses knowledge of the code, for example aiming for branch coverage. **Grey-box** mixes the two.

> **Common mistake:** saying smoke and sanity are the same. Smoke is broad and shallow on a fresh build; sanity is narrow and focused on a changed area. Many teams blur the words, so say what you mean in the interview.

## Severity versus priority

**Severity** is how much damage the defect does to the system. **Priority** is how soon it should be fixed. Testers usually set severity; the product owner or lead sets priority, because priority depends on business context.

| Example | Severity | Priority |
|---|---|---|
| Payment succeeds but order is not created | High | High |
| Company name misspelled on the home page | Low | High |
| App crashes when exporting a report used by one internal team once a year | High | Low |
| Tooltip text slightly misaligned on an old settings page | Low | Low |

The two "mixed" rows are the ones interviewers want. A typo on the home page hurts nothing technically but embarrasses the brand in front of every visitor, so fix it today. A crash in a rarely used path is serious, but it can wait for the next release if few people hit it and a workaround exists.

## The bug life cycle

A defect moves through states. Tools such as Jira let teams customise them, but a typical flow is: **New**, **Assigned**, **Open** (being worked on), **Fixed**, **Ready for retest**, **Retest**, then either **Closed** or **Reopened**. Side exits include **Rejected** (not a bug), **Duplicate**, **Deferred** (fix later) and **Cannot reproduce**.

## Writing a good bug report

A bug report is a small piece of persuasion. The developer is busy; if they cannot reproduce it in five minutes, it goes back to you. Here is a weak report:

```text
Reorder not working. Please fix ASAP.
```

And a strong one:

```text
Title: Reorder button charges the card twice when tapped twice within 1 second

Environment: Android app 5.12.0 (build 4411), Pixel 7, Android 14, staging
Severity: High    Priority: (for PM to set)

Preconditions: logged in as test user qa_payer_03, one past order from "Dosa Corner",
saved UPI payment method.

Steps to reproduce:
1. Open Orders > Past orders.
2. Tap "Reorder" on the Dosa Corner order.
3. On the payment screen, tap "Pay Rs 240" twice quickly.

Expected: one payment of Rs 240 and one new order.
Actual: two payments of Rs 240 (transaction IDs T81923, T81924) and one order.

Frequency: 4 out of 5 attempts.
Attachments: screen recording, payment-service log lines 10:41:03-10:41:05 IST.
Notes: Single tap works correctly. Web checkout does not show the problem.
```

What makes it strong: a specific title that states the symptom and the trigger, exact environment and build, preconditions and test data, numbered steps, expected versus actual, how often it happens, evidence, and what you already ruled out. One bug per report. Neutral tone: describe the behaviour, never the developer.

> **Tip:** before filing, reproduce it once more from a clean state and search for duplicates. "Cannot reproduce" and "duplicate" are the two most common ways a report dies.

## The seven testing principles

The ISTQB Foundation syllabus lists seven principles that interviewers like to quote:

1. Testing shows the presence of defects, not their absence.
2. Exhaustive testing is impossible, so we prioritise by risk.
3. Early testing saves time and money.
4. Defects cluster together: a few modules usually hold most bugs.
5. Tests wear out (the "pesticide paradox"): running the same tests finds fewer new bugs, so refresh them.
6. Testing is context dependent: a banking app and a game need different testing.
7. Absence of errors is a fallacy: bug-free software that does not meet user needs is still a failure.

## Interview questions

**Q:** What is the difference between verification and validation?

Verification checks that we are building the product right, against its specification, often through reviews and static analysis. Validation checks that we are building the right product for the user, usually by executing it in system and acceptance testing. A product can satisfy its spec and still fail validation if the spec missed the real need.

**Q:** Give an example of a high-severity, low-priority bug and a low-severity, high-priority bug.

A crash in an annual report used by one internal team is high severity but can wait, so low priority. A misspelled brand name on the home page is low severity but high priority because every visitor sees it. Severity measures impact on the system; priority is a business decision about when to fix.

**Q:** What is the difference between smoke and sanity testing?

Smoke testing is a broad, shallow check on a new build that the critical paths work, deciding whether the build is worth testing further. Sanity testing is a narrow check after a small change or fix that the affected area behaves sensibly. Both are quick; they differ in breadth and trigger.

**Q:** What is regression testing and why is it automated?

Regression testing re-runs existing tests after a change to catch things that used to work and now do not. The suite grows with every release and must run often, so doing it by hand becomes slow and error-prone. Automation makes it cheap to run on every commit.

**Q:** What are the phases of the STLC?

Requirement analysis, test planning, test case design, environment setup, test execution and test closure. Each has entry and exit criteria and produces outputs such as a test plan, test cases, defect reports and a closure report.

**Q:** What goes into a good bug report?

A clear title with symptom and trigger, environment and build, preconditions and test data, numbered steps, expected and actual results, frequency, severity, and evidence such as screenshots or logs. It should describe one bug, be reproducible by someone else, and stay neutral in tone.

**Q:** What is the difference between retesting and regression testing?

Retesting runs the specific failed test again after a fix to confirm that bug is gone. Regression testing runs a broader set of existing tests to confirm the fix, or any change, did not break other features. Retesting is targeted; regression is protective.

## Further reading

- [ISTQB Glossary of testing terms](https://glossary.istqb.org/)
- [Software testing on Wikipedia](https://en.wikipedia.org/wiki/Software_testing)
- [Martin Fowler: The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html)
