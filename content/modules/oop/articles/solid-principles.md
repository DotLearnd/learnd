---
title: SOLID principles with bad and fixed code
summary: The five SOLID principles explained through code that breaks each one and a fixed version, so you can spot violations in an interview and explain the fix.
level: intermediate
minutes: 16
---
SOLID is five design principles collected by Robert C. Martin (the acronym was coined by Michael Feathers). Interviewers rarely want the definitions alone. They show you code, or ask you to design something, and watch whether you notice when a class is doing too much or a change forces edits in ten places. After this article you will recognise each violation from its symptoms and know the standard fix.

Each section below shows the broken version first, then the fix, in one tab group.

| Letter | Principle | One-line idea |
|---|---|---|
| S | Single Responsibility | A class should have one reason to change |
| O | Open/Closed | Add behaviour by adding code, not by editing working code |
| L | Liskov Substitution | A subclass must work wherever its parent is expected |
| I | Interface Segregation | Don't force classes to implement methods they don't use |
| D | Dependency Inversion | Depend on abstractions, not concrete classes |

## S: Single Responsibility Principle

**Symptom:** a class changes for unrelated reasons. The finance team changes tax rules, the ops team changes the database, the design team changes the PDF layout, and all three edit the same `Invoice` class. Their changes collide and each one risks breaking the others.

"One reason to change" means one *actor* or concern, not one method.

```python
# BAD: calculation, persistence and formatting in one class
class Invoice:
    def __init__(self, items): self.items = items
    def total(self): return sum(p * q for p, q in self.items) * 1.18
    def save(self, db): db.execute("INSERT ...", self.total())
    def to_pdf(self): return f"<pdf>Total {self.total()}</pdf>"

# FIXED: each class has one reason to change
class Invoice:
    def __init__(self, items): self.items = items
    def total(self): return sum(p * q for p, q in self.items) * 1.18

class InvoiceRepository:
    def __init__(self, db): self.db = db
    def save(self, inv): self.db.execute("INSERT ...", inv.total())

class InvoicePrinter:
    def to_pdf(self, inv): return f"<pdf>Total {inv.total()}</pdf>"
```

```cpp
// BAD: calculation, persistence and formatting in one class
class InvoiceBad {
public:
    double total();
    void save(Database& db);
    std::string toPdf();
};

// FIXED: each class has one reason to change
class Invoice {
    std::vector<std::pair<double, int>> items;
public:
    double total() const {
        double t = 0;
        for (auto& [price, qty] : items) t += price * qty;
        return t * 1.18;
    }
};
class InvoiceRepository {
    Database& db;
public:
    explicit InvoiceRepository(Database& d) : db(d) {}
    void save(const Invoice& inv) { db.execute("INSERT ...", inv.total()); }
};
class InvoicePrinter {
public:
    std::string toPdf(const Invoice& inv) { return "<pdf>Total " + std::to_string(inv.total()) + "</pdf>"; }
};
```

```java
// BAD: calculation, persistence and formatting in one class
class InvoiceBad {
    double total() { /* ... */ return 0; }
    void save(Database db) { /* SQL here */ }
    String toPdf() { /* layout here */ return ""; }
}

// FIXED: each class has one reason to change
class Invoice {
    private final List<double[]> items;          // {price, qty}
    Invoice(List<double[]> items) { this.items = items; }
    double total() {
        return items.stream().mapToDouble(i -> i[0] * i[1]).sum() * 1.18;
    }
}
class InvoiceRepository {
    private final Database db;
    InvoiceRepository(Database db) { this.db = db; }
    void save(Invoice inv) { db.execute("INSERT ...", inv.total()); }
}
class InvoicePrinter {
    String toPdf(Invoice inv) { return "<pdf>Total " + inv.total() + "</pdf>"; }
}
```

