---
title: Authentication and authorisation, passwords, sessions, JWT, OAuth and access control
summary: Store passwords safely with Argon2id or bcrypt, choose between sessions and JWTs, follow OAuth 2.0 and OpenID Connect flows step by step, add MFA, and model permissions with RBAC and ABAC.
level: intermediate
minutes: 19
---
Login is the front door of almost every application, and interviewers love it because it mixes cryptography, HTTP, protocol design and judgement. After this article you will be able to store passwords correctly, explain when to use sessions or JWTs, draw the OAuth 2.0 authorisation code flow with PKCE, explain what OpenID Connect adds, pick MFA methods, and design permissions with RBAC or ABAC.

## Two different questions

- **Authentication (authN)** answers "who are you?" Passwords, passkeys, OTPs and "Sign in with Google" are all authentication.
- **Authorisation (authZ)** answers "what are you allowed to do?" Roles, permissions and ownership checks are authorisation.

Authentication happens once per login; authorisation happens on **every request**. A system can authenticate perfectly and still leak everything through a missing authorisation check, which is why Broken Access Control tops the OWASP list.

## Storing passwords

You must be able to check a password without being able to recover it. Look at the options from worst to best:

| Approach | Problem |
|----------|---------|
| Plain text | One database leak exposes every password, and people reuse passwords elsewhere |
| Encrypted | Whoever has the key (or steals it with the database) decrypts everything |
| Fast hash (MD5, SHA-256) | Identical passwords give identical hashes; GPUs try billions of guesses per second |
| Fast hash with a salt | Stops precomputed tables, but guessing is still extremely fast |
| **Slow, salted password hash** (Argon2id, scrypt, bcrypt) | Each guess costs real time and memory, so cracking is expensive |

Two ideas make the last row work:

- A **salt** is a random value, unique per user, stored with the hash. Two users with the password `India@123` get different hashes, and precomputed "rainbow tables" are useless.
- A **work factor** makes each hash deliberately slow (tens to hundreds of milliseconds) and, for Argon2 and scrypt, memory-hungry, which cripples GPU cracking. Logging in once is fine; trying billions of guesses is not.

As of 2026, OWASP recommends **Argon2id** first (a minimum of 19 MiB memory, 2 iterations, 1 degree of parallelism), then scrypt, with **bcrypt** (work factor 10 or more) for legacy systems. bcrypt only uses the first 72 bytes of input, so enforce a maximum password length. PBKDF2 with 600,000 iterations of HMAC-SHA256 is the choice where FIPS compliance is required. The libraries below generate the salt and encode the algorithm, parameters and salt into the stored string for you.

```python
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

ph = PasswordHasher()
stored = ph.hash("correct horse battery staple")
print(stored)

def check(stored_hash, attempt):
    try:
        return ph.verify(stored_hash, attempt)
    except VerifyMismatchError:
        return False

print(check(stored, "correct horse battery staple"), check(stored, "wrong"))
```

```cpp
#include <sodium.h>
#include <cstring>
#include <iostream>

int main() {
    if (sodium_init() < 0) return 1;
    const char* password = "correct horse battery staple";
    char stored[crypto_pwhash_STRBYTES];
    if (crypto_pwhash_str(stored, password, std::strlen(password),
                          crypto_pwhash_OPSLIMIT_INTERACTIVE,
                          crypto_pwhash_MEMLIMIT_INTERACTIVE) != 0)
        return 1;
    std::cout << stored << "\n";
    bool ok = crypto_pwhash_str_verify(stored, password, std::strlen(password)) == 0;
    bool bad = crypto_pwhash_str_verify(stored, "wrong", 5) == 0;
    std::cout << std::boolalpha << ok << " " << bad << "\n";
}
```

```java
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

public class Passwords {
    public static void main(String[] args) {
        PasswordEncoder encoder = Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8();
        String stored = encoder.encode("correct horse battery staple");
        System.out.println(stored);
        System.out.println(encoder.matches("correct horse battery staple", stored) + " " + encoder.matches("wrong", stored));
    }
}
```

