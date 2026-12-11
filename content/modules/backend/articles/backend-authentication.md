---
title: Authentication and sessions on the backend
summary: How to store passwords safely, how server-side sessions and JWTs work and where each falls short, refresh tokens, logging in with OAuth and OpenID Connect, API keys, and rate limiting.
level: intermediate
minutes: 16
---
Authentication answers "who is calling?"; authorisation answers "are they allowed to do this?". Most real security incidents in web apps come from getting the first one subtly wrong: passwords stored badly, tokens that cannot be revoked, cookies readable by scripts. After this article you will be able to store passwords the way security teams expect, choose between sessions and JWTs with clear reasons, explain refresh tokens and OAuth login, issue API keys safely and rate limit login attempts.

## Storing passwords

Never store passwords in plain text, and never encrypt them (encryption can be reversed by anyone who gets the key). Store a **password hash** produced by a function designed for passwords.

Why not just SHA-256? Because general-purpose hashes are designed to be fast. A single modern GPU can compute billions of SHA-256 hashes per second, so after a database leak an attacker can try every common password against every user in hours. Password hashing functions are deliberately **slow and memory-hungry**, and tunable so you can make them slower as hardware improves.

The recommended choices, as of 2026, in OWASP's Password Storage Cheat Sheet:

- **Argon2id**: the first choice for new systems. Tunable in memory, time and parallelism.
- **scrypt**: also memory-hard; a good option where Argon2id is unavailable.
- **bcrypt**: widely available and still acceptable for existing systems; note it only uses the first 72 bytes of the password.
- **PBKDF2**: when a FIPS-validated algorithm is required, with a high iteration count.

Each hash includes a random **salt**, unique per user, so two users with the password `Mumbai@123` get different hashes and precomputed tables are useless. Libraries generate and embed the salt for you; the stored string contains the algorithm, its parameters, the salt and the hash together. To log in, the library re-hashes the attempt with the stored parameters and compares in constant time.

Other habits that matter:

- Allow long passwords and passphrases; check new passwords against lists of breached passwords instead of forcing odd complexity rules.
- Rehash on login when you raise the cost parameters.
- Give the same error for "no such user" and "wrong password", so attackers cannot discover which emails are registered.
- Offer two-factor authentication.

## Server-side sessions

The classic approach. After a successful login:

1. The server creates a random, unguessable **session ID** (at least 128 bits from a secure random source).
2. It stores session data, such as the user ID and expiry, in a session store (Redis or a database) under that ID.
3. It sends the ID to the browser in a cookie.

```http
HTTP/1.1 200 OK
Set-Cookie: sid=Jq3v9Z0kQx...; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=1209600
```

On every request the browser sends the cookie, and the server looks up the session.

The cookie flags do real security work:

- **HttpOnly**: JavaScript cannot read the cookie, so a cross-site scripting (XSS) bug cannot simply steal it.
- **Secure**: sent only over HTTPS.
- **SameSite=Lax** (or `Strict`): the browser does not send the cookie on most cross-site requests, which blocks most cross-site request forgery (CSRF). For sensitive state-changing forms, CSRF tokens remain good practice.

Strengths: logout and revocation are instant (delete the session row), and you can list or kill a user's sessions ("log out of all devices"). Costs: a lookup per request in a shared store (cheap with Redis), and the store must be highly available. **Regenerate the session ID on login** to prevent session fixation, where an attacker plants a known session ID before the victim logs in.

## JWTs

A **JSON Web Token** carries the user's identity inside the token itself, signed by the server. It has three base64url parts separated by dots: a header (algorithm), a payload (claims such as `sub` for user ID, `exp` for expiry, `iss` issuer, `aud` audience) and a signature.

Any server with the verification key can check the signature and trust the claims without a database lookup. That makes JWTs attractive for distributed systems and for services that only need to verify identity.

Important facts:

- The payload is **encoded, not encrypted**. Anyone holding the token can read it. Never put secrets or personal data you would not show the user in it.
- **Revocation is hard.** A signed token stays valid until `exp`. If a token is stolen or a user is banned, you cannot "delete" it without adding a deny-list lookup, which brings back the per-request check you were trying to avoid.
- **Verify properly.** Pin the expected algorithm rather than trusting the token's header (old libraries accepted `alg: none` or confused public keys with HMAC secrets), and check `exp`, `iss` and `aud`.
- Signed with HMAC (shared secret) or with RSA or ECDSA (private key signs, public key verifies). Asymmetric keys let many services verify without being able to issue tokens.