```javascript
// BAD: calculation, persistence and formatting in one class
class InvoiceBad {
  total() { /* ... */ }
  save(db) { /* SQL here */ }
  toPdf() { /* layout here */ }
}

// FIXED: each class has one reason to change
class Invoice {
  constructor(items) { this.items = items; } // [[price, qty], ...]
  total() { return this.items.reduce((s, [p, q]) => s + p * q, 0) * 1.18; }
}
class InvoiceRepository {
  constructor(db) { this.db = db; }
  save(inv) { this.db.execute("INSERT ...", inv.total()); }
}
class InvoicePrinter {
  toPdf(inv) { return `<pdf>Total ${inv.total()}</pdf>`; }
}
```

> **Common mistake:** Splitting every method into its own class. SRP is about cohesion: things that change together stay together. An `Invoice` with `total()`, `addItem()` and `applyCoupon()` is fine; they all change for business-rule reasons.

## O: Open/Closed Principle

**Symptom:** every new case means editing an `if/else` or `switch` in code that already works and is already tested. A new customer tier means touching `DiscountCalculator` again.

"Open for extension, closed for modification": you extend behaviour by adding a new class that plugs into an abstraction.

```python
# BAD: a new tier means editing this function
def discount(customer_type, amount):
    if customer_type == "regular": return 0
    elif customer_type == "gold": return amount * 0.10
    elif customer_type == "platinum": return amount * 0.20

# FIXED: add a new policy class; existing code is untouched
class DiscountPolicy:
    def discount(self, amount): return 0

class Gold(DiscountPolicy):
    def discount(self, amount): return amount * 0.10

class Platinum(DiscountPolicy):
    def discount(self, amount): return amount * 0.20

def final_price(policy: DiscountPolicy, amount):
    return amount - policy.discount(amount)
```

```cpp
// BAD: a new tier means editing this function
double discountBad(const std::string& type, double amount) {
    if (type == "gold") return amount * 0.10;
    if (type == "platinum") return amount * 0.20;
    return 0;
}

// FIXED: add a new policy class; existing code is untouched
struct DiscountPolicy {
    virtual double discount(double amount) const { return 0; }
    virtual ~DiscountPolicy() = default;
};
struct Gold : DiscountPolicy { double discount(double a) const override { return a * 0.10; } };
struct Platinum : DiscountPolicy { double discount(double a) const override { return a * 0.20; } };

double finalPrice(const DiscountPolicy& p, double amount) { return amount - p.discount(amount); }
```

```java
// BAD: a new tier means editing this method
double discountBad(String type, double amount) {
    switch (type) {
        case "gold": return amount * 0.10;
        case "platinum": return amount * 0.20;
        default: return 0;
    }
}

// FIXED: add a new policy class; existing code is untouched
interface DiscountPolicy { double discount(double amount); }
class Regular implements DiscountPolicy { public double discount(double a) { return 0; } }
class Gold implements DiscountPolicy { public double discount(double a) { return a * 0.10; } }
class Platinum implements DiscountPolicy { public double discount(double a) { return a * 0.20; } }

double finalPrice(DiscountPolicy p, double amount) { return amount - p.discount(amount); }
```

```javascript
// BAD: a new tier means editing this function
function discountBad(type, amount) {
  if (type === "gold") return amount * 0.1;
  if (type === "platinum") return amount * 0.2;
  return 0;
}

// FIXED: add a new policy class; existing code is untouched
class Regular { discount(a) { return 0; } }
class Gold { discount(a) { return a * 0.1; } }
class Platinum { discount(a) { return a * 0.2; } }

const finalPrice = (policy, amount) => amount - policy.discount(amount);
```

Somewhere a factory or a map still decides *which* policy to create from the string "gold", but that is one place, and the pricing logic itself never changes again. This is the Strategy pattern in action.

## L: Liskov Substitution Principle

**Symptom:** code that uses a parent type has to check `if (x instanceof Child)` because one child behaves differently, or a child throws "not supported" for a method the parent promised.

Barbara Liskov's rule: if `S` is a subtype of `T`, any code written against `T` must keep working when handed an `S`. A subclass may do *more*, but must not demand more (stronger preconditions) or promise less (weaker postconditions).

