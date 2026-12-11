---
title: Behavioural patterns: strategy, observer, command, state, template method, iterator, chain of responsibility
summary: Seven behavioural patterns that decide how objects share work and talk to each other, each with a compact example in four languages and the confusions interviewers probe (strategy vs state, observer vs pub-sub).
level: intermediate
minutes: 20
---
Behavioural patterns are about **who does what, and how objects communicate** without being welded together. They are the patterns you will actually reach for in LLD rounds: strategy for pricing rules, observer for notifications, state for a vending machine, chain of responsibility for approvals. After this article you can write all seven from memory and say which one a problem calls for.

| Pattern | Use it when... |
|---|---|
| Strategy | One task has several interchangeable algorithms |
| Observer | Many objects must react when one object changes |
| Command | You want to treat a request as an object: queue it, log it, undo it |
| State | An object's behaviour depends on which state it is in |
| Template method | An algorithm's steps are fixed but some steps vary |
| Iterator | You want to walk a collection without exposing its insides |
| Chain of responsibility | A request should pass along handlers until one deals with it |

## Strategy

A ride app prices trips normally, with surge, or with a pass discount. Putting all three in one `if/else` means editing tested code for every new rule. **Strategy** puts each algorithm in its own class behind one interface; the context holds one and can switch it at run time.

```python
class Normal:
    def fare(self, km): return 50 + 12 * km

class Surge:
    def __init__(self, x): self.x = x
    def fare(self, km): return (50 + 12 * km) * self.x

class Ride:
    def __init__(self, pricing): self.pricing = pricing   # strategy injected
    def quote(self, km): return self.pricing.fare(km)

print(Ride(Normal()).quote(10), Ride(Surge(1.5)).quote(10))  # 170 255.0
```

```cpp
#include <iostream>
#include <memory>

struct Pricing { virtual double fare(double km) const = 0; virtual ~Pricing() = default; };
struct Normal : Pricing { double fare(double km) const override { return 50 + 12 * km; } };
struct Surge : Pricing {
    double x; explicit Surge(double x) : x(x) {}
    double fare(double km) const override { return (50 + 12 * km) * x; }
};

class Ride {
    std::unique_ptr<Pricing> pricing;
public:
    explicit Ride(std::unique_ptr<Pricing> p) : pricing(std::move(p)) {}
    double quote(double km) const { return pricing->fare(km); }
};

int main() { std::cout << Ride(std::make_unique<Surge>(1.5)).quote(10) << "\n"; } // 255
```

```java
interface Pricing { double fare(double km); }
class Normal implements Pricing { public double fare(double km) { return 50 + 12 * km; } }
class Surge implements Pricing {
    private final double x; Surge(double x) { this.x = x; }
    public double fare(double km) { return (50 + 12 * km) * x; }
}

class Ride {
    private Pricing pricing;
    Ride(Pricing p) { pricing = p; }
    void setPricing(Pricing p) { pricing = p; }       // swap at run time
    double quote(double km) { return pricing.fare(km); }
}
// new Ride(new Surge(1.5)).quote(10) -> 255.0
// A lambda also works: new Ride(km -> 40 + 10 * km)
```

```javascript
const normal = { fare: (km) => 50 + 12 * km };
const surge = (x) => ({ fare: (km) => (50 + 12 * km) * x });

class Ride {
  constructor(pricing) { this.pricing = pricing; }
  quote(km) { return this.pricing.fare(km); }
}

console.log(new Ride(normal).quote(10), new Ride(surge(1.5)).quote(10)); // 170 255
```

Java's `Comparator` passed to `Collections.sort` is the textbook example: the sort is fixed, the comparison strategy is plugged in.

## Observer

An order's status changes. The customer app, an SMS sender and an analytics service all need to know. If `Order` calls each of them directly, it must change every time a new listener appears. **Observer** lets interested objects *subscribe* to a subject; when the subject changes it *notifies* every subscriber through a common interface, without knowing what they are.

```flow
title: Observer: one change, many reactions
Order -> Subject: status = SHIPPED
Subject -> Notify loop: notify(event)
Notify loop -> App push: update(event)
Notify loop -> SMS sender: update(event)
Notify loop -> Analytics: update(event)
note: The subject only knows the observer interface. Adding a new listener is one subscribe() call, with no change to Order.
```

```python
class OrderSubject:
    def __init__(self): self._observers = []
    def subscribe(self, obs): self._observers.append(obs)
    def unsubscribe(self, obs): self._observers.remove(obs)
    def set_status(self, status):
        self.status = status
        for obs in list(self._observers):    # copy: observers may unsubscribe
            obs.update(status)

class SmsSender:
    def update(self, status): print("SMS: order is", status)

class Analytics:
    def update(self, status): print("log event", status)

order = OrderSubject()
order.subscribe(SmsSender()); order.subscribe(Analytics())
order.set_status("SHIPPED")
```

