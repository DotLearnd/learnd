---
title: The test pyramid - unit, integration and end-to-end tests
summary: Why teams write many unit tests and few end-to-end tests, how mocks, stubs, fakes and spies work, what TDD and BDD look like in practice, and how to deal with flaky tests. Unit-test code in pytest, GoogleTest, JUnit and Vitest.
level: intermediate
minutes: 15
---
SDET interviews test whether you can write good automated tests, not just run them. After this article you will be able to explain the test pyramid and its trade-offs, write a parameterised unit test in four languages, choose between a stub, a mock, a fake and a spy, describe TDD and BDD honestly, and diagnose a flaky test.

## Three kinds of automated test

Take a food app's checkout. You could check that the delivery fee is right in three very different ways.

1. Call the `delivery_fee` function directly with a total and a membership flag and check the number it returns. This runs in microseconds, needs no network, and when it fails you know exactly which function is wrong. That is a **unit test**.
2. Start the checkout service with a real database in a container and call its `/orders` endpoint, then read the order row back. This checks that your code, the SQL and the schema agree. It takes a second or two. That is an **integration test**.
3. Open a real browser, log in, add a dosa to the cart, pay with a test card and check the confirmation page. This checks the whole system as a user sees it. It takes a minute and fails for many reasons that have nothing to do with the fee. That is an **end-to-end (E2E) test**.

Each answers a different question, and each has a different cost.

| | Unit | Integration | End-to-end |
|---|---|---|---|
| Scope | One function or class | A few components, or code plus a real dependency | The whole system through its UI or public API |
| Speed | Milliseconds | Seconds | Tens of seconds to minutes |
| When it fails, you know | Exactly which unit | Which boundary between parts | Something in the flow broke |
| Flakiness | Very low | Medium | Highest |
| Confidence the product works | Lowest per test | Medium | Highest per test |

## The test pyramid

Because unit tests are cheap, fast and precise, you want many of them. Because E2E tests are slow and brittle but give real confidence, you want a few, covering the most important user journeys. Integration tests sit in between. Mike Cohn popularised this shape as the **test pyramid**: a wide base of unit tests, a middle layer of integration or service tests, and a small top of UI tests.

The opposite shape, mostly manual and UI tests with few unit tests, is called the **ice-cream cone** anti-pattern. It produces slow pipelines, tests that break whenever a button moves, and failures nobody can locate.

Two honest caveats interviewers like to hear:

- The pyramid is a guideline, not a law. Some teams, especially front-end teams, prefer a "testing trophy" that weights integration tests more, because a unit test that mocks everything can pass while the real wiring is broken.
- The names are fuzzy. What one team calls a "service test" another calls an "integration test". Say what scope you mean.

## A good unit test

A good unit test is **fast**, **isolated** (no network, no shared state, any order), **repeatable** (same result every run), **self-checking** (it asserts, it does not print) and **readable**. Most follow the **Arrange, Act, Assert** shape: set up inputs, call the code, check the result.

Here is a delivery fee rule: free for members or for orders of Rs 499 or more, otherwise Rs 40, and a negative total is an error. The tests use boundary values (498.99 and 499) and are **parameterised**, so one test function covers several cases.

```python
import pytest  # test_pricing.py, run with: pytest


def delivery_fee(total: float, is_member: bool) -> int:
    if total < 0:
        raise ValueError("total cannot be negative")
    if is_member or total >= 499:
        return 0
    return 40


@pytest.mark.parametrize("total, member, expected", [
    (498.99, False, 40),   # just below the threshold
    (499, False, 0),       # on the threshold
    (100, True, 0),        # members never pay
])
def test_delivery_fee(total, member, expected):
    assert delivery_fee(total, member) == expected

def test_negative_total_is_rejected():
    with pytest.raises(ValueError):
        delivery_fee(-1, False)
```