```python
# BAD: Penguin is a Bird, but breaks Bird's promise
class Bird:
    def fly(self): return "flying"

class Penguin(Bird):
    def fly(self): raise NotImplementedError("penguins can't fly")

def migrate(birds):
    return [b.fly() for b in birds]   # crashes on a Penguin

# FIXED: only birds that can fly promise fly()
class Bird:
    def eat(self): return "eating"

class FlyingBird(Bird):
    def fly(self): return "flying"

class Sparrow(FlyingBird): pass
class Penguin(Bird):
    def swim(self): return "swimming"

def migrate(birds: list[FlyingBird]):
    return [b.fly() for b in birds]
```

```cpp
// BAD: Penguin is a Bird, but breaks Bird's promise
struct BirdBad { virtual std::string fly() { return "flying"; } virtual ~BirdBad() = default; };
struct PenguinBad : BirdBad {
    std::string fly() override { throw std::logic_error("penguins can't fly"); }
};

// FIXED: only birds that can fly promise fly()
struct Bird { virtual std::string eat() { return "eating"; } virtual ~Bird() = default; };
struct FlyingBird : Bird { virtual std::string fly() { return "flying"; } };
struct Sparrow : FlyingBird {};
struct Penguin : Bird { std::string swim() { return "swimming"; } };

void migrate(std::vector<FlyingBird*>& birds) { for (auto* b : birds) b->fly(); }
```

```java
// BAD: Penguin is a Bird, but breaks Bird's promise
class BirdBad { String fly() { return "flying"; } }
class PenguinBad extends BirdBad {
    @Override String fly() { throw new UnsupportedOperationException("penguins can't fly"); }
}

// FIXED: only birds that can fly promise fly()
class Bird { String eat() { return "eating"; } }
class FlyingBird extends Bird { String fly() { return "flying"; } }
class Sparrow extends FlyingBird {}
class Penguin extends Bird { String swim() { return "swimming"; } }

void migrate(List<FlyingBird> birds) { birds.forEach(FlyingBird::fly); }
```

```javascript
// BAD: Penguin is a Bird, but breaks Bird's promise
class BirdBad { fly() { return "flying"; } }
class PenguinBad extends BirdBad { fly() { throw new Error("penguins can't fly"); } }

// FIXED: only birds that can fly promise fly()
class Bird { eat() { return "eating"; } }
class FlyingBird extends Bird { fly() { return "flying"; } }
class Sparrow extends FlyingBird {}
class Penguin extends Bird { swim() { return "swimming"; } }

const migrate = (flyingBirds) => flyingBirds.map((b) => b.fly());
```

The other classic is **Square extends Rectangle**. Mathematically a square is a rectangle, but if `Rectangle` lets you set width and height independently, code that does `r.setWidth(5); r.setHeight(4); assert r.area() == 20` fails for a `Square`, which keeps the sides equal. The lesson: is-a in the real world is not enough. The *behaviour* must be substitutable.

## I: Interface Segregation Principle

**Symptom:** a class implements an interface method only to throw "not supported" or leave it empty. Clients depend on methods they never call, so a change to `fax()` forces recompiling a basic printer.

Split fat interfaces into small, role-based ones.

```python
from abc import ABC, abstractmethod

# BAD: a basic printer is forced to "implement" scan and fax
class Machine(ABC):
    @abstractmethod
    def print_doc(self, doc): ...
    @abstractmethod
    def scan(self): ...
    @abstractmethod
    def fax(self, doc): ...

# FIXED: small interfaces; classes pick what they support
class Printer(ABC):
    @abstractmethod
    def print_doc(self, doc): ...

class Scanner(ABC):
    @abstractmethod
    def scan(self): ...

class BasicPrinter(Printer):
    def print_doc(self, doc): print("printing", doc)

class OfficeMachine(Printer, Scanner):
    def print_doc(self, doc): print("printing", doc)
    def scan(self): return "scanned page"
```

