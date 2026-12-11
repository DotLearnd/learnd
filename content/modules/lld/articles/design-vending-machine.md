---
title: Design a vending machine (state pattern)
summary: Design a vending machine whose behaviour changes with its state, using the State pattern for idle, collecting money and out-of-service modes, with change-making, refunds and the extension questions interviewers ask.
level: intermediate
minutes: 15
---
The vending machine is the classic question for the **State pattern**. The same button does different things depending on what the machine is doing: inserting a coin before choosing a product, while collecting money, and during maintenance all need different answers. If you write this with `if (state == ...)` checks in every method, the interviewer will ask you to add one more state and watch the conditionals multiply. After this article you can model the machine, implement it with the State pattern in four languages, and handle change-making and refunds correctly.

## Step 1: Clarify requirements

- *What does the user do?* Select a product by code (A1, B3), insert coins or notes, receive the product and change. They can cancel and get their money back before the product is dispensed.
- *Order of actions?* Select first, then pay. (Some machines take money first; the State pattern handles either. Say which you chose.)
- *Which money?* ₹1, 2, 5, 10 coins and ₹20, 50 notes. Others are rejected.
- *What if the machine can't make change?* Refund the inserted money and cancel the sale, rather than short-changing the customer.
- *Admin actions?* Restock products, collect cash, and put the machine in or out of service.
- *Out of scope:* card and UPI payments (an extension), the physical motor and sensors.

**Non-functional:** behaviour per state must be easy to change and extend; money must never be lost (every rupee inserted is either kept for a sale or returned).

## Step 2: Entities

| Entity | Responsibility |
|---|---|
| `Product` | Code, name, price |
| `Inventory` | Quantity per product code; restock and decrement |
| `CashBox` | Count of each accepted denomination; makes change |
| `State` | Interface: `select`, `insertMoney`, `cancel` (and admin actions) |
| `IdleState`, `CollectingMoneyState`, `OutOfServiceState` | Each state's behaviour and the transitions it triggers |
| `VendingMachine` | Context: holds current state, selected product, money inserted in this sale; delegates every action to the state |

Relationships: `VendingMachine` ◆— `Inventory`, `CashBox`; `VendingMachine` — `State` (current state, swapped on transitions).

## Step 3: States and transitions

| State | select(code) | insertMoney(x) | cancel() |
|---|---|---|---|
| Idle | If in stock: remember it, go to Collecting | "Select a product first" | Nothing to cancel |
| Collecting money | "Cancel first to change product" | Add to paid; if paid ≥ price, try to dispense | Refund inserted money, go to Idle |
| Dispensing | Ignored | Ignored (returned) | Not allowed |
| Out of service | "Out of service" | Returned | Nothing to cancel |

On a real machine, Dispensing is a genuine state: the motor runs and input is ignored until the product drops. In the code below it is a short step inside Collecting that ends in Idle.

```flow
title: Vending machine state transitions
Idle -> Collecting money: select product in stock
Collecting money -> Dispensing: paid enough and change available
Dispensing -> Idle: product and change released
Collecting money -> Idle: cancel, or change impossible: refund
Idle -> Out of service: admin starts maintenance
Out of service -> Idle: admin finishes restock
note: Each arrow is triggered inside a state class. The machine itself never checks which state it is in.
```

## Step 4: Change-making and refunds

Two money rules matter:

1. **Refund exactly what was inserted.** Keep the list of coins and notes inserted in the current sale. On cancel, return those, not "the same amount in other coins", which might not be available.
2. **Check change before dispensing.** If ₹13 is due and the cash box has no ₹1 or ₹2 coins left, the sale must not go ahead. Compute change first; only if it succeeds, decrement stock and release product and change.

Greedy change (largest denomination first) is correct for the Indian coin set when coins are unlimited, but with a **limited** number of each coin, greedy can fail when a solution exists (for example ₹6 due with one ₹5 and three ₹2 coins: greedy takes ₹5 and is stuck; 2+2+2 works). Mention this; a small dynamic-programming search over available counts fixes it. The code below uses greedy for brevity.

## Step 5: Key code