```javascript
import argon2 from "argon2";

const stored = await argon2.hash("correct horse battery staple");
console.log(stored);
console.log(await argon2.verify(stored, "correct horse battery staple"), await argon2.verify(stored, "wrong"));
```

Each prints a string starting with `$argon2id$`, followed by `true false`. Store that whole string in one column. When you raise the parameters later, rehash a user's password at their next successful login.

Around the hash, a sound login also needs: rate limiting and progressive delays per account and per IP, the same generic message for "no such user" and "wrong password", checks of new passwords against lists of breached passwords, and no arbitrary composition rules (length matters far more than forcing a symbol).

## Sessions: the classic approach

After a successful login, the server creates a **session**: a random, unguessable ID mapped to the user in a server-side store (memory, a database or Redis), and sends the ID in a cookie.

```seq
title: Cookie session login
actors: Browser, App, Session store
Browser -> App: POST /login email + password
App -> App: verify Argon2id hash
App -> Session store: create session 9f2c... for user 42, expires in 30 min idle
App --> Browser: Set-Cookie: sid=9f2c...; HttpOnly; Secure; SameSite=Lax
Browser -> App: GET /orders, Cookie: sid=9f2c...
App -> Session store: who is 9f2c...?
Session store --> App: user 42
App --> Browser: user 42's orders
```

Good session hygiene: generate IDs with a secure random generator, **issue a new ID at login** (to prevent session fixation), expire sessions after idle time and an absolute maximum, delete them on logout and on password change, and protect the cookie with `HttpOnly`, `Secure` and `SameSite`.

The strength of sessions is control: to log someone out everywhere, delete their sessions. The cost is a lookup per request, which a fast shared store like Redis makes cheap.

## JSON Web Tokens (JWT)

A JWT is a **signed** token that carries claims itself, so the server can check it without a lookup. It has three base64url parts separated by dots: `header.payload.signature`.

```json
{
  "header": { "alg": "RS256", "typ": "JWT", "kid": "2026-key-1" },
  "payload": {
    "iss": "https://auth.shop.example",
    "sub": "user-42",
    "aud": "orders-api",
    "scope": "orders:read",
    "iat": 1796990400,
    "exp": 1796991300
  }
}
```

The signature covers the header and payload. **HS256** uses one shared secret (anyone who can verify can also create tokens). **RS256** or **ES256/EdDSA** use a private key to sign and a public key to verify, so many services can verify tokens without being able to mint them.

> **Common mistake:** Thinking a JWT is encrypted. A normal JWT is only signed; anyone can base64-decode the payload. Never put secrets or sensitive personal data in it.

Validation rules that prevent real attacks:

- **Fix the expected algorithm** on the server. Never trust the token's own `alg` header: the old `alg: none` trick and "algorithm confusion" (treating an RSA public key as an HMAC secret) both exploited that.
- **Check `exp`, `iss` and `aud`.** A token issued for another service must be rejected.
- **Keep access tokens short-lived** (minutes). Because a JWT is valid until it expires, revoking one early needs extra machinery such as a deny list.
- Use **refresh tokens**, stored securely and rotated on each use, to get new access tokens without logging in again. A reused refresh token signals theft.

### Sessions or JWT?

| | Server-side session | JWT access token |
|--|--------------------|------------------|
| State | In a store on the server | In the token itself |
| Per-request cost | One store lookup | Signature check, no lookup |
| Revocation | Immediate (delete the session) | Hard until expiry; needs short lifetimes or a deny list |
| Size | Small cookie | Larger (hundreds of bytes or more) |
| Best for | Traditional web apps, one backend | APIs, many services, third-party clients |