```cpp
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

struct Observer { virtual void update(const std::string& s) = 0; virtual ~Observer() = default; };

class OrderSubject {
    std::vector<Observer*> observers;        // non-owning
public:
    void subscribe(Observer* o) { observers.push_back(o); }
    void unsubscribe(Observer* o) { observers.erase(std::remove(observers.begin(), observers.end(), o), observers.end()); }
    void setStatus(const std::string& s) { for (auto* o : observers) o->update(s); }
};

struct SmsSender : Observer { void update(const std::string& s) override { std::cout << "SMS: " << s << "\n"; } };
struct Analytics : Observer { void update(const std::string& s) override { std::cout << "log " << s << "\n"; } };

int main() {
    OrderSubject order; SmsSender sms; Analytics an;
    order.subscribe(&sms); order.subscribe(&an);
    order.setStatus("SHIPPED");
}
```

```java
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

interface Observer { void update(String status); }

class OrderSubject {
    private final List<Observer> observers = new CopyOnWriteArrayList<>(); // safe to modify while notifying
    void subscribe(Observer o) { observers.add(o); }
    void unsubscribe(Observer o) { observers.remove(o); }
    void setStatus(String s) { observers.forEach(o -> o.update(s)); }
}

public class Main {
    public static void main(String[] args) {
        OrderSubject order = new OrderSubject();
        order.subscribe(s -> System.out.println("SMS: order is " + s));
        order.subscribe(s -> System.out.println("log event " + s));
        order.setStatus("SHIPPED");
    }
}
```

```javascript
class OrderSubject {
  #observers = new Set();
  subscribe(fn) { this.#observers.add(fn); return () => this.#observers.delete(fn); } // returns unsubscribe
  setStatus(status) { for (const fn of [...this.#observers]) fn(status); }
}

const order = new OrderSubject();
const stop = order.subscribe((s) => console.log("SMS: order is", s));
order.subscribe((s) => console.log("log event", s));
order.setStatus("SHIPPED");
stop(); // SMS sender no longer notified
```

**Pitfalls to mention:** forgetting to unsubscribe keeps observers alive (a memory leak known as the lapsed listener problem); notifying synchronously means one slow observer delays the rest; and an observer that changes the subject during notification can cause loops.

**Observer vs publish-subscribe:** in observer, the subject holds direct references to observers and calls them, usually in the same process. In pub-sub, publishers and subscribers don't know each other; a broker or event bus (Kafka, Redis pub/sub, an in-app event bus) sits in between, often asynchronously.

## Command

A text editor needs undo. A job system needs to queue requests and retry them. Both are easier if each request is an **object** that knows how to `execute()` and, optionally, `undo()`. The invoker (a button, a queue, a history stack) stores commands without knowing what they do.

```python
class Editor:
    def __init__(self): self.text = ""

class AppendCommand:
    def __init__(self, editor, s): self.editor, self.s = editor, s
    def execute(self): self.editor.text += self.s
    def undo(self): self.editor.text = self.editor.text[: -len(self.s)]

history = []
ed = Editor()
for word in ["Hello", " world"]:
    cmd = AppendCommand(ed, word); cmd.execute(); history.append(cmd)
history.pop().undo()
print(ed.text)   # Hello
```

```cpp
#include <iostream>
#include <memory>
#include <stack>
#include <string>

struct Editor { std::string text; };
struct Command { virtual void execute() = 0; virtual void undo() = 0; virtual ~Command() = default; };

struct AppendCommand : Command {
    Editor& ed; std::string s;
    AppendCommand(Editor& e, std::string s) : ed(e), s(std::move(s)) {}
    void execute() override { ed.text += s; }
    void undo() override { ed.text.erase(ed.text.size() - s.size()); }
};

int main() {
    Editor ed; std::stack<std::unique_ptr<Command>> history;
    for (std::string w : {"Hello", " world"}) {
        auto c = std::make_unique<AppendCommand>(ed, w); c->execute(); history.push(std::move(c));
    }
    history.top()->undo(); history.pop();
    std::cout << ed.text << "\n"; // Hello
}
```