```cpp
// BAD: a basic printer is forced to "implement" scan and fax
struct Machine {
    virtual void print(const std::string& d) = 0;
    virtual std::string scan() = 0;
    virtual void fax(const std::string& d) = 0;
    virtual ~Machine() = default;
};

// FIXED: small interfaces; classes pick what they support
struct Printer { virtual void print(const std::string& d) = 0; virtual ~Printer() = default; };
struct Scanner { virtual std::string scan() = 0; virtual ~Scanner() = default; };

struct BasicPrinter : Printer {
    void print(const std::string& d) override { std::cout << "printing " << d << "\n"; }
};
struct OfficeMachine : Printer, Scanner {
    void print(const std::string& d) override { std::cout << "printing " << d << "\n"; }
    std::string scan() override { return "scanned page"; }
};
```

```java
// BAD: a basic printer is forced to "implement" scan and fax
interface Machine {
    void print(String doc);
    String scan();
    void fax(String doc);
}

// FIXED: small interfaces; classes pick what they support
interface Printer { void print(String doc); }
interface Scanner { String scan(); }

class BasicPrinter implements Printer {
    public void print(String doc) { System.out.println("printing " + doc); }
}
class OfficeMachine implements Printer, Scanner {
    public void print(String doc) { System.out.println("printing " + doc); }
    public String scan() { return "scanned page"; }
}
```

```javascript
// BAD (in spirit): one big "Machine" contract every device must fake
class BasicPrinterBad {
  print(doc) { console.log("printing", doc); }
  scan() { throw new Error("not supported"); }
  fax() { throw new Error("not supported"); }
}

// FIXED: depend on the smallest capability you need
class BasicPrinter { print(doc) { console.log("printing", doc); } }
class OfficeMachine {
  print(doc) { console.log("printing", doc); }
  scan() { return "scanned page"; }
}
const printAll = (printer, docs) => docs.forEach((d) => printer.print(d)); // needs only print()
```

ISP and LSP often appear together: forcing a class to fake a method (ISP violation) is usually how the "throws not supported" LSP violation starts.

## D: Dependency Inversion Principle

**Symptom:** a high-level class (business rules) creates a low-level class (database driver, SMS vendor) with `new` inside itself. You cannot unit-test it without a real database, and switching from MySQL to PostgreSQL means editing business logic.

DIP says: **high-level modules should not depend on low-level modules; both should depend on abstractions.** The business layer owns an interface (`OrderRepository`), and the database class implements it. The dependency arrow now points from the database code *towards* the business layer's abstraction: that is the "inversion".

```python
# BAD: OrderService is welded to MySQL
class MySqlDb:
    def insert(self, order): print("INSERT into MySQL", order)

class OrderServiceBad:
    def __init__(self):
        self.db = MySqlDb()            # created inside: can't swap or fake
    def place(self, order): self.db.insert(order)

# FIXED: depend on an abstraction, injected from outside
class OrderRepository:
    def save(self, order): raise NotImplementedError

class MySqlOrderRepository(OrderRepository):
    def save(self, order): print("INSERT into MySQL", order)

class InMemoryOrderRepository(OrderRepository):   # for tests
    def __init__(self): self.orders = []
    def save(self, order): self.orders.append(order)

class OrderService:
    def __init__(self, repo: OrderRepository):
        self.repo = repo                # dependency injection
    def place(self, order): self.repo.save(order)
```

```cpp
// BAD: OrderService is welded to MySQL
class MySqlDb { public: void insert(const std::string& o) { /* ... */ } };
class OrderServiceBad {
    MySqlDb db;                         // concrete member: can't swap or fake
public:
    void place(const std::string& o) { db.insert(o); }
};

// FIXED: depend on an abstraction, injected from outside
struct OrderRepository {
    virtual void save(const std::string& order) = 0;
    virtual ~OrderRepository() = default;
};
struct MySqlOrderRepository : OrderRepository {
    void save(const std::string& o) override { std::cout << "INSERT " << o << "\n"; }
};
class OrderService {
    OrderRepository& repo;
public:
    explicit OrderService(OrderRepository& r) : repo(r) {}   // injected
    void place(const std::string& o) { repo.save(o); }
};
```