```cpp
// pricing_test.cpp  (link with gtest_main, which provides main)
#include <gtest/gtest.h>
#include <stdexcept>

int deliveryFee(double total, bool isMember) {
    if (total < 0) throw std::invalid_argument("total cannot be negative");
    if (isMember || total >= 499) return 0;
    return 40;
}

TEST(DeliveryFee, ChargesJustBelowThreshold) {
    EXPECT_EQ(deliveryFee(498.99, false), 40);
}

TEST(DeliveryFee, FreeOnThreshold) {
    EXPECT_EQ(deliveryFee(499, false), 0);
}

TEST(DeliveryFee, FreeForMembers) {
    EXPECT_EQ(deliveryFee(100, true), 0);
}

TEST(DeliveryFee, RejectsNegativeTotal) {
    EXPECT_THROW(deliveryFee(-1, false), std::invalid_argument);
}
```

```java
// PricingTest.java  (JUnit 5 with junit-jupiter-params)
import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class Pricing {
    static int deliveryFee(double total, boolean isMember) {
        if (total < 0) throw new IllegalArgumentException("total cannot be negative");
        if (isMember || total >= 499) return 0;
        return 40;
    }
}

class PricingTest {
    @ParameterizedTest
    @CsvSource({ "498.99, false, 40", "499, false, 0", "100, true, 0" })
    void deliveryFee(double total, boolean member, int expected) {
        assertEquals(expected, Pricing.deliveryFee(total, member));
    }

    @Test
    void negativeTotalIsRejected() {
        assertThrows(IllegalArgumentException.class, () -> Pricing.deliveryFee(-1, false));
    }
}
```

```javascript
// pricing.test.js  (Vitest; with Jest, drop the import, the globals are the same)
import { describe, it, expect } from 'vitest';

export function deliveryFee(total, isMember) {
  if (total < 0) throw new RangeError('total cannot be negative');
  if (isMember || total >= 499) return 0;
  return 40;
}

describe('deliveryFee', () => {
  it.each([
    [498.99, false, 40], // just below the threshold
    [499, false, 0],     // on the threshold
    [100, true, 0],      // members never pay
  ])('total %s, member %s gives %s', (total, member, expected) => {
    expect(deliveryFee(total, member)).toBe(expected);
  });

  it('rejects a negative total', () => {
    expect(() => deliveryFee(-1, false)).toThrow(RangeError);
  });
});
```

> **Tip:** in GoogleTest, `EXPECT_*` records a failure and continues the test, while `ASSERT_*` stops the test at that line. Use `ASSERT_*` when the rest of the test makes no sense after a failure, such as a null pointer check.

## Test doubles: stubs, mocks, fakes and spies

Now the checkout calls a payment gateway. A unit test must not charge a real card, wait on the network or fail because the bank's sandbox is down. So you replace the gateway with a **test double**, a stand-in object. Gerard Meszaros named the kinds, and Martin Fowler's writing made the names common:

- **Dummy**: passed only to fill a parameter, never used.
- **Stub**: returns canned answers. "When asked to charge, say declined." It lets you steer the code down a path.
- **Spy**: a stub that also records how it was called, so you can check afterwards.
- **Mock**: pre-programmed with expectations about the calls it should receive, and the test fails if they are not met. Mocks verify behaviour (was `charge(240)` called exactly once?) rather than state.
- **Fake**: a working but simplified implementation, such as an in-memory database or an in-memory payment gateway that keeps a list of charges.

In daily speech people say "mock" for all of these, and mocking libraries create objects that can act as any of them. In an interview, show you know the difference: stubs feed inputs into the code under test; mocks and spies check outputs that leave it.

The test below checks that a declined payment does not place the order and that the gateway was charged exactly once with the right amount.

```python
from unittest.mock import Mock

class Checkout:
    def __init__(self, gateway):
        self.gateway = gateway

    def place_order(self, amount):
        if not self.gateway.charge(amount):
            return "PAYMENT_FAILED"
        return "PLACED"

def test_declined_payment_does_not_place_order():
    gateway = Mock()
    gateway.charge.return_value = False            # stub: canned answer
    assert Checkout(gateway).place_order(240) == "PAYMENT_FAILED"
    gateway.charge.assert_called_once_with(240)    # verify the interaction
```

