---
title: Injection, XSS, CSRF and SSRF in depth
summary: How SQL and command injection, cross-site scripting, cross-site request forgery and server-side request forgery work, shown with vulnerable and fixed code, and the layered defences that stop each one.
level: intermediate
minutes: 18
---
These four vulnerabilities come up in almost every web security interview, and in many code reviews. They share one root cause: the application trusts something it should not, whether user input, the browser's cookies or a URL. After this article you will be able to spot each one in code, explain how an attacker abuses it, and write the fix. Everything here is for defending your own applications; only test systems you own or have written permission to test.

## Injection: when data becomes code

An **interpreter** (a SQL engine, a shell, a template engine) reads a string and executes it. Injection happens when you build that string by gluing in user input, so the input can change the structure of the command, not just fill in a value.

### SQL injection

A login lookup builds its query like this: `"SELECT id, role FROM users WHERE email = '" + email + "'"`. With a normal email it works. Now the input is `' OR '1'='1`. The query becomes:

```sql
SELECT id, role FROM users WHERE email = '' OR '1'='1'
```

The condition is always true, so it returns every user. Other payloads can read other tables (`UNION SELECT`), infer data one bit at a time from response timing (blind injection), or modify data if the database account allows it.

The fix is a **parameterised query** (also called a prepared statement). The SQL text with placeholders and the values are sent to the database separately. The database parses the query first, then treats the values purely as data, so a quote in the input is just a character.

```python
import sqlite3

conn = sqlite3.connect(":memory:")
conn.execute("CREATE TABLE users (id INTEGER, email TEXT, role TEXT)")
conn.execute("INSERT INTO users VALUES (1, 'asha@example.com', 'admin'), (2, 'ravi@example.com', 'user')")

def find_user_unsafe(email):
    query = "SELECT id, role FROM users WHERE email = '" + email + "'"
    return conn.execute(query).fetchall()

def find_user_safe(email):
    return conn.execute("SELECT id, role FROM users WHERE email = ?", (email,)).fetchall()

attack = "' OR '1'='1"
print(find_user_unsafe(attack))
print(find_user_safe(attack))
```

```cpp
#include <sqlite3.h>
#include <iostream>
#include <string>

void printRows(sqlite3_stmt* stmt) {
    while (sqlite3_step(stmt) == SQLITE_ROW)
        std::cout << sqlite3_column_int(stmt, 0) << " " << sqlite3_column_text(stmt, 1) << "\n";
    sqlite3_finalize(stmt);
}

void findUserUnsafe(sqlite3* db, const std::string& email) {
    std::string sql = "SELECT id, role FROM users WHERE email = '" + email + "'";
    sqlite3_stmt* stmt = nullptr;
    sqlite3_prepare_v2(db, sql.c_str(), -1, &stmt, nullptr);
    printRows(stmt);
}

void findUserSafe(sqlite3* db, const std::string& email) {
    sqlite3_stmt* stmt = nullptr;
    sqlite3_prepare_v2(db, "SELECT id, role FROM users WHERE email = ?", -1, &stmt, nullptr);
    sqlite3_bind_text(stmt, 1, email.c_str(), -1, SQLITE_TRANSIENT);
    printRows(stmt);
}
```

```java
import java.sql.*;

public class FindUser {
    static void unsafe(Connection conn, String email) throws SQLException {
        String sql = "SELECT id, role FROM users WHERE email = '" + email + "'";
        try (Statement st = conn.createStatement(); ResultSet rs = st.executeQuery(sql)) {
            while (rs.next()) System.out.println(rs.getInt("id") + " " + rs.getString("role"));
        }
    }

    static void safe(Connection conn, String email) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement("SELECT id, role FROM users WHERE email = ?")) {
            ps.setString(1, email);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) System.out.println(rs.getInt("id") + " " + rs.getString("role"));
            }
        }
    }
}
```

```javascript
import pg from "pg";
const pool = new pg.Pool();

async function findUserUnsafe(email) {
  const sql = `SELECT id, role FROM users WHERE email = '${email}'`;
  return (await pool.query(sql)).rows;
}

async function findUserSafe(email) {
  const result = await pool.query("SELECT id, role FROM users WHERE email = $1", [email]);
  return result.rows;
}
```

With the attack string, the unsafe versions return every user and the safe versions return nothing, because no user has that literal email.

