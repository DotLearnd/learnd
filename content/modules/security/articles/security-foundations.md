---
title: Security foundations, CIA, threats, attack surface and core principles
summary: The vocabulary every security conversation uses, the CIA triad, threat actors, risk, attack surface, defence in depth and least privilege, with examples you can reuse in interviews.
level: beginner
minutes: 13
---
Security interviews, even for general software roles, start with the basics: what are you protecting, from whom, and how do you reason about it? After this article you will be able to explain the CIA triad with real examples, tell a threat from a vulnerability from a risk, describe your system's attack surface, and apply defence in depth and least privilege to a design.

## What security is protecting: the CIA triad

Start with a familiar system: a college's online results portal. Three things can go wrong.

1. Someone reads another student's marks before results are announced.
2. Someone changes their own marks from 54 to 94.
3. On results day, the portal is down for six hours.

These map to the three properties of the **CIA triad**:

| Property | Means | Failure in the portal | Typical controls |
|----------|-------|----------------------|------------------|
| **Confidentiality** | Only authorised people can read data | Marks leaked early | Access control, encryption, data minimisation |
| **Integrity** | Data is accurate and changes only in authorised ways | Marks altered | Authorisation checks, hashing and signatures, audit logs, input validation |
| **Availability** | The system works when people need it | Portal down on results day | Redundancy, load balancing, backups, DDoS protection, capacity planning |

The three often pull against each other. Encrypting everything and requiring three approvals for every change improves confidentiality and integrity, but if staff cannot get the job done, availability suffers. Good security is about balance, not maximum lock-down.

Two more properties often join the triad:

- **Authenticity:** you can trust who sent something (a signed email, a verified login).
- **Non-repudiation:** someone cannot later deny they did something, because there is trustworthy evidence, such as a digital signature or a tamper-evident log.

You will also hear **AAA**: authentication (who are you?), authorisation (what may you do?) and accounting or auditing (what did you do?).

## Threats, vulnerabilities and risk

These words get used loosely. In an interview, use them precisely.

- An **asset** is something of value: customer data, money, uptime, reputation, source code.
- A **vulnerability** is a weakness: an unpatched library, a missing permission check, a weak password policy.
- A **threat** is something that could exploit a weakness and cause harm: a criminal group, a careless insider, a flood.
- An **exploit** is the actual technique or code that uses a vulnerability.
- **Risk** combines how likely harm is with how bad it would be. A common rough model is risk = likelihood × impact.

An example: an internal admin page with no login (vulnerability) that is reachable from the internet (exposure), in a company that criminals actively scan for such pages (threat), holding customer Aadhaar-linked records (high-impact asset). High likelihood times high impact means high risk: fix it first.

Once you know a risk, you have four choices: **mitigate** it (add controls), **avoid** it (do not build the feature or store the data), **transfer** it (insurance, a payment provider that handles card data) or **accept** it (document why it is tolerable). "We decided not to store card numbers at all" is often the best security decision a team makes.

## Who attacks: threat actors

Different attackers have different motives, skills and patience. Designing for the right ones keeps effort sensible.

| Actor | Motive | Typical methods |
|-------|--------|-----------------|
| Opportunistic attackers | Curiosity, bragging, easy money | Automated scanners, public exploits against unpatched systems, credential stuffing |
| Organised cybercriminals | Money | Phishing, ransomware, fraud, selling stolen data |
| Hacktivists | Political or social causes | Defacement, DDoS, leaking data |
| Insiders | Grudges, money, or simple mistakes | Misusing legitimate access, mishandling data |
| Nation-state groups (often called APTs) | Espionage, disruption | Patient, well-funded, custom tools, supply chain attacks |

Most organisations are hit by the first two groups through boring, well-known weaknesses: reused passwords, missing patches, misconfigured storage. Fixing the basics stops most real attacks. Insiders are a reminder that "inside the network" must not mean "trusted".

## Attack surface

The **attack surface** is the sum of all the places an attacker can try to get in or extract data. Think of it in three parts.