A common, sensible pattern: a browser app talks to its own backend with a session cookie, and that backend calls internal services with short-lived JWTs. In the browser, prefer an `HttpOnly` cookie over `localStorage` for anything long-lived, because script injected by XSS can read `localStorage`.

## OAuth 2.0: delegated authorisation

Suppose a printing website wants to fetch photos from your cloud photo account. Giving it your password would be terrible: it gets full access, forever. **OAuth 2.0** lets you grant the site a limited, revocable **access token** instead.

The roles:

- **Resource owner:** you.
- **Client:** the printing website.
- **Authorisation server:** the photo service's login and consent system, which issues tokens.
- **Resource server:** the photo API, which accepts tokens.

**Scopes** limit what the token allows, such as `photos.read`.

The flow for web, mobile and single-page apps is the **authorisation code flow with PKCE** (Proof Key for Code Exchange). The current OAuth security best practice (RFC 9700) recommends PKCE for all clients and retires the old implicit and password grants.

```seq
title: OAuth 2.0 authorisation code flow with PKCE
actors: User, Client app, Auth server, Photo API
Client app -> Client app: make random code_verifier and code_challenge = SHA256(verifier)
Client app -> User: redirect to Auth server with client_id, scope, state, code_challenge
User -> Auth server: log in and approve "read your photos"
Auth server --> Client app: redirect back with code and state
note: The client checks state matches what it sent, which blocks CSRF on the callback.
Client app -> Auth server: POST /token with code and code_verifier
note: The server hashes the verifier and compares it to the challenge. A stolen code alone is useless.
Auth server --> Client app: access token (and refresh token)
Client app -> Photo API: GET /photos, Authorization: Bearer token
Photo API --> Client app: photos, within the granted scope
```

Other grants to know:

- **Client credentials:** for service-to-service calls with no user. The service authenticates with its own credentials and gets a token.
- **Device authorisation:** for TVs and CLIs without a browser. The device shows a code; you approve on your phone.

## OpenID Connect: adding login

OAuth answers "may this app access these photos?" It was not designed to tell the app **who the user is**. Using an OAuth access token as proof of identity has caused real vulnerabilities.

**OpenID Connect (OIDC)** is a thin identity layer on top of OAuth 2.0. The client asks for the `openid` scope (plus `profile` or `email` if needed), runs the same authorisation code flow, and receives an **ID token** alongside the access token. The ID token is a JWT meant for the client, with claims such as:

- `iss`: which provider issued it,
- `sub`: a stable unique ID for the user at that provider,
- `aud`: your client ID (reject tokens meant for other apps),
- `exp` and `iat`: validity,
- `nonce`: echoes a random value the client sent, to block replay.

The client validates the signature using keys published by the provider, checks those claims, and then knows who logged in. "Sign in with Google" or "Sign in with Microsoft" is OIDC. Providers publish their endpoints and keys at a discovery URL ending in `/.well-known/openid-configuration`.

| | OAuth 2.0 | OpenID Connect |
|--|-----------|----------------|
| Purpose | Delegated access to APIs (authorisation) | Login and identity (authentication) |
| Key token | Access token, for the API | ID token, for the client |
| Scope | App-defined, like `photos.read` | Must include `openid` |

## Multi-factor authentication

Factors are something you **know** (password, PIN), something you **have** (phone, security key) and something you **are** (fingerprint, face). MFA combines at least two different kinds, so a stolen password alone is not enough.

| Method | Strength | Weakness |
|--------|----------|----------|
| SMS or voice OTP | Better than nothing | SIM swap, interception, can be phished |
| Authenticator app (TOTP, RFC 6238) | Codes generated offline from a shared secret every 30 seconds | Can still be phished in real time |
| Push approval | Convenient | "MFA fatigue": attackers spam prompts until someone taps Approve; number matching helps |
| Passkeys / WebAuthn / security keys | **Phishing-resistant**: the browser binds the credential to the real site's origin, so a fake site cannot use it | Needs device support and recovery planning |