Some things to know beyond the basic fix:

- **Placeholders only work for values**, not table names, column names or `ORDER BY` directions. For those, map user choices to an **allow list** of known identifiers.
- **ORMs help but are not magic.** Their normal methods are parameterised, but raw-query features (string-formatted `raw()` or `query()` calls) are as dangerous as hand-built SQL.
- **Escaping by hand is fragile.** Character sets, numeric contexts and database quirks make home-made escaping a common source of bugs. Use the driver's parameters.
- **Defence in depth:** the application's database account should have only the permissions it needs, so even a successful injection cannot drop tables or read unrelated schemas. Do not show raw database errors to users; they help attackers.

```python
SORTABLE = {"name": "name", "joined": "created_at"}

def list_users(conn, sort_key):
    column = SORTABLE.get(sort_key, "name")
    return conn.execute(f"SELECT id, name FROM users ORDER BY {column}").fetchall()
```

Here the f-string is safe because `column` can only ever be one of two strings you wrote yourself.

### OS command injection

The same mistake with a shell. A network tools page pings a host the user enters:

```python
import subprocess

def ping_unsafe(host):
    return subprocess.run(f"ping -c 1 {host}", shell=True, capture_output=True, text=True).stdout
```

An input of `8.8.8.8; cat /etc/passwd` makes the shell run a second command. The fix is to avoid the shell entirely: pass a list of arguments, so the input is one argument and never parsed by a shell. Then validate it, because even a single argument can be abused if it starts with `-` and is read as an option.

```python
import ipaddress
import subprocess

def ping_safe(host):
    ip = ipaddress.ip_address(host)
    return subprocess.run(["ping", "-c", "1", str(ip)], capture_output=True, text=True).stdout
```

Better still, use a library function instead of calling an external program at all.

## Cross-site scripting (XSS)

XSS is injection into a web page. The attacker gets their JavaScript to run in **another user's browser**, on your site's origin. That script can do anything the user can: read the page, make requests with their session, change what they see, or capture what they type.

There are three kinds:

- **Stored XSS:** the payload is saved (a comment, a profile name) and served to everyone who views it.
- **Reflected XSS:** the payload is in a link (`/search?q=...`) and the server echoes it into the response.
- **DOM-based XSS:** client-side JavaScript takes data from the URL or elsewhere and writes it into the page unsafely, without the server being involved.

```seq
title: Stored XSS in a comment section
actors: Attacker, Site, Victim
Attacker -> Site: post comment containing a script tag
Site -> Site: saves comment without encoding
Victim -> Site: open the article
Site --> Victim: page HTML with the attacker's script inside
Victim -> Victim: browser runs the script as part of the site
note: The script runs with the victim's session on the site's origin, so the same-origin policy does not protect them.
```

A typical DOM-based bug and its fix:

```javascript
const params = new URLSearchParams(location.search);
const query = params.get("q");

// Unsafe: the browser parses query as HTML
document.querySelector("#title").innerHTML = "Results for " + query;

// Safe: the browser treats query as plain text
document.querySelector("#title").textContent = "Results for " + query;
```

The first assignment parses `query` as HTML, so `?q=<img src=x onerror=alert(document.domain)>` runs script. The second sets text, so the browser displays the characters literally.

### Defending against XSS

1. **Encode output for its context.** The core fix. Characters like `<`, `>`, `"`, `'` and `&` become entities in HTML. Modern template engines (Jinja2, Thymeleaf, Razor) and frameworks (React, Angular, Vue) do this **by default**. XSS usually comes from bypassing that default: `dangerouslySetInnerHTML` in React, `v-html` in Vue, `|safe` in Jinja2, or `innerHTML` in plain JavaScript.
2. **Mind the context.** HTML body, HTML attributes, JavaScript strings, CSS and URLs each need different encoding. A URL such as `javascript:alert(1)` in an `href` is dangerous even when HTML-encoded, so allow only `http:` and `https:` links from users.
3. **Sanitise when you must accept HTML.** For rich text, use a maintained sanitiser such as DOMPurify with an allow list of tags, never your own regular expressions.
4. **Add a Content Security Policy** as a second layer. A strict CSP stops inline scripts and scripts from unknown origins, so many injected payloads fail even if encoding was missed.
5. **Limit the blast radius.** HttpOnly session cookies cannot be read by script, although XSS can still act as the user while the page is open.