```python
from collections import Counter

ACCEPTED = (50, 20, 10, 5, 2, 1)

class State:
    def select(self, m, code): return "busy"
    def insert(self, m, amount): return f"returned Rs {amount}"
    def cancel(self, m): return "nothing to cancel"

class Idle(State):
    def select(self, m, code):
        if m.stock.get(code, 0) == 0:
            return f"{code} is sold out"
        m.selected, m.inserted = code, []
        m.state = COLLECTING
        return f"{code} selected, insert Rs {m.prices[code]}"
    def insert(self, m, amount): return f"select a product first, returned Rs {amount}"

class Collecting(State):
    def select(self, m, code): return "cancel first to change product"

    def insert(self, m, amount):
        if amount not in ACCEPTED:
            return f"Rs {amount} not accepted"
        m.inserted.append(amount); m.cash[amount] += 1
        paid, price = sum(m.inserted), m.prices[m.selected]
        if paid < price:
            return f"paid {paid}, insert {price - paid} more"
        change = m.make_change(paid - price)
        if change is None:
            return self.cancel(m) + " (cannot make change)"
        m.stock[m.selected] -= 1
        msg = f"dispensed {m.selected}, change {change}"
        m.selected, m.inserted, m.state = None, [], IDLE
        return msg

    def cancel(self, m):
        refund = m.inserted
        for coin in refund: m.cash[coin] -= 1
        m.selected, m.inserted, m.state = None, [], IDLE
        return f"refunded {refund}"

class OutOfService(State):
    def select(self, m, code): return "out of service"

IDLE, COLLECTING, OUT_OF_SERVICE = Idle(), Collecting(), OutOfService()   # states hold no data, so share them

class VendingMachine:
    def __init__(self, prices, stock, cash):
        self.prices, self.stock, self.cash = prices, stock, Counter(cash)
        self.state, self.selected, self.inserted = IDLE, None, []

    def select(self, code): return self.state.select(self, code)
    def insert(self, amount): return self.state.insert(self, amount)
    def cancel(self): return self.state.cancel(self)

    def make_change(self, due):                  # greedy; commits only on success
        give, left = [], due
        for d in ACCEPTED:
            n = min(left // d, self.cash[d])
            give += [d] * n; left -= d * n
        if left:
            return None
        for d in give: self.cash[d] -= 1
        return give

vm = VendingMachine({"A1": 35}, {"A1": 2}, {10: 5, 5: 5, 2: 5, 1: 5})
print(vm.insert(10))                 # select a product first, returned Rs 10
print(vm.select("A1"))               # A1 selected, insert Rs 35
print(vm.insert(20)); print(vm.insert(20))   # paid 20, insert 15 more / dispensed A1, change [5]
```

```cpp
#include <iostream>
#include <map>
#include <optional>
#include <string>
#include <vector>

const std::vector<int> ACCEPTED{50, 20, 10, 5, 2, 1};
struct VendingMachine;

struct State {
    virtual std::string select(VendingMachine&, const std::string&) { return "busy"; }
    virtual std::string insert(VendingMachine&, int amount) { return "returned Rs " + std::to_string(amount); }
    virtual std::string cancel(VendingMachine&) { return "nothing to cancel"; }
    virtual ~State() = default;
};

struct VendingMachine {
    std::map<std::string, int> prices, stock;
    std::map<int, int> cash;
    State* state;                                // points to a shared, stateless state object
    std::string selected;
    std::vector<int> inserted;

    std::string select(const std::string& c) { return state->select(*this, c); }
    std::string insert(int a) { return state->insert(*this, a); }
    std::string cancel() { return state->cancel(*this); }

    std::optional<std::vector<int>> makeChange(int due) {
        std::vector<int> give; int left = due;
        for (int d : ACCEPTED) { int n = std::min(left / d, cash[d]); give.insert(give.end(), n, d); left -= n * d; }
        if (left) return std::nullopt;
        for (int d : give) cash[d]--;
        return give;
    }
};

struct Idle : State {
    std::string select(VendingMachine& m, const std::string& code) override;
    std::string insert(VendingMachine&, int a) override { return "select a product first, returned Rs " + std::to_string(a); }
};
struct Collecting : State {
    std::string select(VendingMachine&, const std::string&) override { return "cancel first to change product"; }
    std::string insert(VendingMachine& m, int amount) override;
    std::string cancel(VendingMachine& m) override;
};

Idle IDLE; Collecting COLLECTING;

std::string Idle::select(VendingMachine& m, const std::string& code) {
    if (m.stock[code] == 0) return code + " is sold out";
    m.selected = code; m.inserted.clear(); m.state = &COLLECTING;
    return code + " selected, insert Rs " + std::to_string(m.prices[code]);
}

std::string Collecting::insert(VendingMachine& m, int amount) {
    bool ok = false; for (int d : ACCEPTED) ok |= (d == amount);
    if (!ok) return "not accepted";
    m.inserted.push_back(amount); m.cash[amount]++;
    int paid = 0; for (int x : m.inserted) paid += x;
    int price = m.prices[m.selected];
    if (paid < price) return "insert " + std::to_string(price - paid) + " more";
    auto change = m.makeChange(paid - price);
    if (!change) return cancel(m) + " (cannot make change)";
    m.stock[m.selected]--;
    std::string msg = "dispensed " + m.selected + ", change items " + std::to_string(change->size());
    m.selected.clear(); m.inserted.clear(); m.state = &IDLE;
    return msg;
}

std::string Collecting::cancel(VendingMachine& m) {
    int total = 0; for (int c : m.inserted) { m.cash[c]--; total += c; }
    m.selected.clear(); m.inserted.clear(); m.state = &IDLE;
    return "refunded Rs " + std::to_string(total);
}

int main() {
    VendingMachine vm{{{"A1", 35}}, {{"A1", 2}}, {{10, 5}, {5, 5}, {2, 5}, {1, 5}}, &IDLE, "", {}};
    std::cout << vm.select("A1") << "\n" << vm.insert(20) << "\n" << vm.insert(20) << "\n";
}
```