- **Digital:** every open port, public API endpoint, login page, file upload, admin panel, third-party script, dependency, cloud storage bucket and exposed credential.
- **Physical:** laptops that can be stolen, unlocked server rooms, USB ports.
- **Human:** employees who can be phished or phoned, support staff who can be talked into a password reset.

Two habits follow. First, **know your surface**: keep an inventory of services, endpoints and dependencies, because you cannot protect what you have forgotten exists. Forgotten test servers and old API versions are classic entry points. Second, **shrink it**: turn off unused features, close ports, remove old endpoints, delete data you no longer need. Every removed feature is a feature that cannot be attacked.

## Defence in depth

No single control is perfect. Passwords get phished, firewalls get misconfigured, developers make mistakes. **Defence in depth** stacks independent layers so that one failure does not mean a breach.

```flow
title: Defence in depth for a web application
Attacker -> Edge: DDoS protection, WAF, rate limits
Edge -> Network: firewall, private subnets
Network -> Identity: MFA, short-lived tokens
Identity -> Application: authorisation checks, input validation
Application -> Data: encryption, least-privilege DB user
note: Monitoring and logging watch every layer, so an attacker who gets past one is noticed.
```

Here is how it plays out in a realistic attack, where each step is stopped by a different layer:

```seq
title: One phishing email, several layers
actors: Attacker, Employee, Login, App, Database, Monitoring
Attacker -> Employee: phishing email with fake login page
Employee -> Attacker: types password (first layer failed)
Attacker -> Login: logs in with stolen password
Login --> Attacker: MFA challenge (phishing-resistant key required)
note: If MFA was also bypassed, the next layers still matter.
Attacker -> App: requests all customer records
App --> Attacker: 403, the employee's role cannot export data
Attacker -> Database: tries direct connection
Database --> Attacker: refused, database is not reachable from outside
Monitoring -> Monitoring: alert on unusual login location and denied requests
```

The lesson for interviews: when asked "how would you secure X?", answer in layers, not with one magic control.

## Least privilege

**Least privilege** means every user, service and process gets only the permissions it needs for its job, for only as long as it needs them. When something is compromised, the damage is limited to what it could do.

Examples you can apply this week:

- The web application's database user can `SELECT`, `INSERT` and `UPDATE` the tables it uses. It cannot `DROP` tables or read the payroll schema.
- A CI pipeline that deploys one service has credentials for that service only, not for the whole cloud account.
- Engineers do not have standing production admin access; they request time-limited access that is logged.
- A container runs as a non-root user with a read-only file system.

```sql
CREATE ROLE results_app LOGIN PASSWORD 'from-secrets-manager';
GRANT SELECT ON students, subjects TO results_app;
GRANT SELECT, INSERT, UPDATE ON marks TO results_app;
REVOKE ALL ON staff_salaries FROM results_app;
```

### Deny by default

A close cousin of least privilege: when there is no rule that explicitly allows an action, the answer is no. Permissions are an allow list, and an unknown role or action must never fall through to "allowed".

```python
ALLOWED = {
    "viewer": {"read"},
    "editor": {"read", "write"},
    "admin": {"read", "write", "delete"},
}

def is_allowed(role, action):
    return action in ALLOWED.get(role, set())

print(is_allowed("editor", "write"), is_allowed("editor", "delete"), is_allowed("intern", "read"))
```

```cpp
#include <iostream>
#include <map>
#include <set>
#include <string>

const std::map<std::string, std::set<std::string>> ALLOWED = {
    {"viewer", {"read"}},
    {"editor", {"read", "write"}},
    {"admin", {"read", "write", "delete"}},
};

bool isAllowed(const std::string& role, const std::string& action) {
    auto it = ALLOWED.find(role);
    return it != ALLOWED.end() && it->second.count(action) > 0;
}

int main() {
    std::cout << std::boolalpha << isAllowed("editor", "write") << " "
              << isAllowed("editor", "delete") << " " << isAllowed("intern", "read") << "\n";
}
```