Recovery flows (lost phone, reset email) are often the weakest link. Give them the same care as login itself.

## Authorisation models

### RBAC: role-based access control

Users get **roles**, roles get **permissions**. A support agent role can view orders and issue refunds up to a limit; a viewer can only view. RBAC is simple to understand and audit, and most applications start here. Its weakness is **role explosion**: "support agent for Mumbai, refunds under ₹5,000" becomes a new role for every combination.

### ABAC: attribute-based access control

Decisions use **attributes** of the user, the resource, the action and the environment, evaluated by a policy. For example: a doctor may read a patient record if they are in the same hospital as the patient, the patient is assigned to them, and the request comes during an active shift.

```python
def can_read_record(user, record, now):
    return (
        "doctor" in user.roles
        and user.hospital_id == record.hospital_id
        and user.id in record.care_team_ids
        and user.shift_start <= now <= user.shift_end
    )
```

ABAC is far more expressive, at the cost of policies that are harder to test and audit. Large systems often combine them: roles for broad permissions, attributes and ownership for fine-grained checks. Related models include **ReBAC** (relationship-based: "can edit because they are an editor of the folder containing this file"), popularised by Google's Zanzibar paper, and policy engines such as Open Policy Agent that move rules out of application code.

Wherever the rules live, enforce them **on the server, on every request**, in one shared layer rather than scattered `if` statements, and deny by default.

## Interview questions

**Q:** How should passwords be stored?

As salted hashes from a deliberately slow, memory-hard password hashing function, preferably Argon2id, otherwise scrypt or bcrypt, never plain text, encryption or a fast hash. The salt is unique per user and stored with the hash; the work factor makes guessing expensive. Rehash with stronger parameters when users log in.

**Q:** Why not just use SHA-256 with a salt?

SHA-256 is designed to be fast, so attackers with GPUs can test billions of candidate passwords per second even with salts. Password hashes like Argon2id are intentionally slow and memory-hard, which makes each guess costly.

**Q:** What are the trade-offs between sessions and JWTs?

Sessions keep state on the server, so revocation is immediate but every request needs a lookup. JWTs are self-contained and verifiable anywhere without a lookup, which suits distributed APIs, but they cannot easily be revoked before expiry and are larger. Short-lived access tokens with rotated refresh tokens are the usual compromise.

**Q:** What should a server check when validating a JWT?

The signature using the expected algorithm and key (never trusting the token's own alg header), the expiry, the issuer and the audience, and any required scopes. It should reject tokens that fail any check.

**Q:** Explain the OAuth 2.0 authorisation code flow with PKCE.

The client creates a random code verifier and sends its hash as the code challenge when redirecting the user to the authorisation server. After the user logs in and consents, the server redirects back with a short-lived code. The client exchanges the code plus the original verifier for tokens, so an attacker who intercepts the code cannot redeem it.

**Q:** What is the difference between OAuth 2.0 and OpenID Connect?

OAuth 2.0 is for delegated authorisation: it gives a client an access token to call an API on the user's behalf. OpenID Connect adds authentication on top, issuing a signed ID token that tells the client who the user is. Use OIDC for login.

**Q:** Why are passkeys considered phishing-resistant while OTP codes are not?

A user can type an OTP into a fake site, which relays it to the real one in real time. A passkey's signature is bound by the browser to the real site's origin, so a look-alike domain cannot obtain a valid response.

**Q:** When would you choose ABAC over RBAC?

When access depends on context such as ownership, department, location or time, and expressing it with roles would create a role for every combination. Many systems use RBAC for broad permissions and attribute or ownership checks for fine-grained decisions.

## Further reading

- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [OAuth 2.0 overview at oauth.net](https://oauth.net/2/)
- [How OpenID Connect works, from the OpenID Foundation](https://openid.net/foundation/how-connect-works/)
- [Introduction to JSON Web Tokens at jwt.io](https://jwt.io/introduction)
