---
title: Design Splitwise (expense sharing)
summary: Design an expense-sharing app with equal, exact and percentage splits, a balance ledger kept in integer paise, and a debt-simplification algorithm, with the extension questions interviewers ask.
level: intermediate
minutes: 16
---
Splitwise-style questions are popular at Indian product companies because everyone has split a Goa trip bill, and because the problem hides three real engineering points: **splits that must add up exactly**, **money that must never be stored as floating point**, and **simplifying who-pays-whom**. After this article you can model the domain, write the split strategies and the ledger, and explain the debt-simplification algorithm and its limits.

## Step 1: Clarify requirements

- *Who shares expenses?* Users, optionally inside groups (a "Goa trip" group).
- *How can an expense be split?* **Equal**, **exact amounts**, or **percentages**. (Shares by weight, like 2:1:1, is a good extension.)
- *Can one expense have several payers?* Start with one payer; mention multiple payers as an extension.
- *What should users see?* Their net balance, who owes whom, and a simplified settlement plan.
- *Currency?* Single currency (INR) for now.
- *Settling up?* A user can record a payment to another user, which reduces the debt.

**Non-functional:** balances must always be exactly right (sum of all balances in a group is zero); adding a new split type should not change existing code.

## Step 2: Entities

| Entity | Responsibility |
|---|---|
| `User` | ID, name, contact |
| `Group` | Members and the expenses recorded in the group |
| `Expense` | Who paid, total amount, participants, split type, description, date |
| `SplitStrategy` | Interface: turns an amount + participants (+ inputs) into each person's share |
| `EqualSplit`, `ExactSplit`, `PercentSplit` | Implementations with their own validation |
| `Ledger` (balance sheet) | Net balance per user (positive: is owed; negative: owes) |
| `DebtSimplifier` | Produces a short list of payments that settles all balances |
| `ExpenseService` | `addExpense`, `settleUp`, `balances`, `simplify` |

Relationships: `Group` ◇— `User` (aggregation: users exist outside groups), `Group` ◆— `Expense`, `Expense` ⇢ `SplitStrategy`, `ExpenseService` uses `Ledger` and `DebtSimplifier`.

## Step 3: Design decisions that matter

**Store money as integers.** `0.1 + 0.2` is not `0.3` in binary floating point. Keep amounts in **paise** as integers (or `BigDecimal` in Java). ₹899.50 becomes `89950`.

**Splits must add up exactly.** ₹100 split three ways is not 33.33 × 3 = 99.99. Give the leftover paise to some participants: 3334, 3333, 3333. Exact and percentage splits must be validated: exact shares must sum to the total; percentages must sum to 100.

**Store net balances, not every pairwise debt.** For each user, keep one number: total paid minus total share. The sum across all users is always zero. Pairwise "who owes whom" can be derived, and simplification works on net balances.

**Strategy for split types.** Each split type validates its own input and computes shares. Adding "split by shares 2:1:1" is a new class.

```seq
title: Adding a dinner expense split equally
actors: Asha, ExpenseService, EqualSplit, Ledger
Asha -> ExpenseService: addExpense(paidBy=Asha, 90000 paise, [Asha, Ravi, Meera], EQUAL)
ExpenseService -> EqualSplit: shares(90000, 3 users)
EqualSplit --> ExpenseService: Asha 30000, Ravi 30000, Meera 30000
ExpenseService -> Ledger: each participant's net -= share
ExpenseService -> Ledger: Asha's net += 90000
note: Net balances are now Asha +60000, Ravi -30000, Meera -30000. They always sum to zero.
Ledger --> Asha: updated balances
```

## Step 4: Simplifying debts

After a trip, raw debts form a tangle: Aman owes Bela ₹100, Bela owes Chirag ₹100. Two payments are unnecessary. Only **net** positions matter: Aman −100, Bela 0, Chirag +100, so one payment (Aman to Chirag) settles everything.

```flow
title: Net balances let two debts collapse into one
Aman -> Bela: owes ₹100
Bela -> Chirag: owes ₹100
Aman -> Chirag: after simplifying, pays ₹100
note: Bela's net balance is zero, so Bela drops out of the settlement entirely.
```

The standard greedy algorithm:

1. Compute each person's net balance.
2. Put creditors (positive) in a max-heap and debtors (negative) in a max-heap by amount owed.
3. Repeatedly take the largest creditor and largest debtor; the debtor pays the smaller of the two amounts; push back whoever still has a balance.

