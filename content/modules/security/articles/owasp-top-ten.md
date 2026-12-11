---
title: The OWASP Top 10 explained with examples
summary: What each category in the current OWASP Top 10 (the 2025 edition) means, a realistic example of each, how to prevent it, and how the list changed from 2021.
level: intermediate
minutes: 17
---
"Name a few items from the OWASP Top 10 and how you would prevent them" is a standard question for backend, full stack and security roles. After this article you will know every category in the current list, be able to give a concrete example and a fix for each, and explain what changed from the 2021 edition that many older interview guides still quote.

## What the OWASP Top 10 is

OWASP (the Open Worldwide Application Security Project) is a non-profit community that publishes free security guidance. Its **Top 10** is an awareness document: a ranked list of the most important categories of web application security risk, built from vulnerability data contributed by many organisations plus a community survey. It is updated every few years.

The current edition is the **OWASP Top 10:2025**, published in late 2025 and still current as of 2026. Each category groups many specific weaknesses (CWEs). The Top 10 is a starting point for awareness and training, not a complete security standard; for a full checklist, OWASP points to its Application Security Verification Standard (ASVS).

| 2025 | Category | Change from 2021 |
|------|----------|------------------|
| A01 | Broken Access Control | Still #1; now also includes SSRF |
| A02 | Security Misconfiguration | Up from #5 |
| A03 | Software Supply Chain Failures | New; grew out of "Vulnerable and Outdated Components" |
| A04 | Cryptographic Failures | Down from #2 |
| A05 | Injection | Down from #3 |
| A06 | Insecure Design | Down from #4 |
| A07 | Authentication Failures | Same place; renamed from "Identification and Authentication Failures" |
| A08 | Software or Data Integrity Failures | Same place |
| A09 | Security Logging and Alerting Failures | Same place; renamed to stress alerting |
| A10 | Mishandling of Exceptional Conditions | New |

> **Tip:** Many interviewers learned the 2021 list. If they mention "SSRF at number 10" or "vulnerable components", say that the 2025 edition folded SSRF into Broken Access Control and widened components into supply chain failures. It shows you are current.

## A01: Broken Access Control

Access control decides what an authenticated user may do. It is broken when users can act outside their permissions: reading someone else's data, calling admin functions, or changing records they do not own.

The most common form is the **IDOR** (insecure direct object reference): the server trusts an ID from the request without checking ownership.

```seq
title: IDOR, reading another user's invoice
actors: Attacker, API, Database
Attacker -> API: GET /invoices/1041 (own invoice)
API --> Attacker: 200, invoice 1041
Attacker -> API: GET /invoices/1042 (just change the number)
API -> Database: SELECT * FROM invoices WHERE id = 1042
note: The query never checks who owns invoice 1042.
Database --> API: another customer's invoice
API --> Attacker: 200, someone else's data
```

The fix is to scope every lookup to the caller:

```python
def get_invoice(current_user, invoice_id, db):
    row = db.execute(
        "SELECT * FROM invoices WHERE id = ? AND owner_id = ?",
        (invoice_id, current_user.id),
    ).fetchone()
    if row is None:
        raise NotFound()
    return row
```

Returning 404 rather than 403 also avoids confirming that invoice 1042 exists. Other access control failures include missing checks on admin endpoints, users changing their own `role` field in a profile update, path traversal (`../../etc/passwd`), CORS policies that let any site read responses, and **SSRF** (making the server fetch internal URLs, covered in the next article).