```cpp
#include <gtest/gtest.h>
#include <string>
#include <vector>

struct PaymentGateway {
    virtual ~PaymentGateway() = default;
    virtual bool charge(int amount) = 0;
};

class Checkout {
public:
    explicit Checkout(PaymentGateway& g) : gateway(g) {}
    std::string placeOrder(int amount) {
        return gateway.charge(amount) ? "PLACED" : "PAYMENT_FAILED";
    }
private:
    PaymentGateway& gateway;
};

// A hand-written spy: canned answer plus a record of calls.
// (GoogleMock can generate this for you with MOCK_METHOD.)
struct SpyGateway : PaymentGateway {
    bool approve = true;
    std::vector<int> charges;
    bool charge(int amount) override { charges.push_back(amount); return approve; }
};

TEST(Checkout, DeclinedPaymentDoesNotPlaceOrder) {
    SpyGateway gateway;
    gateway.approve = false;
    Checkout checkout(gateway);
    EXPECT_EQ(checkout.placeOrder(240), "PAYMENT_FAILED");
    ASSERT_EQ(gateway.charges.size(), 1u);
    EXPECT_EQ(gateway.charges[0], 240);
}
```

```java
// Uses Mockito (mockito-core) with JUnit 5.
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;
import org.junit.jupiter.api.Test;

interface PaymentGateway { boolean charge(int amount); }

class Checkout {
    private final PaymentGateway gateway;
    Checkout(PaymentGateway gateway) { this.gateway = gateway; }
    String placeOrder(int amount) {
        return gateway.charge(amount) ? "PLACED" : "PAYMENT_FAILED";
    }
}

class CheckoutTest {
    @Test
    void declinedPaymentDoesNotPlaceOrder() {
        PaymentGateway gateway = mock(PaymentGateway.class);
        when(gateway.charge(240)).thenReturn(false);       // stub
        assertEquals("PAYMENT_FAILED", new Checkout(gateway).placeOrder(240));
        verify(gateway, times(1)).charge(240);             // verify
    }
}
```

```javascript
import { it, expect, vi } from 'vitest';

class Checkout {
  constructor(gateway) { this.gateway = gateway; }
  async placeOrder(amount) {
    const ok = await this.gateway.charge(amount);
    return ok ? 'PLACED' : 'PAYMENT_FAILED';
  }
}

it('does not place the order when payment is declined', async () => {
  const gateway = { charge: vi.fn().mockResolvedValue(false) }; // stub
  await expect(new Checkout(gateway).placeOrder(240)).resolves.toBe('PAYMENT_FAILED');
  expect(gateway.charge).toHaveBeenCalledTimes(1);              // verify
  expect(gateway.charge).toHaveBeenCalledWith(240);
});
```

Notice the design choice that made this possible: `Checkout` receives its gateway from outside (**dependency injection**) instead of creating it. Code that builds its own dependencies is hard to test. Testability is a design property.

> **Common mistake:** over-mocking. If a test mocks five collaborators and checks the exact order of calls, it breaks on every refactor even when behaviour is unchanged. Mock at boundaries you do not own (network, payment, clock, email) and prefer real objects or fakes inside your own code.

## TDD: test-driven development

In **TDD** you write a failing test before the code, in a short loop.

```flow
title: The TDD loop
Red -> Green: write the simplest code that passes
note: Red means you wrote a small test for the next behaviour and watched it fail for the right reason.
Green -> Refactor: clean up with tests as a safety net
Refactor -> Red: pick the next small behaviour
```

Watching the test fail first proves the test can fail; a test that passes before the code exists tests nothing. The benefits are fast feedback, small steps, high coverage by construction and code designed for testability. The costs are discipline and some slowdown at the start. Many teams use it for logic-heavy code and not for, say, UI layout.

## BDD: behaviour-driven development

**BDD** grew out of TDD and focuses on shared understanding. Product, developers and testers agree on examples of behaviour written in plain language, often in the **Gherkin** format, before building. Tools such as Cucumber (Java, JavaScript), SpecFlow/Reqnroll (.NET) and behave or pytest-bdd (Python) turn each line into a step function.