Each step settles at least one person fully, so with n people who have non-zero balances you get **at most n − 1 payments**, in O(n log n) time.

Be precise in the interview: greedy does not always find the *absolute minimum* number of payments. The true minimum depends on splitting people into as many groups as possible whose balances sum to zero, which is NP-hard in general. For typical group sizes the greedy result is what interview solutions use, and an exact search over subsets is possible for very small groups.

## Step 5: Key code

Split strategies, the ledger and the simplifier. Amounts are integer paise.

```python
import heapq
from collections import defaultdict

class EqualSplit:
    def shares(self, amount, users, _=None):
        base, extra = divmod(amount, len(users))      # spread leftover paise
        return {u: base + (1 if i < extra else 0) for i, u in enumerate(users)}

class ExactSplit:
    def shares(self, amount, users, values):
        if sum(values) != amount:
            raise ValueError("exact shares must add up to the total")
        return dict(zip(users, values))

class PercentSplit:
    def shares(self, amount, users, percents):
        if sum(percents) != 100:
            raise ValueError("percentages must add up to 100")
        result = {u: amount * p // 100 for u, p in zip(users, percents)}
        result[users[0]] += amount - sum(result.values())   # rounding leftover
        return result

class Ledger:
    def __init__(self): self.net = defaultdict(int)   # +: is owed, -: owes

    def add_expense(self, paid_by, amount, users, split, inputs=None):
        for user, share in split.shares(amount, users, inputs).items():
            self.net[user] -= share
        self.net[paid_by] += amount

    def settle(self, payer, payee, amount):
        self.net[payer] += amount
        self.net[payee] -= amount

    def simplify(self):
        creditors = [(-v, u) for u, v in self.net.items() if v > 0]   # max-heaps via negation
        debtors = [(v, u) for u, v in self.net.items() if v < 0]
        heapq.heapify(creditors); heapq.heapify(debtors)
        payments = []
        while creditors and debtors:
            c_neg, c = heapq.heappop(creditors)
            d_neg, d = heapq.heappop(debtors)
            pay = min(-c_neg, -d_neg)
            payments.append((d, c, pay))
            if -c_neg > pay: heapq.heappush(creditors, (c_neg + pay, c))
            if -d_neg > pay: heapq.heappush(debtors, (d_neg + pay, d))
        return payments

ledger = Ledger()
ledger.add_expense("Asha", 90000, ["Asha", "Ravi", "Meera"], EqualSplit())          # dinner
ledger.add_expense("Ravi", 60000, ["Asha", "Ravi", "Meera"], PercentSplit(), [50, 25, 25])  # cab
for debtor, creditor, paise in ledger.simplify():
    print(f"{debtor} pays {creditor} Rs {paise / 100:.2f}")   # Meera pays Asha Rs 300.00, Meera pays Ravi Rs 150.00
```