```java
import java.util.ArrayDeque;
import java.util.Deque;

class Editor { StringBuilder text = new StringBuilder(); }
interface Command { void execute(); void undo(); }

class AppendCommand implements Command {
    private final Editor ed; private final String s;
    AppendCommand(Editor ed, String s) { this.ed = ed; this.s = s; }
    public void execute() { ed.text.append(s); }
    public void undo() { ed.text.setLength(ed.text.length() - s.length()); }
}

public class Main {
    public static void main(String[] args) {
        Editor ed = new Editor(); Deque<Command> history = new ArrayDeque<>();
        for (String w : new String[]{"Hello", " world"}) {
            Command c = new AppendCommand(ed, w); c.execute(); history.push(c);
        }
        history.pop().undo();
        System.out.println(ed.text); // Hello
    }
}
```

```javascript
const editor = { text: "" };
const append = (ed, s) => ({
  execute: () => { ed.text += s; },
  undo: () => { ed.text = ed.text.slice(0, -s.length); },
});

const history = [];
for (const w of ["Hello", " world"]) { const c = append(editor, w); c.execute(); history.push(c); }
history.pop().undo();
console.log(editor.text); // Hello
```

## State

An order can be cancelled only while it is `PLACED`, shipped only when `PLACED`, and nothing changes after `DELIVERED`. Writing `if (state == PLACED) ... else if ...` inside every method spreads the rules everywhere. **State** moves each state's behaviour into its own class. The context delegates to its current state object, and states decide the next state.

```python
class Placed:
    def ship(self, o): o.state = Shipped(); return "shipped"
    def cancel(self, o): o.state = Cancelled(); return "cancelled"

class Shipped:
    def ship(self, o): return "already shipped"
    def cancel(self, o): return "too late to cancel"

class Cancelled:
    def ship(self, o): return "order was cancelled"
    def cancel(self, o): return "already cancelled"

class Order:
    def __init__(self): self.state = Placed()
    def ship(self): return self.state.ship(self)
    def cancel(self): return self.state.cancel(self)

o = Order(); print(o.ship(), "|", o.cancel())   # shipped | too late to cancel
```

```cpp
#include <iostream>
#include <memory>
#include <string>

struct Order;
struct State {
    virtual std::string ship(Order& o) = 0;
    virtual std::string cancel(Order& o) = 0;
    virtual ~State() = default;
};
struct Order {
    std::unique_ptr<State> state;
    Order();
    std::string ship() { return state->ship(*this); }
    std::string cancel() { return state->cancel(*this); }
};
struct Shipped : State {
    std::string ship(Order&) override { return "already shipped"; }
    std::string cancel(Order&) override { return "too late to cancel"; }
};
struct Cancelled : State {
    std::string ship(Order&) override { return "order was cancelled"; }
    std::string cancel(Order&) override { return "already cancelled"; }
};
struct Placed : State {
    // Return before touching members: assigning o.state destroys this object.
    std::string ship(Order& o) override { o.state = std::make_unique<Shipped>(); return "shipped"; }
    std::string cancel(Order& o) override { o.state = std::make_unique<Cancelled>(); return "cancelled"; }
};
Order::Order() : state(std::make_unique<Placed>()) {}

int main() { Order o; std::cout << o.ship() << " | " << o.cancel() << "\n"; }
```

```java
interface State { String ship(Order o); String cancel(Order o); }

class Placed implements State {
    public String ship(Order o) { o.state = new Shipped(); return "shipped"; }
    public String cancel(Order o) { o.state = new Cancelled(); return "cancelled"; }
}
class Shipped implements State {
    public String ship(Order o) { return "already shipped"; }
    public String cancel(Order o) { return "too late to cancel"; }
}
class Cancelled implements State {
    public String ship(Order o) { return "order was cancelled"; }
    public String cancel(Order o) { return "already cancelled"; }
}

class Order {
    State state = new Placed();
    String ship() { return state.ship(this); }
    String cancel() { return state.cancel(this); }
}
// new Order(): ship() -> "shipped", then cancel() -> "too late to cancel"
```

```javascript
const Placed = {
  ship: (o) => { o.state = Shipped; return "shipped"; },
  cancel: (o) => { o.state = Cancelled; return "cancelled"; },
};
const Shipped = { ship: () => "already shipped", cancel: () => "too late to cancel" };
const Cancelled = { ship: () => "order was cancelled", cancel: () => "already cancelled" };

class Order {
  state = Placed;
  ship() { return this.state.ship(this); }
  cancel() { return this.state.cancel(this); }
}

const o = new Order();
console.log(o.ship(), "|", o.cancel()); // shipped | too late to cancel
```

**Strategy vs state:** the class diagrams look the same. In strategy, the *client* picks the algorithm and the strategies don't know about each other. In state, the *states themselves* trigger transitions, and the object's behaviour changes as its internal state changes. The vending machine article in the LLD module uses this pattern in full.