```java
import java.util.Map;
import java.util.Set;

public class Access {
    static final Map<String, Set<String>> ALLOWED = Map.of(
        "viewer", Set.of("read"),
        "editor", Set.of("read", "write"),
        "admin", Set.of("read", "write", "delete"));

    static boolean isAllowed(String role, String action) {
        return ALLOWED.getOrDefault(role, Set.of()).contains(action);
    }

    public static void main(String[] args) {
        System.out.println(isAllowed("editor", "write") + " " + isAllowed("editor", "delete") + " " + isAllowed("intern", "read"));
    }
}
```

```javascript
const ALLOWED = {
  viewer: new Set(["read"]),
  editor: new Set(["read", "write"]),
  admin: new Set(["read", "write", "delete"]),
};

function isAllowed(role, action) {
  return Object.hasOwn(ALLOWED, role) && ALLOWED[role].has(action);
}

console.log(isAllowed("editor", "write"), isAllowed("editor", "delete"), isAllowed("intern", "read"));
```

All four print true, false, false. The unknown role `intern` gets nothing, rather than crashing or, worse, being allowed.

> **Common mistake:** Writing permission checks as a block list ("deny if role is guest"). The day someone adds a new role, it silently gets full access.

## More principles worth naming

- **Fail securely.** When something breaks, fail closed. If the authorisation service is unreachable, deny the request rather than skip the check.
- **Secure defaults.** New accounts get minimal rights, new storage buckets are private, debug mode is off in production. Users rarely change defaults, so defaults decide your real security.
- **Separation of duties.** No single person can both create a vendor and approve payments to it. In code, the author of a change should not be its only reviewer.
- **Complete mediation.** Check permission on every request, not just when the page loads. Hiding a button in the UI is not access control.
- **Keep it simple.** Complex systems hide bugs. A small, well-understood design is easier to secure.
- **Do not rely on secrecy of design.** A system should stay secure even if attackers know how it works; only keys and passwords should be secret.
- **Zero trust.** Do not trust a request because it comes from inside the network. Authenticate and authorise every request, from every location.

## Interview questions

**Q:** Explain the CIA triad with an example.

Confidentiality means only authorised people can read data, integrity means data is not altered without authorisation, and availability means the system is up when needed. For a banking app: leaking a statement breaks confidentiality, changing a balance breaks integrity, and the app being down during salary day breaks availability.

**Q:** What is the difference between a threat, a vulnerability and a risk?

A vulnerability is a weakness, such as an unpatched server. A threat is something that could exploit it, such as a ransomware group. Risk combines the likelihood that the threat exploits the weakness with the impact if it does, and it is what you prioritise by.

**Q:** What is defence in depth?

It is layering independent controls so that the failure of one does not lead to a breach. For a web app that might mean a WAF and rate limits at the edge, private networking, MFA, authorisation checks in code, encryption and least-privilege database access, with monitoring across all layers.

**Q:** What is the principle of least privilege and how would you apply it to a microservice?

Give each identity only the permissions it needs, for only as long as it needs them. For a microservice: its own database user limited to its tables and operations, a cloud role that can read only its own secrets and buckets, and a container running as a non-root user.

**Q:** What is an attack surface and how do you reduce it?

It is every point where an attacker could interact with or extract data from a system: open ports, endpoints, dependencies, admin panels, people. Reduce it by keeping an inventory, removing unused features and old endpoints, closing ports, limiting who can reach admin interfaces, and deleting data you no longer need.

**Q:** Why is hiding a button in the UI not enough to protect an admin action?

Attackers can call the API directly without using your UI. The server must check authorisation on every request (complete mediation), regardless of what the client shows.

**Q:** What does "fail securely" mean?

When a component fails, the system should end up in a safe state, usually denying access. For example, if the permission service times out, the request is rejected, not allowed through unchecked.

## Further reading

- [OWASP Developer Guide](https://owasp.org/www-project-developer-guide/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [Information security on Wikipedia](https://en.wikipedia.org/wiki/Information_security)
- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework)
