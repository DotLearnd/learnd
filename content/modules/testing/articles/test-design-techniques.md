---
title: Test design techniques - partitions, boundaries, decision tables and more
summary: How to pick a small set of test cases that finds most bugs, using equivalence partitioning, boundary value analysis, decision tables, state transition testing and pairwise testing, with worked examples for a login form and a lift.
level: beginner
minutes: 13
---
"Write test cases for this login page" is one of the most common QA interview prompts. Weak answers list random cases. Strong answers name a technique, apply it, and explain why those cases are enough. After this article you will be able to do that with five black-box techniques, and you will see them applied to a login form, a delivery fee rule and a lift.

## The problem: you cannot test everything

A password field that accepts 8 to 20 characters from about 90 printable characters has more possible inputs than there are atoms in a planet. Even a single age field that accepts 0 to 120 has 121 valid values plus infinitely many invalid ones. Exhaustive testing is impossible, so test design is about choosing a small set of cases where each case earns its place by covering a group of behaviours or a likely mistake.

The techniques below are **black-box**: you derive tests from the requirements, not from the code.

## Equivalence partitioning

Start with a rule: "Age must be between 18 and 60 to open an account."

Would the system treat 25 and 40 differently? Almost certainly not; the code has one branch for "valid age". So testing both is a waste. Equivalence partitioning splits inputs into groups (**partitions**, or classes) that the system should treat the same way, and tests one value from each.

For the age rule:

| Partition | Example value | Expected |
|---|---|---|
| Below range (< 18) | 10 | Rejected |
| In range (18 to 60) | 35 | Accepted |
| Above range (> 60) | 75 | Rejected |
| Not a number | "abc" | Rejected with message |
| Empty | "" | Rejected with message |

Five cases instead of infinitely many. Notice the invalid partitions: non-numeric, empty, negative, decimal. Bugs love these.

> **Tip:** test invalid partitions one at a time. If one case has both an empty name and an invalid age, and the form shows an error, you do not know which check fired. The other might be broken.

## Boundary value analysis

Partitioning assumes the code draws the line in the right place. Developers often get the line slightly wrong: `age > 18` instead of `age >= 18`. That kind of off-by-one bug lives exactly at the edges, so **boundary value analysis (BVA)** tests the values at and next to each boundary.

For 18 to 60:

- **Two-value BVA**: the boundary and the closest value on the other side: 17, 18, 60, 61.
- **Three-value BVA**: the boundary and both neighbours: 17, 18, 19, 59, 60, 61.

If the code says `age > 18`, the test with 18 fails, and you have found the bug that partitioning alone would likely miss with its "35".

Boundaries are not only numbers. Think of string lengths (a password of 7, 8, 20 and 21 characters), list sizes (an empty cart, one item, the maximum items), dates (31 December to 1 January, 28 and 29 February in a leap year), and money (Rs 498.99, Rs 499, Rs 499.01 against a Rs 499 free-delivery threshold).

## Worked example: a login form

Requirements: email and password are required. Password is 8 to 20 characters. After 5 wrong passwords in a row, the account is locked for 15 minutes. Combining techniques gives a compact, defensible set:

| # | Case | Technique | Expected |
|---|---|---|---|
| 1 | Registered email, correct password | Partition (valid) | Logged in |
| 2 | Registered email, wrong password | Partition (invalid) | Generic error, no hint which field is wrong |
| 3 | Unregistered email | Partition (invalid) | Same generic error |
| 4 | Empty email / empty password (separately) | Partition (invalid) | Field-level "required" |
| 5 | Email with spaces around it, upper-case letters | Error guessing | Trimmed and matched case-insensitively, if the spec says so |
| 6 | Password of 7, 8, 20, 21 characters on sign-up | BVA | 7 and 21 rejected |
| 7 | 4 wrong then correct | BVA on lockout | Logged in, counter resets |
| 8 | 5 wrong, then correct | BVA on lockout | Locked, even with the right password |
| 9 | Locked account after 14 and 16 minutes | BVA on time | Still locked, then unlocked |
| 10 | Password field | Security | Masked, not in URL, not in logs; paste allowed or not per spec |
| 11 | SQL-like input such as `' OR '1'='1` | Error guessing | Treated as text, login fails |
| 12 | Press Enter to submit, use Tab order, screen reader labels | Usability, accessibility | Works with keyboard only |