## Template method

Importing data from CSV and from JSON follows the same steps: read, parse, validate, save. Only parsing differs. **Template method** puts the fixed sequence in a base-class method and leaves the varying steps abstract (or as overridable "hooks").

```python
from abc import ABC, abstractmethod

class Importer(ABC):
    def run(self, raw):                       # the template method
        rows = self.parse(raw)
        valid = [r for r in rows if r.get("id")]
        return f"saved {len(valid)} rows"
    @abstractmethod
    def parse(self, raw): ...

class CsvImporter(Importer):
    def parse(self, raw):
        return [{"id": line.split(",")[0]} for line in raw.splitlines()]

print(CsvImporter().run("1,Asha\n2,Ravi\n,Blank"))   # saved 2 rows
```

```cpp
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

class Importer {
public:
    std::string run(const std::string& raw) {          // template method (non-virtual)
        int valid = 0;
        for (auto& id : parse(raw)) if (!id.empty()) ++valid;
        return "saved " + std::to_string(valid) + " rows";
    }
    virtual ~Importer() = default;
protected:
    virtual std::vector<std::string> parse(const std::string& raw) = 0;
};

class CsvImporter : public Importer {
protected:
    std::vector<std::string> parse(const std::string& raw) override {
        std::vector<std::string> ids; std::istringstream in(raw); std::string line;
        while (std::getline(in, line)) ids.push_back(line.substr(0, line.find(',')));
        return ids;
    }
};

int main() { std::cout << CsvImporter().run("1,Asha\n2,Ravi\n,Blank") << "\n"; }
```

```java
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

abstract class Importer {
    public final String run(String raw) {                 // final: steps can't be reordered
        long valid = parse(raw).stream().filter(id -> !id.isEmpty()).count();
        return "saved " + valid + " rows";
    }
    protected abstract List<String> parse(String raw);
}

class CsvImporter extends Importer {
    protected List<String> parse(String raw) {
        return Arrays.stream(raw.split("\n")).map(l -> l.split(",", -1)[0]).collect(Collectors.toList());
    }
}
// new CsvImporter().run("1,Asha\n2,Ravi\n,Blank") -> "saved 2 rows"
```

```javascript
class Importer {
  run(raw) {                                   // the template method
    const valid = this.parse(raw).filter((id) => id !== "");
    return `saved ${valid.length} rows`;
  }
  parse() { throw new Error("subclass must implement parse"); }
}
class CsvImporter extends Importer {
  parse(raw) { return raw.split("\n").map((l) => l.split(",")[0]); }
}

console.log(new CsvImporter().run("1,Asha\n2,Ravi\n,Blank")); // saved 2 rows
```

Template method uses **inheritance** to vary a step; strategy uses **composition** to vary a whole algorithm. Mark the template method `final` in Java so subclasses can't break the sequence.

## Iterator

Callers should be able to loop over a playlist without knowing whether it is an array, a linked list or a tree. **Iterator** provides a standard way to get the next element and know when to stop. Every language builds this in, so in interviews show the language's own protocol.

```python
class Countdown:
    def __init__(self, start): self.start = start
    def __iter__(self):                 # returns a fresh iterator each time
        n = self.start
        while n > 0:
            yield n                     # a generator implements __next__ for you
            n -= 1

print(list(Countdown(3)))   # [3, 2, 1]
```

```cpp
#include <iostream>

class Countdown {
    int start;
public:
    explicit Countdown(int s) : start(s) {}
    struct It {
        int n;
        int operator*() const { return n; }
        It& operator++() { --n; return *this; }
        bool operator!=(const It& o) const { return n != o.n; }
    };
    It begin() const { return {start}; }
    It end() const { return {0}; }
};

int main() { for (int x : Countdown(3)) std::cout << x << " "; } // 3 2 1
```

```java
import java.util.Iterator;
import java.util.NoSuchElementException;

class Countdown implements Iterable<Integer> {
    private final int start;
    Countdown(int start) { this.start = start; }
    public Iterator<Integer> iterator() {
        return new Iterator<>() {
            int n = start;
            public boolean hasNext() { return n > 0; }
            public Integer next() {
                if (n <= 0) throw new NoSuchElementException();
                return n--;
            }
        };
    }
}
// for (int x : new Countdown(3)) prints 3 2 1
```

```javascript
class Countdown {
  constructor(start) { this.start = start; }
  *[Symbol.iterator]() {             // generator method makes the object iterable
    for (let n = this.start; n > 0; n--) yield n;
  }
}

console.log([...new Countdown(3)]); // [ 3, 2, 1 ]
```