```http
Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-r4nd0m'; object-src 'none'; base-uri 'none'
```

> **Common mistake:** Validating input on the way in ("strip angle brackets") and calling XSS solved. Data reaches pages from many paths, and what is safe depends on where it is output. Encode at output time, in context.

## Cross-site request forgery (CSRF)

Browsers attach cookies to requests automatically, based on the destination, no matter which site started the request. CSRF abuses this: a malicious site makes the victim's browser send a request to a site where they are logged in, and the cookie authenticates it.

```seq
title: CSRF against a cookie-authenticated site
actors: Victim, Bank, Evil site
Victim -> Bank: log in, receives session cookie
Victim -> Evil site: visits a page (link in a message)
Evil site --> Victim: page with a hidden form that auto-submits to the bank
Victim -> Bank: POST /transfer to=attacker amount=50000, cookie attached
note: The browser added the bank's session cookie because the request goes to the bank.
Bank --> Victim: 200, transfer done; the bank cannot tell the user did not intend it
```

Here is the kind of page the attacker would host. It is shown only so you recognise the pattern.

```html
<form action="https://bank.example/transfer" method="POST" id="f">
  <input type="hidden" name="to" value="attacker-account">
  <input type="hidden" name="amount" value="50000">
</form>
<script>document.getElementById("f").submit();</script>
```

The attacker cannot read the response (the same-origin policy prevents that), but CSRF does not need to: the damage is the state change.

### Defending against CSRF

- **SameSite cookies.** With `SameSite=Lax` (the default in Chrome when unspecified) the cookie is not sent on cross-site POSTs, which blocks the classic attack. `Strict` blocks even cross-site links. Set it explicitly; do not rely on browser defaults.
- **Anti-CSRF tokens.** The server puts a random, per-session token in each form and checks it on submission. The attacker's page cannot read the token, so it cannot include it. Most frameworks (Django, Rails, Spring Security, Laravel) do this for you; keep it on.
- **Check Origin or Sec-Fetch-Site headers** on state-changing requests and reject ones from other sites.
- **Never change state with GET.** Links and image tags can trigger GETs from anywhere.
- **Re-authenticate for critical actions** such as changing email, password or payee details.

A minimal token check, comparing in constant time so the comparison does not leak information through timing:

```python
import hmac
import secrets

def issue_csrf_token(session):
    session["csrf"] = secrets.token_urlsafe(32)
    return session["csrf"]

def check_csrf(session, submitted):
    expected = session.get("csrf")
    if not expected or not submitted or not hmac.compare_digest(expected, submitted):
        raise PermissionError("CSRF check failed")
```

APIs that authenticate with an `Authorization: Bearer` header, not cookies, are not exposed to classic CSRF, because browsers do not attach that header automatically. That is one reason token-based SPAs worry more about XSS than CSRF.

## Server-side request forgery (SSRF)

Many features make your **server** fetch a URL supplied by a user: "import profile picture from URL", link previews, webhooks, PDF generators that load images. SSRF is when an attacker points that fetch at something only the server can reach.

```seq
title: SSRF reaching a cloud metadata service
actors: Attacker, App server, Metadata service, Internal admin
Attacker -> App server: preview this URL: http://169.254.169.254/...
App server -> Metadata service: GET (from inside the cloud network)
Metadata service --> App server: temporary cloud credentials
App server --> Attacker: "preview" contains the credentials
Attacker -> App server: preview http://10.0.3.7:8080/admin/users
App server -> Internal admin: GET, trusted because it comes from inside
```

Targets include cloud metadata endpoints (which can hand out credentials), internal admin panels, databases and other services that assume "internal means trusted". SSRF was a key step in several large cloud data breaches, which is why OWASP highlights it (now inside A01 Broken Access Control).

### Defending against SSRF

- **Allow-list destinations** where possible: only fetch from known domains, such as your own CDN.
- **Otherwise, validate the resolved address**, not the text of the URL. Resolve the host name and reject private, loopback, link-local and other non-public ranges. Attackers use tricks like `http://0x7f000001/`, IPv6 forms, or a domain that resolves to `127.0.0.1`, so string checks fail.
- **Pin the address you checked** and connect to it, and **disable redirects** (or re-check each hop), because DNS rebinding and redirects can swap a safe address for an internal one after your check.
- **Allow only needed schemes** (usually `https`), blocking `file:`, `gopher:` and others.
- **Enforce it in the network too:** run URL-fetching code in an isolated service whose egress firewall blocks internal ranges, and use hardened metadata services (for example AWS IMDSv2, which requires a session token that a simple forged GET cannot obtain).