```text
Feature: Delivery fee

  Scenario: Non-member just below the free-delivery threshold
    Given I am not a Plus member
    And my cart total is Rs 498.99
    When I go to checkout
    Then the delivery fee is Rs 40
```

The value is the conversation that produces the scenarios, not the tooling. If nobody outside engineering reads the feature files, BDD tooling becomes an extra layer of indirection over ordinary tests.

## Flaky tests

A **flaky test** passes and fails on the same code without any change. Flaky tests are dangerous because people learn to ignore red builds, and then a real failure slips through. Google has written publicly about how a noticeable share of its tests showed some flakiness, which shows that even well-run teams fight it.

Common causes and fixes:

| Cause | Example | Fix |
|---|---|---|
| Timing and async | Clicking before the button is enabled; fixed `sleep(2)` | Wait for a condition, not a duration |
| Shared state and order | Test B passes only if test A ran first | Fresh data per test; run tests in random order to catch it |
| Test data collisions | Two parallel tests use the same user | Unique data per test (generated IDs) |
| Real external services | Third-party sandbox is slow | Stub at the boundary; contract tests for the real API |
| Time and dates | Test fails near midnight or in another time zone | Inject a fixed clock |
| Randomness | Random input hits a rare path | Fix or log the seed |
| Resource leaks | Port still in use from a previous test | Clean up in teardown; random free ports |

The process matters too: detect flakes by re-running failures and tracking pass rates, **quarantine** a flaky test (still run it, but do not let it block merges) with an owner and a deadline, then fix the root cause. Automatic retries hide the symptom; use them as a temporary measure, and never let them become the fix.

## Interview questions

**Q:** Explain the test pyramid.

Many fast, isolated unit tests at the base, fewer integration tests in the middle, and a small number of end-to-end tests at the top for critical journeys. Lower tests are cheaper, faster and pinpoint failures; higher tests give more confidence per test but are slow and flaky. The inverted shape, mostly UI and manual tests, is the ice-cream cone anti-pattern.

**Q:** What is the difference between a mock and a stub?

A stub provides canned answers so the code under test takes a particular path; you then check the resulting state. A mock carries expectations about how it should be called and the test verifies those interactions. Stubs control inputs; mocks verify outputs that leave the unit.

**Q:** When would you use a fake instead of a mock?

When many tests need a dependency that behaves realistically, such as an in-memory repository or a fake payment gateway that stores charges. A fake keeps tests readable and less tied to exact calls. Mocks are better when the interaction itself is what you need to check.

**Q:** What makes a test flaky and how do you handle it?

Timing assumptions, shared state between tests, data collisions in parallel runs, real external services, dates and time zones, and randomness. Detect it by tracking re-run results, quarantine it so it does not block others, assign an owner and fix the root cause, for example by waiting on conditions and isolating data.

**Q:** What is TDD and what are its benefits?

Write a small failing test, write the minimum code to pass it, then refactor, and repeat. It gives fast feedback, high coverage by construction, and pushes towards testable designs with injected dependencies. It needs discipline and suits logic-heavy code more than visual layout.

**Q:** How is BDD different from TDD?

TDD is a developer practice for designing code through tests. BDD focuses on shared understanding between business and engineering through concrete examples, usually written in Given/When/Then form, which are then automated. BDD is about the conversation; the tooling is secondary.

**Q:** Is 100% code coverage a good goal?

Coverage shows which code ran, not whether the tests checked anything meaningful; a test with no assertions can raise coverage. It is useful for finding untested areas, and a minimum threshold can stop coverage dropping. Chasing 100% often produces low-value tests on trivial code.

## Further reading

- [Martin Fowler: The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html)
- [Martin Fowler: Mocks Aren't Stubs](https://martinfowler.com/articles/mocksArentStubs.html)
- [pytest documentation](https://docs.pytest.org/en/stable/)
- [GoogleTest Primer](https://google.github.io/googletest/primer.html)
- [Vitest guide](https://vitest.dev/guide/)