Then mention what you would test beyond the form: rate limiting from one IP, "remember me" cookie expiry, behaviour on slow networks, and logging in from two devices. This is what interviewers want: technique, coverage, and judgement about risk.

**Error guessing**, used in cases 5 and 11, means using experience of common mistakes: empty input, very long input, special characters, leading spaces, double submission, the back button after logout.

## Decision tables

Partitioning handles one input at a time. When the outcome depends on a combination of conditions, use a **decision table**.

Rule: "Delivery is free for Plus members, or for orders of Rs 499 or more. Otherwise the fee is Rs 40. Orders to addresses outside the service area cannot be placed."

Three yes/no conditions give 2 x 2 x 2 = 8 combinations:

| Condition / rule | R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 |
|---|---|---|---|---|---|---|---|---|
| In service area | Y | Y | Y | Y | N | N | N | N |
| Plus member | Y | Y | N | N | Y | Y | N | N |
| Order >= Rs 499 | Y | N | Y | N | Y | N | Y | N |
| **Action** | Free | Free | Free | Rs 40 | Block | Block | Block | Block |

R5 to R8 share an outcome because the other two conditions do not matter once the address is outside the area, so you can **collapse** them into one rule marked "N, -, -". That leaves five test cases, each mapping to a rule. Decision tables also expose gaps in the requirement: writing the table forces the question "what if a Plus member is outside the area?" before the code is built.

## State transition testing

Some systems behave differently depending on what happened before. A lift does not only react to the button you press; it reacts based on whether it is moving, idle or has its doors open. For these, model **states**, **events** and **transitions**, then test them.

```flow
title: Simplified lift states
Idle -> Doors open: call at current floor
Idle -> Moving: call at another floor
Moving -> Doors open: arrives at requested floor
Doors open -> Doors closing: door timer ends
Doors closing -> Doors open: obstruction detected
note: Interviewers love this one: a hand in the door must reopen the doors, not crush it.
Doors closing -> Idle: closed, no pending calls
Doors closing -> Moving: closed, pending calls
```

From the model you derive tests:

- **Valid transitions**: cover every arrow at least once (called 0-switch coverage). For example, call from the current floor opens the doors immediately.
- **Invalid transitions**: events that must be ignored in a state. Pressing "open door" while Moving must not open the doors. Pressing a floor button for the current floor while Moving should do nothing harmful.
- **Sequences**: pairs of transitions (1-switch coverage), such as obstruction during closing, then closing again, then moving.

A **state table** lists every state against every event, which makes the invalid combinations visible. That is where safety bugs hide.

Beyond the model, a full lift answer covers capacity (the overload alarm at the maximum weight and one kilogram above it, a boundary), emergency stop and alarm, power failure behaviour, fire mode, multiple simultaneous calls and the order they are served, and accessibility (braille buttons, audio announcements).

## Pairwise testing

A checkout must work on three browsers (Chrome, Firefox, Edge), three operating systems (Windows, macOS, Android) and three payment methods (UPI, card, wallet). All combinations are 3 x 3 x 3 = 27 runs. Add a fourth parameter with three values and it becomes 81.

Studies of real failures have found that most configuration bugs are triggered by a single parameter or by an interaction between two, and few need three or more. **Pairwise** (all-pairs) testing chooses a set of runs in which every pair of values appears together at least once. For three parameters with three values each, nine runs are enough:

| Run | Browser | OS | Payment |
|---|---|---|---|
| 1 | Chrome | Windows | UPI |
| 2 | Chrome | macOS | Card |
| 3 | Chrome | Android | Wallet |
| 4 | Firefox | Windows | Card |
| 5 | Firefox | macOS | Wallet |
| 6 | Firefox | Android | UPI |
| 7 | Edge | Windows | Wallet |
| 8 | Edge | macOS | UPI |
| 9 | Edge | Android | Card |

Check any pair, such as Firefox with Wallet (run 5) or Android with UPI (run 6): each appears exactly once. You do not build these by hand in real life; tools such as Microsoft's PICT generate them, and let you add constraints (for example, "Safari only on macOS").

> **Common mistake:** claiming pairwise finds all bugs. It deliberately skips most three-way combinations. If you know a specific triple is risky, add it as an extra case.

## Choosing the right technique

| Situation | Technique |
|---|---|
| A field with ranges or lengths | Equivalence partitioning plus BVA |
| Business rules combining several conditions | Decision table |
| Behaviour that depends on history or mode (orders, lifts, ATMs, workflows) | State transition |
| Many configuration options | Pairwise |
| Anything, layered on top | Error guessing and exploratory testing |

White-box techniques complement these: **statement coverage** (every line runs) and **branch coverage** (every true and false outcome of each decision runs). Full branch coverage implies full statement coverage, but not the other way round. A single test of `if (x > 0) y = 1;` with x = 5 runs every statement but never takes the false branch.

## Interview questions

**Q:** What is the difference between equivalence partitioning and boundary value analysis?

Equivalence partitioning divides inputs into groups the system treats the same and tests one value from each. Boundary value analysis tests values at and around the edges of those groups, because off-by-one mistakes cluster there. They are used together: partitions find the groups, BVA tests their edges.

**Q:** A field accepts integers from 1 to 100. Which values would you test?

For partitions: one valid value such as 50, below range such as -5, above range such as 500, a non-integer, a decimal and empty. For boundaries: 0, 1, 2, 99, 100 and 101 with three-value BVA, or 0, 1, 100, 101 with two-value BVA.

**Q:** How would you test a lift?

Model it as states (idle, moving, doors open, doors closing) and test every valid transition and key invalid ones, such as opening doors while moving. Add boundary tests on weight capacity, safety tests for door obstruction, emergency stop and power cut, and scenario tests for multiple calls from different floors. Finish with non-functional checks such as accessibility and response time.

**Q:** When would you use a decision table?

When the outcome depends on combinations of conditions, such as discount or eligibility rules. It lists every combination with its expected action, so you can collapse rules where some conditions do not matter and catch combinations the requirement forgot.

**Q:** What is pairwise testing and what is its limitation?

It selects a minimal set of runs so every pair of parameter values appears together at least once, which cuts combinations sharply, for example from 27 to 9. It relies on most defects involving one or two parameters, so it can miss bugs that need three specific values together.

**Q:** What is the difference between statement and branch coverage?

Statement coverage measures whether each line executed; branch coverage measures whether each decision took both its true and false paths. Branch coverage is stronger: you can run every statement without ever exercising a false branch.

**Q:** Write test cases for a login page.

Cover valid credentials, wrong password, unknown user and empty fields as partitions; password length and lockout counts as boundaries; and error guesses like spaces, case, SQL-like input and double submit. Add security (masking, generic errors, no password in logs), accessibility and session behaviour such as logout and the back button.

## Further reading

- [Equivalence partitioning on Wikipedia](https://en.wikipedia.org/wiki/Equivalence_partitioning)
- [Boundary-value analysis on Wikipedia](https://en.wikipedia.org/wiki/Boundary-value_analysis)
- [All-pairs testing on Wikipedia](https://en.wikipedia.org/wiki/All-pairs_testing)
- [Microsoft PICT, a pairwise test case generator, on GitHub](https://github.com/microsoft/pict)