| | Server-side session | JWT access token |
|---|---|---|
| Where state lives | Session store | Inside the token |
| Per-request cost | Store lookup | Signature check only |
| Revoke immediately | Yes | Not without a deny-list |
| Size | Small ID | Larger, grows with claims |
| Good fit | Web apps with one backend | Many services or APIs verifying identity |

Neither is "more secure" by default. For a typical web app with one backend, sessions in an HttpOnly cookie are simple and robust.

## Refresh tokens

The usual JWT design limits the revocation problem by keeping **access tokens short-lived** (5 to 15 minutes) and adding a long-lived **refresh token**:

```seq
title: Access token expiry and refresh with rotation
actors: App, API, Auth server, Token store
App -> API: GET /orders (access token)
API --> App: 401 token expired
App -> Auth server: POST /token (refresh token R1)
Auth server -> Token store: R1 valid and unused?
Token store --> Auth server: yes; mark R1 used
Auth server --> App: new access token + new refresh token R2
App -> API: GET /orders (new access token)
API --> App: 200 OK
note: If R1 is ever presented again, someone copied it: revoke the whole token family and force a new login.
```

- The refresh token is stored server-side (or its hash is), so it **can** be revoked. Logging out or banning a user deletes it; their access token dies within minutes.
- **Rotation**: every refresh returns a new refresh token and invalidates the old one. Reuse of an old one signals theft.
- In browsers, keep refresh tokens in an HttpOnly, Secure cookie scoped to the token endpoint, not in `localStorage`, where any XSS can read them.

## Logging in with OAuth 2.0 and OpenID Connect

"Sign in with Google" uses **OAuth 2.0** (a framework for delegated access) plus **OpenID Connect (OIDC)**, a layer on top that adds a signed **ID token** saying who the user is. The flow for web and mobile apps is the **authorization code flow with PKCE**:

```seq
title: Sign in with an identity provider (authorization code + PKCE)
actors: Browser, Your backend, Identity provider
Browser -> Your backend: click "Sign in with Google"
Your backend --> Browser: redirect to provider with client_id, redirect_uri, state, code_challenge
Browser -> Identity provider: user logs in and consents
Identity provider --> Browser: redirect to redirect_uri with code and state
Browser -> Your backend: GET /callback?code=...&state=...
Your backend -> Identity provider: exchange code + code_verifier + client secret
Identity provider --> Your backend: ID token (+ access token)
Your backend -> Your backend: verify ID token, find or create user, start session
Your backend --> Browser: Set-Cookie session
```

Key pieces:

- **state**: a random value you check on return, protecting against CSRF on the login callback.
- **PKCE** (code verifier and challenge): proves that whoever exchanges the code is whoever started the flow. Required for mobile and single-page apps and recommended for all clients.
- The code is exchanged **server to server**, so tokens never pass through the browser's address bar.
- Verify the ID token's signature, issuer, audience (your client ID) and expiry, then map the provider's stable user ID (`sub`), not the email, to your user.

After this, your app usually creates its **own** session; the provider's tokens are only needed if you call the provider's APIs.

## API keys