```java
import java.util.*;

interface State {
    default String select(VendingMachine m, String code) { return "busy"; }
    default String insert(VendingMachine m, int amount) { return "returned Rs " + amount; }
    default String cancel(VendingMachine m) { return "nothing to cancel"; }
}

class Idle implements State {
    public String select(VendingMachine m, String code) {
        if (m.stock.getOrDefault(code, 0) == 0) return code + " is sold out";
        m.selected = code; m.inserted.clear(); m.state = VendingMachine.COLLECTING;
        return code + " selected, insert Rs " + m.prices.get(code);
    }
    public String insert(VendingMachine m, int a) { return "select a product first, returned Rs " + a; }
}

class Collecting implements State {
    public String select(VendingMachine m, String code) { return "cancel first to change product"; }

    public String insert(VendingMachine m, int amount) {
        if (!VendingMachine.ACCEPTED.contains(amount)) return "Rs " + amount + " not accepted";
        m.inserted.add(amount); m.cash.merge(amount, 1, Integer::sum);
        int paid = m.inserted.stream().mapToInt(Integer::intValue).sum(), price = m.prices.get(m.selected);
        if (paid < price) return "paid " + paid + ", insert " + (price - paid) + " more";
        List<Integer> change = m.makeChange(paid - price);
        if (change == null) return cancel(m) + " (cannot make change)";
        m.stock.merge(m.selected, -1, Integer::sum);
        String msg = "dispensed " + m.selected + ", change " + change;
        m.selected = null; m.inserted.clear(); m.state = VendingMachine.IDLE;
        return msg;
    }

    public String cancel(VendingMachine m) {
        List<Integer> refund = new ArrayList<>(m.inserted);
        refund.forEach(c -> m.cash.merge(c, -1, Integer::sum));
        m.selected = null; m.inserted.clear(); m.state = VendingMachine.IDLE;
        return "refunded " + refund;
    }
}

class OutOfService implements State {
    public String select(VendingMachine m, String code) { return "out of service"; }
}

public class VendingMachine {
    static final List<Integer> ACCEPTED = List.of(50, 20, 10, 5, 2, 1);
    static final State IDLE = new Idle(), COLLECTING = new Collecting(), OUT_OF_SERVICE = new OutOfService();

    final Map<String, Integer> prices, stock;
    final Map<Integer, Integer> cash;
    State state = IDLE; String selected; final List<Integer> inserted = new ArrayList<>();

    VendingMachine(Map<String, Integer> prices, Map<String, Integer> stock, Map<Integer, Integer> cash) {
        this.prices = prices; this.stock = new HashMap<>(stock); this.cash = new HashMap<>(cash);
    }

    // synchronized: two button presses must not interleave on a shared machine object
    synchronized String select(String code) { return state.select(this, code); }
    synchronized String insert(int amount) { return state.insert(this, amount); }
    synchronized String cancel() { return state.cancel(this); }

    List<Integer> makeChange(int due) {                    // greedy; commits only on success
        List<Integer> give = new ArrayList<>(); int left = due;
        for (int d : ACCEPTED) {
            int n = Math.min(left / d, cash.getOrDefault(d, 0));
            for (int i = 0; i < n; i++) give.add(d);
            left -= n * d;
        }
        if (left != 0) return null;
        give.forEach(d -> cash.merge(d, -1, Integer::sum));
        return give;
    }

    public static void main(String[] args) {
        VendingMachine vm = new VendingMachine(Map.of("A1", 35), Map.of("A1", 2), Map.of(10, 5, 5, 5, 2, 5, 1, 5));
        System.out.println(vm.select("A1"));
        System.out.println(vm.insert(20));
        System.out.println(vm.insert(20));   // dispensed A1, change [5]
    }
}
```