```java
// BAD: OrderService is welded to MySQL
class OrderServiceBad {
    private final MySqlDb db = new MySqlDb();   // can't swap or fake
    void place(Order o) { db.insert(o); }
}

// FIXED: depend on an abstraction, injected from outside
interface OrderRepository { void save(Order o); }

class MySqlOrderRepository implements OrderRepository {
    public void save(Order o) { System.out.println("INSERT " + o); }
}

class OrderService {
    private final OrderRepository repo;
    OrderService(OrderRepository repo) { this.repo = repo; }  // constructor injection
    void place(Order o) { repo.save(o); }
}
```

```javascript
// BAD: OrderService is welded to MySQL
class OrderServiceBad {
  constructor() { this.db = new MySqlDb(); } // can't swap or fake
  place(order) { this.db.insert(order); }
}

// FIXED: depend on an abstraction, injected from outside
class MySqlOrderRepository { save(order) { console.log("INSERT", order); } }
class InMemoryOrderRepository {
  constructor() { this.orders = []; }
  save(order) { this.orders.push(order); }
}
class OrderService {
  constructor(repo) { this.repo = repo; } // any object with save()
  place(order) { this.repo.save(order); }
}
```

```flow
title: Dependency inversion: who depends on whom
OrderService -> OrderRepository: depends on the abstraction
MySqlOrderRepository -> OrderRepository: implements
InMemoryOrderRepository -> OrderRepository: implements (tests)
note: Business code never names MySQL. The concrete class is chosen at the edge of the app (main or a DI container like Spring).
```

**Dependency Inversion vs Dependency Injection:** DIP is the principle (depend on abstractions). Dependency injection is one technique to achieve it (pass the dependency in through the constructor, a setter or a framework such as Spring or Guice). Interviewers like this distinction.

## Interview questions

**Q:** What does "a class should have only one reason to change" mean in practice?

It means a class should serve one actor or concern. If tax rules, storage and report layout all live in one class, three different teams edit it for unrelated reasons and their changes can break each other. Split it so each concern changes in its own place.

**Q:** How does the Open/Closed principle relate to polymorphism?

You keep existing code closed by programming against an abstraction, and you extend it by adding a new implementation. Polymorphism is what lets the existing code call the new class without knowing about it. Strategy and Template Method are common ways to apply it.

**Q:** Why is Square extending Rectangle a Liskov violation?

Code written for Rectangle assumes width and height can be set independently, so setting width 5 and height 4 should give area 20. A Square keeps sides equal and breaks that expectation, so it cannot be substituted. Model them as separate shapes, or make them immutable.

**Q:** How do you detect an Interface Segregation violation?

Look for implementations that throw "not supported" or leave methods empty, and for clients that use only a small part of a large interface. Split the interface by role so each client depends only on what it calls.

**Q:** What is the difference between Dependency Inversion and Dependency Injection?

Dependency Inversion is the design rule that high-level and low-level code should both depend on abstractions. Dependency Injection is a technique for supplying those dependencies from outside, through constructors, setters or a container, which makes following the rule easy.

**Q:** Can following SOLID be overdone?

Yes. Creating an interface for every class or splitting classes into one-method fragments adds indirection without benefit. Apply the principles where change is likely or testing is painful, and keep simple code simple.

## Further reading

- [Wikipedia: SOLID](https://en.wikipedia.org/wiki/SOLID)
- [Wikipedia: Liskov substitution principle](https://en.wikipedia.org/wiki/Liskov_substitution_principle)
- [Wikipedia: Dependency inversion principle](https://en.wikipedia.org/wiki/Dependency_inversion_principle)
- [freeCodeCamp: SOLID principles for programming and software design](https://www.freecodecamp.org/news/solid-principles-for-programming-and-software-design/)
