---
title: UI automation with Selenium and Playwright
summary: How browser automation works, how to choose stable locators, why explicit waits beat sleeps, how the page object model keeps suites maintainable, and how to run UI tests in parallel. Examples in Python, Java and TypeScript.
level: intermediate
minutes: 15
---
Most SDET roles in India list Selenium with Java or Python, and more and more list Playwright. Interviewers ask the same handful of things about both: how the tool talks to the browser, how you locate elements, how you wait, how you structure the code, and how you make a suite fast. After this article you can answer each of those with a code example.

## How a test drives a browser

Your test never clicks anything itself. It sends commands to the browser over a protocol, and the browser does the work.

**Selenium WebDriver** uses the **W3C WebDriver** standard. Your test uses a client library (Java, Python, C#, JavaScript, Ruby). Each command becomes an HTTP request to a **driver** program for that browser, such as chromedriver or geckodriver, which controls the real browser. Since Selenium 4.6, a tool called **Selenium Manager** downloads a matching driver for you, so the old "driver version mismatch" errors are rarer.

```seq
title: One Selenium click, under the hood
actors: Test, Client library, ChromeDriver, Chrome
Test -> Client library: find_element(By.ID, "email")
Client library -> ChromeDriver: POST /session/{id}/element
ChromeDriver -> Chrome: locate the element in the page
Chrome --> ChromeDriver: element reference
ChromeDriver --> Client library: element id
note: Every Selenium command is a round trip like this, which is why chatty tests are slow.
Test -> Client library: click()
Client library -> ChromeDriver: POST /session/{id}/element/{eid}/click
ChromeDriver -> Chrome: dispatch a real mouse click
Chrome --> Test: done
```

**Playwright**, from Microsoft, talks to browsers over a persistent connection using its own protocol (built on the Chrome DevTools Protocol for Chromium, and on patched builds of Firefox and WebKit). It ships its own browser builds, auto-waits for elements before acting, and creates a fresh, isolated **browser context** (like a new incognito profile) per test in milliseconds. It has official libraries for TypeScript/JavaScript, Python, Java and .NET.

| | Selenium | Playwright |
|---|---|---|
| Protocol | W3C WebDriver over HTTP (WebDriver BiDi support is growing) | Persistent connection, its own protocol |
| Browsers | Chrome, Firefox, Edge, Safari: the real installed browsers | Chromium, Firefox and WebKit builds it ships; can also drive Chrome and Edge |
| Waiting | You write explicit waits | Auto-waits before actions; retrying assertions |
| Parallel and grid | Selenium Grid; your test runner's parallelism | Built-in workers and sharding |
| Extras | Huge ecosystem, long history, many cloud grids | Trace viewer, codegen, network mocking, API testing built in |

Neither is "better" in general. Selenium is the safe answer for large existing suites and real-Safari coverage; Playwright is often faster to write and less flaky for new projects. Cypress is a third popular option for JavaScript front ends.

## Locators: finding elements that stay found

Most broken UI tests are broken locators. A developer wraps a button in a new `div` and a test written as `/html/body/div[2]/div/form/button` dies.

From most to least robust:

1. **User-facing attributes**: role and accessible name ("the button named Log in"), label text, placeholder. These change only when users would notice, and using them nudges the team towards accessible markup. Playwright's `getByRole`, `getByLabel` and `getByText` are built for this.
2. **Dedicated test attributes**: `data-testid="login-submit"`. Stable because nobody changes them for styling. Agree on them with developers.
3. **Stable IDs**: `By.id("email")`, fine when IDs are not auto-generated.
4. **Short CSS selectors**: `form.login button[type=submit]`.
5. **XPath**: powerful (it can walk up to parents and match text), but long, absolute XPaths are the most fragile thing in UI automation. Use relative XPath only when nothing else works, for example `//tr[td[text()='Order 1042']]//button[text()='Cancel']`.

> **Common mistake:** copying an XPath from the browser's "Copy XPath" menu. It usually produces a positional path that breaks on the next layout change.

## Waits: the main source of flakiness

Web pages are asynchronous. After you click "Log in", the welcome banner appears when the API responds, which might be 200 ms or 3 seconds later. If the test looks for the banner immediately, it fails sometimes. That is the classic flaky UI test.

- `time.sleep(3)` or `Thread.sleep(3000)`: never do this. It is too slow when the app is fast and too short when the app is slow.
- **Implicit wait** (Selenium): a global setting that makes every `find_element` poll for up to N seconds. It only waits for presence in the DOM, not visibility or clickability.
- **Explicit wait** (Selenium): wait for a specific condition on a specific element, with a timeout. `WebDriverWait` plus `expected_conditions` such as `visibility_of_element_located` or `element_to_be_clickable`. A **fluent wait** is an explicit wait where you also set the polling interval and exceptions to ignore.
- **Auto-waiting** (Playwright): before `click()`, Playwright checks that the element is attached, visible, stable (not animating), enabled and receives events. Assertions such as `expect(locator).toHaveText(...)` retry until they pass or time out.

> **Tip:** Selenium's documentation warns against mixing implicit and explicit waits, because the timeouts can combine unpredictably. Pick explicit waits and leave the implicit wait at zero.

Here is a Selenium login test in Python with an explicit wait. Credentials come from environment variables, never from the code.

```python
import os
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

def test_login_shows_welcome_banner():
    driver = webdriver.Chrome()  # Selenium Manager finds a matching driver
    try:
        driver.get("https://staging.example.test/login")
        driver.find_element(By.ID, "email").send_keys(os.environ["QA_EMAIL"])
        driver.find_element(By.ID, "password").send_keys(os.environ["QA_PASSWORD"])
        driver.find_element(By.CSS_SELECTOR, "[data-testid='login-submit']").click()

        banner = WebDriverWait(driver, 10).until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='welcome']"))
        )
        assert "Welcome" in banner.text
    finally:
        driver.quit()  # always release the browser, even on failure
```

## The page object model

Imagine 60 tests that each type into `By.id("email")`. The developers rename it to `login-email`. You now edit 60 files.

The **page object model (POM)** fixes this by giving each page (or significant component) a class that owns its locators and offers methods named after user actions: `loginAs(user, password)`, `errorText()`. Tests call those methods and contain only the scenario and the assertions. When the page changes, you fix one class.

Rules of thumb:

- Page objects expose **intent** (`searchFor("dosa")`), not raw elements.
- Page objects usually **do not assert**; tests assert. (Some teams allow small checks like "page loaded".)
- A method that navigates returns the next page object, so tests read like a journey.

The same idea in Java with Selenium and JUnit 5:

```java
import java.time.Duration;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

public class LoginPage {
    private final WebDriver driver;
    private final WebDriverWait wait;
    private final By email = By.id("email");
    private final By password = By.id("password");
    private final By submit = By.cssSelector("[data-testid='login-submit']");
    private final By error = By.cssSelector("[role='alert']");

    public LoginPage(WebDriver driver) {
        this.driver = driver;
        this.wait = new WebDriverWait(driver, Duration.ofSeconds(10));
    }

    public LoginPage open(String baseUrl) {
        driver.get(baseUrl + "/login");
        return this;
    }

    public LoginPage submitCredentials(String user, String pass) {
        driver.findElement(email).sendKeys(user);
        driver.findElement(password).sendKeys(pass);
        driver.findElement(submit).click();
        return this;
    }

    public String errorText() {
        return wait.until(ExpectedConditions.visibilityOfElementLocated(error)).getText();
    }
}

// In the test class (driver created in @BeforeEach, quit in @AfterEach):
// @Test
// void wrongPasswordShowsError() {
//     LoginPage login = new LoginPage(driver).open(BASE_URL)
//         .submitCredentials("qa_user@example.test", "wrong-password");
//     assertEquals("Invalid email or password", login.errorText());
// }
```

And in TypeScript with Playwright. Notice there are no explicit waits: the locator methods and `expect` wait for you.

```typescript
import { test, expect, type Page, type Locator } from '@playwright/test';

class LoginPage {
  readonly page: Page;
  readonly alert: Locator;

  constructor(page: Page) {
    this.page = page;
    this.alert = page.getByRole('alert');
  }

  async goto() {
    await this.page.goto('/login'); // baseURL comes from the config
  }

  async login(email: string, password: string) {
    await this.page.getByLabel('Email').fill(email);
    await this.page.getByLabel('Password').fill(password);
    await this.page.getByRole('button', { name: 'Log in' }).click();
  }
}

test('wrong password shows an error', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.login('qa_user@example.test', 'wrong-password');
  await expect(login.alert).toHaveText('Invalid email or password');
});
```

## Running tests in parallel

A suite of 300 UI tests at 30 seconds each takes two and a half hours in series. Run on 10 workers it takes about 15 minutes. Parallelism is the main lever for UI suite speed, and it only works if tests are **independent**:

- Each test creates its own data (a fresh user, a unique order) or uses data reserved for it. Two tests that edit the same cart will fight.
- No test depends on another having run first.
- Each test gets a clean browser session. Playwright gives every test a new context by default; in Selenium, create and quit a driver per test (or per worker, with cookies cleared).

Tools:

- **Selenium Grid** runs browsers on many machines or containers; tests connect with `RemoteWebDriver` and the grid routes each session to a free node. Cloud providers offer the same as a service.
- Test runners do the parallel scheduling: TestNG `parallel="methods"` with a thread count, JUnit 5 parallel execution, or `pytest -n 4` with the pytest-xdist plugin.
- **Playwright Test** runs files in parallel worker processes by default; `fullyParallel: true` also splits tests inside a file. **Sharding** splits the suite across CI machines.

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: process.env.CI ? 4 : undefined,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: 'https://staging.example.test',
    trace: 'on-first-retry', // keep a full trace when a test needed a retry
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
```

On four CI machines, each runs one quarter of the suite:

```bash
npx playwright test --shard=1/4   # machine 1; machines 2 to 4 use 2/4, 3/4, 4/4
```

## Making UI suites trustworthy

- **Keep the UI layer thin.** Test business rules with unit and API tests; use UI tests for a few critical journeys such as sign-up, search and checkout.
- **Set up state through the API**, not the UI. Create the user and the cart with API calls, then open the browser at the checkout page. This cuts minutes and removes failure points.
- **Capture evidence on failure**: screenshots, videos, browser console logs and Playwright traces.
- **Handle the awkward elements**: switch into iframes (`driver.switch_to.frame` or Playwright's `frameLocator`), handle new tabs and alerts, upload files through the `input[type=file]` element.
- **Run headless in CI**, headed when debugging.

## Interview questions

**Q:** What is the difference between implicit and explicit waits in Selenium?

An implicit wait is a global timeout applied to every element lookup, and it only waits for the element to exist in the DOM. An explicit wait waits for a specific condition, such as visible or clickable, on a specific element with its own timeout. Prefer explicit waits and do not mix the two, because the timeouts can combine unpredictably.

**Q:** Why should you avoid Thread.sleep in tests?

A fixed sleep is either longer than needed, slowing every run, or shorter than needed on a slow day, causing flaky failures. Waiting on a condition finishes as soon as the app is ready and only fails when it truly is not.

**Q:** Which locator strategy do you prefer and why?

Role, label and dedicated test IDs first, because they change only when users would notice or when someone deliberately changes them. Then stable IDs and short CSS selectors. Absolute XPath last, since any layout change breaks it.

**Q:** What is the page object model?

A design pattern where each page or component has a class that owns its locators and exposes user-level actions. Tests call those methods and hold only the scenario and assertions, so a UI change is fixed in one place. Page objects usually do not contain assertions.

**Q:** How does Playwright reduce flakiness compared with classic Selenium scripts?

It auto-waits for elements to be attached, visible, stable, enabled and able to receive events before acting, and its assertions retry until a timeout. It also isolates each test in a fresh browser context. You can still write flaky Playwright tests if tests share data.

**Q:** How would you run 500 UI tests faster?

Move checks that do not need a browser down to API and unit tests, and set up test state through APIs. Make tests independent with their own data, then run them in parallel with a grid or Playwright workers and shard across CI machines. Track the slowest tests and fix them.

**Q:** How do you handle an element inside an iframe?

In Selenium, switch the driver into the frame with switch_to.frame (by element, name or index), act, then switch back to the default content. In Playwright, use frameLocator to scope locators inside the frame without switching.

## Further reading

- [Playwright: Locators](https://playwright.dev/docs/locators)
- [Playwright: Page object models](https://playwright.dev/docs/pom)
- [Selenium: Waiting strategies](https://www.selenium.dev/documentation/webdriver/waits/)
- [Selenium: Page object models](https://www.selenium.dev/documentation/test_practices/encouraged/page_object_models/)