**Prevent it:** deny by default, enforce checks on the server for every request in one shared place, check ownership on every object, test access rules with automated tests (user A must not see user B's data), and log and alert on repeated access failures.

## A02: Security Misconfiguration

The code may be fine, but the way it is deployed is not. Examples:

- Default admin passwords left unchanged on a database or router.
- A cloud storage bucket accidentally set to public, exposing backups.
- Debug mode on in production, so errors show stack traces, file paths and library versions.
- Unneeded features enabled: sample apps, directory listing, open admin consoles.
- Missing security headers, such as a Content Security Policy.
- XML parsers that process external entities (XXE), letting an attacker read local files.

```http
HTTP/1.1 200 OK
Strict-Transport-Security: max-age=31536000; includeSubDomains
Content-Security-Policy: default-src 'self'; script-src 'self'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
```

**Prevent it:** a repeatable, automated hardening process (infrastructure as code, so every environment is built the same way), minimal installs, secure defaults, separate credentials per environment, regular configuration scans, and turning off verbose errors in production.

## A03: Software Supply Chain Failures

Modern applications are mostly other people's code: open source packages, base images, build tools, CI services. This category covers weaknesses anywhere in that chain.

- **Known-vulnerable dependencies.** Log4Shell (2021) let attackers run code on servers through a logging library buried deep in dependency trees.
- **Malicious packages.** Typosquatted names (`reqeusts` instead of `requests`), or a legitimate package whose maintainer account was hijacked and a malicious version published.
- **Compromised build and release.** In 2024 a backdoor was found in the xz compression library, planted over years by a contributor who had gained maintainer trust.

```bash
npm ci
npm audit --omit=dev
pip install pip-audit && pip-audit
```

`npm ci` installs exactly what the lockfile says; the audit commands check installed packages against known vulnerability databases.

**Prevent it:** keep an inventory of dependencies (a software bill of materials, or SBOM), commit lockfiles and pin versions, update regularly with automated tools such as Dependabot or Renovate, scan dependencies in CI, use only trusted registries, review new dependencies before adding them, protect CI credentials with least privilege, and verify signatures on artefacts where available.

## A04: Cryptographic Failures

Sensitive data is exposed because cryptography is missing, weak or misused.

- Login pages or APIs served over plain HTTP.
- Passwords stored with MD5 or SHA-256 instead of a slow password hash.
- Encryption keys hard-coded in source code and pushed to GitHub.
- Old algorithms and modes (DES, RC4, AES in ECB mode), or predictable random numbers used for tokens.
- Sensitive data stored unencrypted in backups or logs.

**Prevent it:** classify data and avoid storing what you do not need, use TLS everywhere with HSTS, hash passwords with Argon2id or bcrypt, keep keys in a secrets manager or KMS, use modern authenticated encryption (AES-GCM, ChaCha20-Poly1305) through well-reviewed libraries, and generate tokens with a cryptographically secure random generator. The cryptography article goes deeper.

## A05: Injection

Untrusted input is sent to an interpreter as part of a command or query, and the interpreter runs it as code. SQL injection is the famous one; OS command injection, LDAP injection and template injection work the same way. Cross-site scripting (XSS) is also in this category: user input ends up as code in someone else's browser.

```python
cursor.execute("SELECT * FROM users WHERE email = '" + email + "'")
```

An `email` of `' OR '1'='1` turns that into a query that returns every user. The fix is a **parameterised query**, which keeps data and code separate:

```python
cursor.execute("SELECT * FROM users WHERE email = ?", (email,))
```

**Prevent it:** parameterised queries or a safe ORM, context-aware output encoding (templates that escape by default) for XSS, avoiding shell calls with user input, allow-list validation, and least-privilege database accounts to limit damage. The next article covers injection and XSS in depth.

## A06: Insecure Design

Some flaws are not bugs in the code but missing thinking in the design. Perfect implementation of a bad design is still insecure.

- A password reset flow that accepts a 4-digit OTP with no limit on attempts. Ten thousand guesses take minutes.
- A shopping cart that accepts negative quantities, so the total goes down.
- A referral scheme where one person can create unlimited accounts and claim unlimited rewards.
- A cinema booking system that lets one user hold every seat without paying.

**Prevent it:** threat model features before building them, write abuse cases next to use cases ("what if a user does this 10,000 times?"), use proven patterns and secure design libraries, add rate limits and business limits, and get security review on high-risk features such as payments and account recovery.

## A07: Authentication Failures

Weaknesses in proving who a user is and managing their session.

- **Credential stuffing:** attackers try username and password pairs leaked from other sites. People reuse passwords, so some work.
- Weak or common passwords allowed, no protection against brute force.
- No multi-factor authentication for sensitive accounts.
- Session IDs in URLs, sessions not invalidated on logout or password change, or session IDs not rotated after login (session fixation).
- Error messages that reveal whether an account exists.

**Prevent it:** MFA (ideally phishing-resistant, such as passkeys), checking new passwords against lists of breached passwords, rate limiting and progressive delays on login, generic error messages, secure session handling, and well-tested authentication libraries or identity providers instead of home-made ones.

## A08: Software or Data Integrity Failures

The application trusts code or data without verifying it has not been tampered with.

- **Insecure deserialisation:** accepting serialised objects (Java serialisation, Python `pickle`) from users, which can execute code while loading.
- Auto-update mechanisms that download updates without verifying a signature.
- CI/CD pipelines that pull and deploy artefacts without integrity checks.
- Loading JavaScript from a third-party CDN without Subresource Integrity, so a compromised CDN serves malicious code to all your users.

```html
<script src="https://cdn.example.net/lib-4.2.1.min.js"
        integrity="sha384-REPLACE_WITH_REAL_HASH"
        crossorigin="anonymous"></script>
```

**Prevent it:** use digital signatures to verify software and updates, never deserialise untrusted data with formats that can create arbitrary objects (prefer JSON with a schema), add Subresource Integrity to third-party scripts, and make sure your pipeline only deploys artefacts it built and verified.

## A09: Security Logging and Alerting Failures

Breaches are often discovered months later, by outsiders. That happens when important events are not logged, logs are not monitored, or nobody is alerted.

- Failed logins, access denials and admin actions are not logged.
- Logs exist but are only on the server the attacker controls, who deletes them.
- Thousands of failed logins from one IP raise no alert.
- The opposite failure: logs that contain passwords, tokens or full card numbers.

**Prevent it:** log security-relevant events with enough context (who, what, when, from where), ship logs to a central store that application servers cannot alter, set up alerts for suspicious patterns, never log secrets, and have an incident response plan so alerts lead to action.

## A10: Mishandling of Exceptional Conditions

New in 2025. Software meets abnormal situations all the time: timeouts, full disks, malformed input, a dependency that is down. This category covers what goes wrong when those are not anticipated, detected or handled well.

- **Failing open:** an exception in the permission check is caught and ignored, so the request proceeds.
- **Information leaks:** raw database errors returned to the user reveal table names, helping an attacker craft injection payloads.
- **Inconsistent state:** in a transfer, money is debited, then an exception skips the credit and nothing is rolled back, or a retry repeats a payment.
- **Resource exhaustion:** errors during uploads leave files or locks open until the server runs out.

**Prevent it:** handle errors where they happen and fail closed, wrap multi-step operations in transactions that roll back completely, use a global exception handler that logs details internally and returns generic messages, apply rate limits and quotas, validate input strictly, and test failure paths deliberately (what happens when the database is down?).

## Using the Top 10 well

- Use it for **awareness and training**, and as a checklist when reviewing designs and code.
- Do not treat it as complete. For verification, use OWASP ASVS; for APIs, the separate **OWASP API Security Top 10** focuses on API-specific risks; OWASP also publishes a Top 10 for LLM applications.
- Map it into your process: threat modelling (A06), dependency scanning (A03), code review and static analysis (A01, A05), configuration scanning (A02), and monitoring (A09).

## Interview questions

**Q:** What is the OWASP Top 10 and what is number one?

It is OWASP's awareness list of the ten most important categories of web application security risk, built from contributed vulnerability data and a community survey. In the 2025 edition, as in 2021, number one is Broken Access Control: users acting outside their intended permissions.

**Q:** What is an IDOR and how do you prevent it?

An insecure direct object reference is when an application uses an identifier from the request to fetch an object without checking the caller may access it, so changing an ID exposes other users' data. Prevent it by scoping queries to the current user or checking ownership on every access, denying by default, and testing cross-user access.

**Q:** What changed in the 2025 edition compared with 2021?

Two new categories appeared: Software Supply Chain Failures, which widened Vulnerable and Outdated Components, and Mishandling of Exceptional Conditions. SSRF was merged into Broken Access Control, Security Misconfiguration rose to second, and some categories were renamed, such as Authentication Failures and Security Logging and Alerting Failures.

**Q:** How would you protect an application from supply chain attacks?

Keep an SBOM, use lockfiles and pinned versions, scan dependencies in CI, update regularly with automated tools, vet new packages for typosquatting and maintenance health, restrict CI credentials, and verify signatures on artefacts. Subresource Integrity protects third-party scripts loaded in the browser.

**Q:** Give an example of insecure design that no amount of careful coding would fix.

A password reset that uses a 4-digit OTP without attempt limits: even bug-free code lets an attacker try all 10,000 codes. The fix is a design change, such as longer codes, attempt limits, expiry and rate limiting.

**Q:** Why is logging a security control, and what should you not log?

Logs and alerts let you detect attacks in progress and investigate afterwards; without them, breaches go unnoticed for months. Log authentication events, access failures and admin actions to a central, tamper-resistant store, but never log passwords, tokens, keys or full card numbers.

**Q:** What does "failing open" mean, and which category covers it?

It means an error causes the system to skip a security check and allow the action, for example catching and ignoring an exception from the authorisation service. It falls under A10, Mishandling of Exceptional Conditions; the fix is to fail closed and roll back incomplete operations.

## Further reading

- [OWASP Top 10:2025 introduction](https://top10.owasp.org/2025/0x00_2025-Introduction/)
- [OWASP Top Ten project page](https://owasp.org/www-project-top-ten/)
- [OWASP Application Security Verification Standard](https://owasp.org/www-project-application-security-verification-standard/)
- [OWASP API Security Project](https://owasp.org/www-project-api-security/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