```javascript
const ACCEPTED = [50, 20, 10, 5, 2, 1];

const base = {
  select: () => "busy",
  insert: (m, amount) => `returned Rs ${amount}`,
  cancel: () => "nothing to cancel",
};

const IDLE = {
  ...base,
  select(m, code) {
    if (!m.stock[code]) return `${code} is sold out`;
    Object.assign(m, { selected: code, inserted: [], state: COLLECTING });
    return `${code} selected, insert Rs ${m.prices[code]}`;
  },
  insert: (m, amount) => `select a product first, returned Rs ${amount}`,
};

const COLLECTING = {
  ...base,
  select: () => "cancel first to change product",
  insert(m, amount) {
    if (!ACCEPTED.includes(amount)) return `Rs ${amount} not accepted`;
    m.inserted.push(amount); m.cash[amount] = (m.cash[amount] ?? 0) + 1;
    const paid = m.inserted.reduce((a, b) => a + b, 0), price = m.prices[m.selected];
    if (paid < price) return `paid ${paid}, insert ${price - paid} more`;
    const change = m.makeChange(paid - price);
    if (!change) return `${this.cancel(m)} (cannot make change)`;
    m.stock[m.selected]--;
    const msg = `dispensed ${m.selected}, change [${change}]`;
    Object.assign(m, { selected: null, inserted: [], state: IDLE });
    return msg;
  },
  cancel(m) {
    const refund = m.inserted;
    refund.forEach((c) => m.cash[c]--);
    Object.assign(m, { selected: null, inserted: [], state: IDLE });
    return `refunded [${refund}]`;
  },
};

const OUT_OF_SERVICE = { ...base, select: () => "out of service" };

class VendingMachine {
  constructor(prices, stock, cash) {
    Object.assign(this, { prices, stock: { ...stock }, cash: { ...cash }, state: IDLE, selected: null, inserted: [] });
  }
  select(code) { return this.state.select(this, code); }
  insert(amount) { return this.state.insert(this, amount); }
  cancel() { return this.state.cancel(this); }
  makeChange(due) {                     // greedy; commits only on success
    const give = []; let left = due;
    for (const d of ACCEPTED) {
      const n = Math.min(Math.floor(left / d), this.cash[d] ?? 0);
      for (let i = 0; i < n; i++) give.push(d);
      left -= n * d;
    }
    if (left) return null;
    give.forEach((d) => this.cash[d]--);
    return give;
  }
}

const vm = new VendingMachine({ A1: 35 }, { A1: 2 }, { 10: 5, 5: 5, 2: 5, 1: 5 });
console.log(vm.select("A1"), "|", vm.insert(20), "|", vm.insert(20)); // ... | dispensed A1, change [5]
```

Notice what the `VendingMachine` class does **not** contain: no `if (state == ...)`. Adding a "Dispensing" state with a motor timer, or a "Card payment pending" state, means writing one new state class and changing the transitions that lead to it. The states hold no data of their own, so one shared instance of each is enough; all sale data lives on the machine.

## Interview questions

These are the follow-ups and extensions interviewers usually ask after the core design.

**Q:** Why use the State pattern instead of an enum and switch statements?

With an enum, every action method contains a switch over every state, so adding a state means editing every method and the rules for one state are scattered. With the State pattern, each state's behaviour sits in one class, transitions are explicit, and adding a state is mostly a new class.

**Q:** What is the difference between State and Strategy here?

Both delegate to an object behind an interface. A strategy is chosen by the client and stays until the client changes it; states replace each other as a result of the actions themselves (selecting a product moves Idle to Collecting). The machine's behaviour changes because its state changed, not because a caller configured it.

**Q:** What if the machine cannot make change?

Compute change before dispensing. If no combination of the coins in the cash box can make the amount due, cancel the sale and return exactly the money inserted. Greedy can fail with limited coin counts, so a production machine should use a small dynamic-programming check over the available counts.

**Q:** How would you add UPI or card payment?

Introduce a `PaymentMethod` interface with cash and digital implementations, and a "Payment pending" state that waits for the gateway's callback, with a timeout that returns to Idle. Selecting a product and dispensing stay the same.

**Q:** How do you handle a product that gets stuck?

A drop sensor confirms dispensing. If it doesn't trigger within a timeout, the Dispensing state retries once and otherwise refunds the customer and marks the slot faulty, moving the product's stock to zero until an admin fixes it.

**Q:** How would admins restock and collect cash safely?

Admin actions require authentication and are only allowed in the Out-of-service state, so no sale can be in progress. Leaving maintenance returns to Idle, and every stock and cash change is logged for auditing.

## Further reading

- [Refactoring.Guru: State pattern](https://refactoring.guru/design-patterns/state)
- [Wikipedia: State pattern](https://en.wikipedia.org/wiki/State_pattern)
- [Wikipedia: Change-making problem](https://en.wikipedia.org/wiki/Change-making_problem)