```python
import ipaddress
import socket
from urllib.parse import urlparse

def resolve_public_ips(url):
    parts = urlparse(url)
    if parts.scheme != "https" or not parts.hostname:
        raise ValueError("only https URLs are allowed")
    infos = socket.getaddrinfo(parts.hostname, parts.port or 443, proto=socket.IPPROTO_TCP)
    ips = {ipaddress.ip_address(info[4][0].split("%")[0]) for info in infos}
    if not ips or any(not ip.is_global for ip in ips):
        raise ValueError("destination is not a public address")
    return ips
```

The caller should then connect to one of the returned addresses directly (sending the original host name for TLS and the Host header) with redirects turned off, so the address cannot change between check and use.

## The common thread

| Vulnerability | What is trusted wrongly | Primary fix | Second layer |
|---------------|------------------------|-------------|--------------|
| SQL injection | User input inside a query | Parameterised queries | Least-privilege DB user, allow lists for identifiers |
| Command injection | User input inside a shell command | No shell; argument lists; libraries | Input validation, sandboxing |
| XSS | User input inside a page | Context-aware output encoding | CSP, sanitiser for rich HTML, HttpOnly cookies |
| CSRF | The browser's automatic cookies | SameSite cookies and anti-CSRF tokens | Origin checks, re-authentication |
| SSRF | A user-supplied URL fetched by the server | Allow lists, resolved-IP validation | Egress firewall, hardened metadata service |

## Interview questions

**Q:** How do parameterised queries prevent SQL injection?

The query text with placeholders is sent and parsed separately from the values, so the database already knows the query's structure before it sees the input. Input is then bound purely as data and can never become SQL syntax. Escaping and validation are weaker substitutes.

**Q:** Can you use a parameter for a column name in ORDER BY?

No, placeholders only work for values. Map the user's choice to an allow list of known column names in code and insert only the chosen known identifier.

**Q:** What is the difference between stored, reflected and DOM-based XSS?

Stored XSS saves the payload on the server so it is served to every viewer. Reflected XSS bounces it off the server from a crafted link in a single response. DOM-based XSS happens entirely in client-side JavaScript that writes untrusted data, such as URL parameters, into the page unsafely.

**Q:** How would you prevent XSS in a React application?

Rely on React's default escaping, avoid dangerouslySetInnerHTML, and if rich HTML is needed sanitise it with a maintained library like DOMPurify. Validate URL schemes for user-provided links, add a strict Content Security Policy, and keep session cookies HttpOnly.

**Q:** Explain CSRF and two defences.

CSRF tricks a logged-in user's browser into sending a state-changing request to a site, relying on cookies being attached automatically. SameSite cookies stop the browser sending the cookie on cross-site requests, and anti-CSRF tokens require a secret value the attacker's page cannot read. Checking the Origin header adds another layer.

**Q:** Why is a JWT in an Authorization header not vulnerable to classic CSRF?

Browsers do not attach the Authorization header automatically on cross-site requests; the application's own JavaScript must add it. The attacker's page cannot read the token, so it cannot forge the header. That design shifts the main risk to XSS stealing the token.

**Q:** What is SSRF, and why is checking the URL string not enough?

SSRF is making a server send requests to destinations the attacker chooses, such as internal services or cloud metadata. String checks are bypassed with alternative IP encodings, domains that resolve to internal addresses, redirects and DNS rebinding. You must resolve the host, validate the actual IP, pin it, block redirects, and enforce egress rules in the network.

**Q:** Why should you compare CSRF tokens with a constant-time function?

A normal string comparison may stop at the first different character, so response timing can leak how much of a guess was correct. Constant-time comparison such as hmac.compare_digest takes the same time regardless, removing that signal.

## Further reading

- [OWASP SQL Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- [OWASP Cross Site Scripting Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
- [OWASP Cross-Site Request Forgery Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [OWASP Server-Side Request Forgery Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
- [PortSwigger Web Security Academy (free labs)](https://portswigger.net/web-security)