For server-to-server clients (a partner's backend calling yours), an **API key** is common:

- Generate it from a secure random source with plenty of entropy (32 random bytes or more), often with a readable prefix such as `sk_live_` so leaked keys are easy to spot in code scanning.
- **Store only a hash** of the key. Because keys are long and random, a fast hash such as SHA-256 is fine here, unlike passwords. Show the full key to the user once.
- Attach **scopes** (read-only, payments) and an owner; support multiple active keys so clients can rotate without downtime; log each key's last use.
- Send keys in a header (`Authorization: Bearer ...`), never in URLs, which end up in logs.

## Rate limiting

Login endpoints, password resets, OTP verification and public APIs all need limits, both against brute force and to protect capacity. Limit by user, API key and IP address, and return `429 Too Many Requests` with a `Retry-After` header.

Common algorithms:

- **Fixed window**: count requests per calendar minute. Simple, but allows bursts at window edges (100 at 10:00:59 and 100 more at 10:01:00).
- **Sliding window**: weight the previous window's count to smooth the edge; a good compromise.
- **Token bucket**: a bucket holds up to `capacity` tokens and refills at a steady `rate`. Each request takes one token; no token, no request. It allows short bursts while enforcing an average rate.

```python
import time


class TokenBucket:
    def __init__(self, capacity, rate_per_sec):
        self.capacity = capacity
        self.rate = rate_per_sec
        self.tokens = capacity
        self.last = time.monotonic()

    def allow(self):
        now = time.monotonic()
        self.tokens = min(self.capacity, self.tokens + (now - self.last) * self.rate)
        self.last = now
        if self.tokens >= 1:
            self.tokens -= 1
            return True
        return False
```

```cpp
#include <algorithm>
#include <chrono>

class TokenBucket {
    double capacity, rate, tokens;
    std::chrono::steady_clock::time_point last;
public:
    TokenBucket(double cap, double ratePerSec)
        : capacity(cap), rate(ratePerSec), tokens(cap), last(std::chrono::steady_clock::now()) {}

    bool allow() {
        auto now = std::chrono::steady_clock::now();
        double elapsed = std::chrono::duration<double>(now - last).count();
        tokens = std::min(capacity, tokens + elapsed * rate);
        last = now;
        if (tokens >= 1) { tokens -= 1; return true; }
        return false;
    }
};
```

```java
class TokenBucket {
    private final double capacity, rate;
    private double tokens;
    private long last = System.nanoTime();

    TokenBucket(double capacity, double ratePerSec) {
        this.capacity = capacity; this.rate = ratePerSec; this.tokens = capacity;
    }

    synchronized boolean allow() {
        long now = System.nanoTime();
        tokens = Math.min(capacity, tokens + (now - last) / 1e9 * rate);
        last = now;
        if (tokens >= 1) { tokens -= 1; return true; }
        return false;
    }
}
```

```javascript
class TokenBucket {
  constructor(capacity, ratePerSec) {
    this.capacity = capacity; this.rate = ratePerSec;
    this.tokens = capacity; this.last = performance.now();
  }

  allow() {
    const now = performance.now();
    this.tokens = Math.min(this.capacity, this.tokens + ((now - this.last) / 1000) * this.rate);
    this.last = now;
    if (this.tokens >= 1) { this.tokens -= 1; return true; }
    return false;
  }
}
```

This works inside one process. With many app servers, keep the counters in a shared store such as Redis and update them atomically (a short Lua script or atomic increments), or enforce limits at the API gateway.

> **Tip:** For login, limit per account as well as per IP. Attackers spread guesses across many IPs (credential stuffing), so a per-IP limit alone does not protect a single account.

## Interview questions

**Q:** Why not store passwords as SHA-256 hashes?

SHA-256 is designed to be fast, so attackers with GPUs can test billions of guesses per second against a leaked database. Password hashing functions such as Argon2id, scrypt or bcrypt are deliberately slow and memory-hard, with a unique salt per user. That makes each guess expensive and precomputed tables useless.

**Q:** Sessions or JWTs for a new web app?

For a web app with one backend, I would use server-side sessions in an HttpOnly, Secure, SameSite cookie: they are simple, small, and can be revoked instantly. JWTs help when many services must verify identity without a shared store, but they cannot be revoked before expiry without extra machinery. If I used JWTs, I would keep access tokens short-lived and pair them with revocable refresh tokens.

**Q:** How do refresh tokens make JWTs safer?

Access tokens live only minutes, so a stolen one is useful briefly. The long-lived refresh token is stored server-side and can be revoked, and with rotation each use issues a new one and invalidates the old. Reuse of an old refresh token reveals theft, and the server can revoke the whole family.

**Q:** What do the HttpOnly, Secure and SameSite cookie flags do?

HttpOnly stops JavaScript from reading the cookie, limiting damage from XSS. Secure ensures it is only sent over HTTPS. SameSite stops the browser from sending it on most cross-site requests, which defends against CSRF.

**Q:** Walk through "Sign in with Google".

My backend redirects the browser to Google with my client ID, redirect URI, a random state and a PKCE challenge. After the user logs in, Google redirects back with a one-time code; my backend checks the state and exchanges the code plus the PKCE verifier for an ID token server to server. I verify the token's signature, issuer, audience and expiry, map Google's user ID to my user, and start my own session.

**Q:** How should API keys be stored?

As hashes, like passwords, so a database leak does not expose working keys; since keys are long and random, a fast hash like SHA-256 is enough. Show the key once at creation, give it scopes and an owner, allow several active keys for rotation, and record last use. Keys travel in headers, never in URLs.

**Q:** How would you rate limit a login endpoint across 20 servers?

Keep counters in a shared store such as Redis, keyed by account and by IP, using a sliding window or token bucket updated atomically. Return 429 with Retry-After when the limit is hit, and add increasing delays or a CAPTCHA after repeated failures. Limiting per account matters because attackers spread attempts across many IPs.

## Further reading

- [Password Storage Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [Session Management Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [Using HTTP cookies (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies)
- [OAuth 2.0 (oauth.net)](https://oauth.net/2/)
- [RFC 7519: JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519)