```cpp
#include <iostream>
#include <map>
#include <numeric>
#include <queue>
#include <stdexcept>
#include <string>
#include <tuple>
#include <vector>

using Shares = std::map<std::string, long long>;

struct SplitStrategy {
    virtual Shares shares(long long amount, const std::vector<std::string>& users,
                          const std::vector<long long>& inputs) = 0;
    virtual ~SplitStrategy() = default;
};

struct EqualSplit : SplitStrategy {
    Shares shares(long long amount, const std::vector<std::string>& users, const std::vector<long long>&) override {
        Shares s; long long n = users.size(), base = amount / n, extra = amount % n;
        for (long long i = 0; i < n; ++i) s[users[i]] = base + (i < extra ? 1 : 0);
        return s;
    }
};

struct PercentSplit : SplitStrategy {
    Shares shares(long long amount, const std::vector<std::string>& users, const std::vector<long long>& pct) override {
        if (std::accumulate(pct.begin(), pct.end(), 0LL) != 100) throw std::invalid_argument("must total 100");
        Shares s; long long given = 0;
        for (size_t i = 0; i < users.size(); ++i) { s[users[i]] = amount * pct[i] / 100; given += s[users[i]]; }
        s[users[0]] += amount - given;                 // rounding leftover
        return s;
    }
};

class Ledger {
    std::map<std::string, long long> net;              // +: is owed, -: owes
public:
    void addExpense(const std::string& paidBy, long long amount, const std::vector<std::string>& users,
                    SplitStrategy& split, const std::vector<long long>& inputs = {}) {
        for (auto& [u, share] : split.shares(amount, users, inputs)) net[u] -= share;
        net[paidBy] += amount;
    }

    std::vector<std::tuple<std::string, std::string, long long>> simplify() const {
        std::priority_queue<std::pair<long long, std::string>> cred, debt;   // max-heaps
        for (auto& [u, v] : net) { if (v > 0) cred.push({v, u}); else if (v < 0) debt.push({-v, u}); }
        std::vector<std::tuple<std::string, std::string, long long>> pays;
        while (!cred.empty() && !debt.empty()) {
            auto [c, cu] = cred.top(); cred.pop();
            auto [d, du] = debt.top(); debt.pop();
            long long p = std::min(c, d);
            pays.emplace_back(du, cu, p);
            if (c > p) cred.push({c - p, cu});
            if (d > p) debt.push({d - p, du});
        }
        return pays;
    }
};

int main() {
    Ledger l; EqualSplit eq; PercentSplit pc;
    std::vector<std::string> trip{"Asha", "Ravi", "Meera"};
    l.addExpense("Asha", 90000, trip, eq);
    l.addExpense("Ravi", 60000, trip, pc, {50, 25, 25});
    for (auto& [d, c, p] : l.simplify()) std::cout << d << " pays " << c << " " << p / 100.0 << "\n";
}
```

```java
import java.util.*;

interface SplitStrategy { Map<String, Long> shares(long amount, List<String> users, List<Long> inputs); }

class EqualSplit implements SplitStrategy {
    public Map<String, Long> shares(long amount, List<String> users, List<Long> inputs) {
        Map<String, Long> s = new LinkedHashMap<>();
        long base = amount / users.size(), extra = amount % users.size();
        for (int i = 0; i < users.size(); i++) s.put(users.get(i), base + (i < extra ? 1 : 0));
        return s;
    }
}

class PercentSplit implements SplitStrategy {
    public Map<String, Long> shares(long amount, List<String> users, List<Long> pct) {
        if (pct.stream().mapToLong(Long::longValue).sum() != 100) throw new IllegalArgumentException("must total 100");
        Map<String, Long> s = new LinkedHashMap<>(); long given = 0;
        for (int i = 0; i < users.size(); i++) { long v = amount * pct.get(i) / 100; s.put(users.get(i), v); given += v; }
        s.merge(users.get(0), amount - given, Long::sum);          // rounding leftover
        return s;
    }
}

class Ledger {
    private final Map<String, Long> net = new HashMap<>();         // +: is owed, -: owes

    synchronized void addExpense(String paidBy, long amount, List<String> users, SplitStrategy split, List<Long> inputs) {
        split.shares(amount, users, inputs).forEach((u, share) -> net.merge(u, -share, Long::sum));
        net.merge(paidBy, amount, Long::sum);
    }

    synchronized List<String> simplify() {
        Comparator<Map.Entry<String, Long>> byAmount = Map.Entry.comparingByValue(Comparator.reverseOrder());
        PriorityQueue<Map.Entry<String, Long>> cred = new PriorityQueue<>(byAmount), debt = new PriorityQueue<>(byAmount);
        net.forEach((u, v) -> {
            if (v > 0) cred.add(Map.entry(u, v)); else if (v < 0) debt.add(Map.entry(u, -v));
        });
        List<String> pays = new ArrayList<>();
        while (!cred.isEmpty() && !debt.isEmpty()) {
            var c = cred.poll(); var d = debt.poll();
            long p = Math.min(c.getValue(), d.getValue());
            pays.add(d.getKey() + " pays " + c.getKey() + " " + p);
            if (c.getValue() > p) cred.add(Map.entry(c.getKey(), c.getValue() - p));
            if (d.getValue() > p) debt.add(Map.entry(d.getKey(), d.getValue() - p));
        }
        return pays;
    }

    public static void main(String[] args) {
        Ledger l = new Ledger(); List<String> trip = List.of("Asha", "Ravi", "Meera");
        l.addExpense("Asha", 90000, trip, new EqualSplit(), List.of());
        l.addExpense("Ravi", 60000, trip, new PercentSplit(), List.of(50L, 25L, 25L));
        l.simplify().forEach(System.out::println);   // Meera pays Asha 30000, Meera pays Ravi 15000
    }
}
```