> **Common mistake:** Modifying a Java `ArrayList` while looping over it with for-each throws `ConcurrentModificationException`. Use the iterator's own `remove()` or `removeIf`.

## Chain of responsibility

An expense claim needs approval: a manager approves up to ₹10,000, a director up to ₹1,00,000, the CFO anything above. Hard-coding that ladder in one method makes it rigid. **Chain of responsibility** links handlers; each either handles the request or passes it to the next. Web middleware (authentication, then rate limiting, then the route handler) and logging levels work the same way.

```python
class Approver:
    def __init__(self, name, limit, nxt=None):
        self.name, self.limit, self.nxt = name, limit, nxt
    def approve(self, amount):
        if amount <= self.limit:
            return f"{self.name} approved {amount}"
        if self.nxt:
            return self.nxt.approve(amount)
        return "rejected: no one can approve"

chain = Approver("Manager", 10_000, Approver("Director", 100_000, Approver("CFO", float("inf"))))
print(chain.approve(45_000))   # Director approved 45000
```

```cpp
#include <iostream>
#include <memory>
#include <string>

class Approver {
    std::string name; double limit; std::unique_ptr<Approver> next;
public:
    Approver(std::string n, double l, std::unique_ptr<Approver> nx = nullptr)
        : name(std::move(n)), limit(l), next(std::move(nx)) {}
    std::string approve(double amount) const {
        if (amount <= limit) return name + " approved";
        if (next) return next->approve(amount);
        return "rejected";
    }
};

int main() {
    Approver chain("Manager", 10000,
        std::make_unique<Approver>("Director", 100000,
            std::make_unique<Approver>("CFO", 1e18)));
    std::cout << chain.approve(45000) << "\n"; // Director approved
}
```

```java
class Approver {
    private final String name; private final double limit; private final Approver next;
    Approver(String name, double limit, Approver next) { this.name = name; this.limit = limit; this.next = next; }
    String approve(double amount) {
        if (amount <= limit) return name + " approved " + amount;
        return next != null ? next.approve(amount) : "rejected";
    }
}
// new Approver("Manager", 10_000, new Approver("Director", 100_000,
//     new Approver("CFO", Double.MAX_VALUE, null))).approve(45_000) -> "Director approved 45000.0"
```

```javascript
class Approver {
  constructor(name, limit, next = null) { Object.assign(this, { name, limit, next }); }
  approve(amount) {
    if (amount <= this.limit) return `${this.name} approved ${amount}`;
    return this.next ? this.next.approve(amount) : "rejected";
  }
}

const chain = new Approver("Manager", 10_000, new Approver("Director", 100_000, new Approver("CFO", Infinity)));
console.log(chain.approve(45_000)); // Director approved 45000
```

The sender knows only the first handler, and handlers can be reordered or added without touching the sender. The risk: a request can fall off the end unhandled, so always decide what the last link does.

## Interview questions

**Q:** What is the difference between strategy and state?

Both delegate to an object behind an interface. In strategy the client chooses the algorithm and strategies are independent. In state, the state objects themselves trigger transitions to other states, so the context's behaviour changes as its state changes.

**Q:** What is the difference between observer and publish-subscribe?

In observer the subject keeps a list of observers and calls them directly, usually synchronously and in-process. In pub-sub a broker sits between publishers and subscribers, who don't know each other, and delivery is often asynchronous and across services.

**Q:** How does the command pattern support undo?

Each command object stores what it needs to reverse itself and implements `undo()`. The invoker pushes executed commands onto a history stack; undo pops the last one and calls its `undo()`. A second stack gives redo.

**Q:** Template method or strategy: how do you choose?

Template method fixes the sequence in a base class and varies steps through inheritance, chosen at compile time. Strategy swaps an entire algorithm through composition, possibly at run time. Prefer strategy when variations should be swappable or combined; template method when the skeleton must be enforced.

**Q:** Where do you see chain of responsibility in real systems?

HTTP middleware and servlet filters, where each handler can process, modify or stop a request; logging frameworks passing messages up a logger hierarchy; and approval workflows with escalating limits.

**Q:** What problems can the observer pattern cause?

Memory leaks if observers never unsubscribe, slow notifications if one observer blocks, unpredictable order of notification, and cascades or loops if observers modify the subject while being notified.

## Further reading

- [Refactoring.Guru: Behavioral design patterns](https://refactoring.guru/design-patterns/behavioral-patterns)
- [Wikipedia: Observer pattern](https://en.wikipedia.org/wiki/Observer_pattern)
- [Wikipedia: State pattern](https://en.wikipedia.org/wiki/State_pattern)
- [MDN: Iteration protocols](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Iteration_protocols)