```javascript
const equalSplit = {
  shares(amount, users) {
    const base = Math.floor(amount / users.length), extra = amount % users.length;
    return new Map(users.map((u, i) => [u, base + (i < extra ? 1 : 0)]));
  },
};

const percentSplit = {
  shares(amount, users, pct) {
    if (pct.reduce((a, b) => a + b, 0) !== 100) throw new Error("percentages must add up to 100");
    const s = new Map(users.map((u, i) => [u, Math.floor((amount * pct[i]) / 100)]));
    const given = [...s.values()].reduce((a, b) => a + b, 0);
    s.set(users[0], s.get(users[0]) + amount - given); // rounding leftover
    return s;
  },
};

class Ledger {
  net = new Map(); // +: is owed, -: owes (integer paise)
  addExpense(paidBy, amount, users, split, inputs) {
    for (const [u, share] of split.shares(amount, users, inputs)) this.net.set(u, (this.net.get(u) ?? 0) - share);
    this.net.set(paidBy, (this.net.get(paidBy) ?? 0) + amount);
  }
  simplify() {
    // Sorting each round is O(n^2 log n); fine for groups, use a heap for large n.
    const cred = [...this.net].filter(([, v]) => v > 0);
    const debt = [...this.net].filter(([, v]) => v < 0).map(([u, v]) => [u, -v]);
    const pays = [];
    while (cred.length && debt.length) {
      cred.sort((a, b) => b[1] - a[1]); debt.sort((a, b) => b[1] - a[1]);
      const [cu, c] = cred[0], [du, d] = debt[0], p = Math.min(c, d);
      pays.push(`${du} pays ${cu} ${p}`);
      if (c > p) cred[0][1] -= p; else cred.shift();
      if (d > p) debt[0][1] -= p; else debt.shift();
    }
    return pays;
  }
}

const l = new Ledger(), trip = ["Asha", "Ravi", "Meera"];
l.addExpense("Asha", 90000, trip, equalSplit);
l.addExpense("Ravi", 60000, trip, percentSplit, [50, 25, 25]);
console.log(l.simplify()); // [ 'Meera pays Asha 30000', 'Meera pays Ravi 15000' ]
```

## Interview questions

These are the follow-ups and extensions interviewers usually ask after the core design.

**Q:** Why not store amounts as double?

Binary floating point can't represent most decimal fractions exactly, so sums drift (0.1 + 0.2 is 0.30000000000000004) and balances stop adding to zero. Store integer paise, or use `BigDecimal` in Java with an explicit rounding mode.

**Q:** How do you split ₹100 equally among three people?

Integer-divide to get 3333 paise each with 1 paisa left over, and give the leftover to one participant (or the first k participants when k paise remain), so shares total exactly 10000 paise. The rule must be deterministic so every device shows the same numbers.

**Q:** Does the greedy simplification always give the minimum number of payments?

No. It guarantees at most n − 1 payments for n people with non-zero balances, but the true minimum requires finding the largest number of disjoint subgroups whose balances sum to zero, which is NP-hard in general. Greedy is the accepted practical answer; exact search works only for small groups.

**Q:** How would you support an expense paid by two people?

Make `Expense` hold a list of payers with amounts (which must sum to the total), credit each payer's net balance by what they paid, and debit each participant's share as before. The ledger logic barely changes because it works on net amounts.

**Q:** How do you add a new split type such as shares (2:1:1)?

Write a `ShareSplit` implementing `SplitStrategy` that divides proportionally to weights and assigns leftover paise deterministically. No existing class changes.

**Q:** How would you handle editing or deleting an expense?

Treat it as reversing the old expense's effect on the ledger and applying the new one, inside one transaction. Keep the expense history (or an append-only log of ledger entries) so balances can be recomputed and audited.

**Q:** How do you keep balances correct when two people add expenses at the same time?

Apply each expense's ledger updates atomically: a lock per group in memory, or a database transaction that updates all affected balance rows together. An append-only table of ledger entries with balances computed from it also avoids lost updates.

## Further reading

- [Python docs: Floating-point arithmetic issues and limitations](https://docs.python.org/3/tutorial/floatingpoint.html)
- [Java docs: BigDecimal](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/math/BigDecimal.html)
- [Python docs: heapq](https://docs.python.org/3/library/heapq.html)
