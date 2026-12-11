---
title: Interfaces, abstract classes, and composition vs inheritance
summary: When to use an interface, when an abstract class, and why "favour composition over inheritance" is the advice senior engineers give, with the classic examples where inheritance goes wrong.
level: beginner
minutes: 13
---
Once you know the four pillars, interviewers move to judgement questions: "Interface or abstract class here?", "Why is composition preferred?", "Give an example where inheritance hurt you." This article gives you a clear rule for each and the examples to back it up, in all four languages.

## Interfaces: a contract with no implementation

Imagine a checkout service that must charge customers through UPI, cards or a wallet. The checkout code should not care which one. It needs only one promise: "you can charge an amount."

An **interface** is exactly that promise. It lists method signatures that any implementing class must provide. It says *what*, never *how*.

```python
from abc import ABC, abstractmethod

class PaymentMethod(ABC):           # Python's way to declare an interface
    @abstractmethod
    def pay(self, amount: int) -> bool: ...

class Upi(PaymentMethod):
    def __init__(self, vpa): self.vpa = vpa
    def pay(self, amount):
        print(f"UPI collect {amount} from {self.vpa}")
        return True

class Card(PaymentMethod):
    def __init__(self, last4): self.last4 = last4
    def pay(self, amount):
        print(f"Charging card ending {self.last4}: {amount}")
        return True

def checkout(method: PaymentMethod, amount: int):
    return method.pay(amount)       # works for any PaymentMethod

checkout(Upi("asha@okbank"), 499)
```

```cpp
#include <iostream>
#include <string>

struct PaymentMethod {                      // pure virtual = interface
    virtual bool pay(int amount) = 0;
    virtual ~PaymentMethod() = default;
};

struct Upi : PaymentMethod {
    std::string vpa;
    explicit Upi(std::string v) : vpa(std::move(v)) {}
    bool pay(int amount) override {
        std::cout << "UPI collect " << amount << " from " << vpa << "\n";
        return true;
    }
};

struct Card : PaymentMethod {
    std::string last4;
    explicit Card(std::string l) : last4(std::move(l)) {}
    bool pay(int amount) override {
        std::cout << "Charging card ending " << last4 << ": " << amount << "\n";
        return true;
    }
};

bool checkout(PaymentMethod& m, int amount) { return m.pay(amount); }

int main() {
    Upi u("asha@okbank");
    checkout(u, 499);
}
```

```java
interface PaymentMethod {
    boolean pay(int amount);
}

class Upi implements PaymentMethod {
    private final String vpa;
    Upi(String vpa) { this.vpa = vpa; }
    public boolean pay(int amount) {
        System.out.println("UPI collect " + amount + " from " + vpa);
        return true;
    }
}

class Card implements PaymentMethod {
    private final String last4;
    Card(String last4) { this.last4 = last4; }
    public boolean pay(int amount) {
        System.out.println("Charging card ending " + last4 + ": " + amount);
        return true;
    }
}

public class Checkout {
    static boolean checkout(PaymentMethod m, int amount) { return m.pay(amount); }
    public static void main(String[] args) {
        checkout(new Upi("asha@okbank"), 499);
    }
}
```

```javascript
// JavaScript has no interface keyword: any object with pay() will do (duck typing).
// TypeScript adds compile-time interfaces if you need them.
class Upi {
  constructor(vpa) { this.vpa = vpa; }
  pay(amount) { console.log(`UPI collect ${amount} from ${this.vpa}`); return true; }
}
class Card {
  constructor(last4) { this.last4 = last4; }
  pay(amount) { console.log(`Charging card ending ${this.last4}: ${amount}`); return true; }
}

function checkout(method, amount) { return method.pay(amount); }
checkout(new Upi("asha@okbank"), 499);
```

Adding `Wallet` tomorrow means writing one new class. `checkout` does not change. This is the main reason interfaces exist: **code depends on a contract, not on a concrete class**, so implementations can be swapped (including fakes in unit tests).

### Language notes

- **Java**: since Java 8 an interface can have `default` and `static` methods, and since Java 9 `private` helper methods. It still cannot hold instance state; any fields are implicitly `public static final` constants.
- **C++**: no `interface` keyword. A class with only pure virtual functions (`= 0`) plays the role.
- **Python**: `abc.ABC` with `@abstractmethod` stops you instantiating an incomplete class. `typing.Protocol` gives structural ("duck") typing that type checkers verify.
- **JavaScript**: duck typing at run time; TypeScript `interface` disappears after compilation.

## Abstract classes: a partial implementation

Now suppose every notification (SMS, email, push) must follow the same steps: validate the recipient, format the message, send it, and log the result. Only the "send" step differs. Writing the other three steps in every class would duplicate code.

An **abstract class** can hold **state and implemented methods** alongside **abstract methods** that children must fill in. It cannot be instantiated on its own.

```python
from abc import ABC, abstractmethod

class Notifier(ABC):
    def __init__(self):
        self.sent = 0                       # shared state

    def dispatch(self, to, text):             # shared, concrete logic
        if not to:
            raise ValueError("recipient required")
        self.send(to, text.strip())
        self.sent += 1

    @abstractmethod
    def send(self, to, text): ...           # each child decides

class SmsNotifier(Notifier):
    def send(self, to, text): print(f"SMS to {to}: {text}")

SmsNotifier().dispatch("+91-98xxxxxx01", " OTP is 4821 ")
```

```cpp
#include <iostream>
#include <stdexcept>
#include <string>

class Notifier {
protected:
    int sent = 0;                               // shared state
    virtual void send(const std::string& to, const std::string& text) = 0;
public:
    void dispatch(const std::string& to, const std::string& text) {
        if (to.empty()) throw std::invalid_argument("recipient required");
        send(to, text);
        ++sent;
    }
    virtual ~Notifier() = default;
};

class SmsNotifier : public Notifier {
protected:
    void send(const std::string& to, const std::string& text) override {
        std::cout << "SMS to " << to << ": " << text << "\n";
    }
};

int main() { SmsNotifier().dispatch("+91-98xxxxxx01", "OTP is 4821"); }
```

```java
abstract class Notifier {
    protected int sent = 0;                         // shared state

    public final void dispatch(String to, String text) { // shared logic
        if (to == null || to.isEmpty()) throw new IllegalArgumentException("recipient required");
        send(to, text.strip());
        sent++;
    }

    protected abstract void send(String to, String text);
}

class SmsNotifier extends Notifier {
    protected void send(String to, String text) {
        System.out.println("SMS to " + to + ": " + text);
    }
}

public class Main {
    public static void main(String[] args) {
        new SmsNotifier().dispatch("+91-98xxxxxx01", " OTP is 4821 ");
    }
}
```

```javascript
class Notifier {
  constructor() {
    if (new.target === Notifier) throw new Error("Notifier is abstract");
    this.sent = 0;
  }
  dispatch(to, text) {
    if (!to) throw new Error("recipient required");
    this.send(to, text.trim());
    this.sent++;
  }
  send(to, text) { throw new Error("send() must be implemented"); }
}

class SmsNotifier extends Notifier {
  send(to, text) { console.log(`SMS to ${to}: ${text}`); }
}

new SmsNotifier().dispatch("+91-98xxxxxx01", " OTP is 4821 ");
```

(Notice the shape: a fixed algorithm in the parent with one step left to children. That is the Template Method pattern, covered in the behavioural patterns article.)

## Interface or abstract class?

| | Interface | Abstract class |
|---|---|---|
| Purpose | A capability or contract ("can pay", "is comparable") | A common base with shared code ("is a notifier") |
| Instance state | No | Yes |
| Constructors | No | Yes |
| Implemented methods | Only `default`/`static` (Java 8+) | Any |
| How many per class (Java) | Many | One |
| Access modifiers on methods | Public (private helpers allowed in Java 9+) | Any |

A practical rule: **start with an interface**. Add an abstract class only when several implementations genuinely share state or a fixed algorithm. Many Java libraries offer both: `List` (interface) and `AbstractList` (skeleton implementation to extend).

## Composition vs inheritance

Inheritance models **is-a**: a `Car` is a `Vehicle`. Composition models **has-a**: a `Car` has an `Engine`, built by holding a reference to another object and delegating work to it.

The famous advice from the 1994 *Design Patterns* book is: **favour object composition over class inheritance**. Here is why.

### When inheritance hurts

**1. The fragile base class.** A child depends on how the parent is implemented, not just on what it promises. A classic Java example: you extend `HashSet` to count how many elements were ever added, overriding both `add` and `addAll` to increase a counter. Calling `addAll` on three items reports six, because `HashSet.addAll` internally calls `add` for each item and you counted twice. Your code broke because of a parent's private implementation detail.

**2. Class explosion.** Coffee with milk, with sugar, with milk and sugar, with caramel... If each combination is a subclass, the number of classes grows with every new option. With composition, a coffee simply holds a list of add-ons.

**3. Behaviour fixed at compile time.** A `Duck` subclass that can't fly is stuck with the parent's `fly()`. You cannot change a duck's flying behaviour at run time; with composition you swap the object that does the flying.

**4. Wrong is-a.** `Stack extends Vector` in early Java is a well-known mistake: a stack now exposes `insertElementAt`, letting callers break stack order. A stack *uses* a list; it is not one.

### The fix: hold a part and delegate

```python
class Engine:
    def start(self): return "engine started"

class ElectricMotor:
    def start(self): return "motor humming"

class Car:
    def __init__(self, power_source):        # has-a, chosen by the caller
        self.power = power_source
    def start(self):
        return f"Car: {self.power.start()}"   # delegate

print(Car(Engine()).start())
print(Car(ElectricMotor()).start())
```

```cpp
#include <iostream>
#include <memory>
#include <string>

struct PowerSource {
    virtual std::string start() = 0;
    virtual ~PowerSource() = default;
};
struct Engine : PowerSource { std::string start() override { return "engine started"; } };
struct ElectricMotor : PowerSource { std::string start() override { return "motor humming"; } };

class Car {
    std::unique_ptr<PowerSource> power;          // has-a
public:
    explicit Car(std::unique_ptr<PowerSource> p) : power(std::move(p)) {}
    std::string start() { return "Car: " + power->start(); }
};

int main() {
    Car petrol(std::make_unique<Engine>());
    Car ev(std::make_unique<ElectricMotor>());
    std::cout << petrol.start() << "\n" << ev.start() << "\n";
}
```

```java
interface PowerSource { String start(); }
class Engine implements PowerSource { public String start() { return "engine started"; } }
class ElectricMotor implements PowerSource { public String start() { return "motor humming"; } }

class Car {
    private final PowerSource power;            // has-a
    Car(PowerSource power) { this.power = power; }
    String start() { return "Car: " + power.start(); }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Car(new Engine()).start());
        System.out.println(new Car(new ElectricMotor()).start());
    }
}
```

```javascript
class Engine { start() { return "engine started"; } }
class ElectricMotor { start() { return "motor humming"; } }

class Car {
  constructor(powerSource) { this.power = powerSource; } // has-a
  start() { return `Car: ${this.power.start()}`; }
}

console.log(new Car(new Engine()).start());
console.log(new Car(new ElectricMotor()).start());
```

`Car` depends only on the `start()` contract. Supporting CNG means a new class, not a new branch of the hierarchy. In tests you pass a fake power source.

```flow
title: Composition: Car delegates to whatever it holds
Client -> Car: start()
Car -> PowerSource: start()
PowerSource -> Engine: petrol car
PowerSource -> ElectricMotor: EV
note: Car is written once; the part it holds decides the behaviour, and it can be swapped.
```

### So is inheritance bad?

No. Use it when all of these hold:

- The relationship is a true is-a that will stay true (a `SavingsAccount` really is an `Account` everywhere an `Account` is used: the Liskov rule in the SOLID article).
- The child wants **all** of the parent's public behaviour, not just some.
- The parent was designed to be extended (documented hooks, abstract methods), ideally an abstract class you control.

Otherwise, compose. Interfaces give you polymorphism without inheriting implementation, which is why "interface + composition" is the default in modern codebases.

> **Tip:** In an LLD interview, say the relationship out loud: "A ParkingLot *has* floors, a Floor *has* spots, a CompactSpot *is a* ParkingSpot." Interviewers listen for this.

## Interview questions

**Q:** What is the difference between an interface and an abstract class?

An interface is a pure contract: method signatures (plus, in Java 8+, default and static methods) with no instance state, and a class can implement many. An abstract class can have fields, constructors and concrete methods, and a class can extend only one in Java. Use an interface for a capability, an abstract class for shared code among closely related classes.

**Q:** Can an abstract class have a constructor if it cannot be instantiated?

Yes. The constructor runs when a concrete subclass is created (through `super(...)`), and it initialises the shared fields the abstract class owns.

**Q:** Why favour composition over inheritance?

Inheritance couples the child to the parent's implementation, fixes behaviour at compile time, and multiplies classes when features combine. Composition holds parts behind interfaces, so behaviour can be swapped at run time, tested with fakes, and changed without touching a hierarchy.

**Q:** Give an example where inheritance went wrong.

`java.util.Stack` extends `Vector`, so a stack exposes methods like `insertElementAt` that break last-in-first-out order. The relationship should have been composition: a stack that uses a list internally and exposes only push, pop and peek.

**Q:** What happens if two Java interfaces a class implements have the same default method?

Compilation fails until the class overrides the method. Inside the override it can call a specific one with `InterfaceName.super.method()`.

**Q:** How do you declare an interface in Python?

Subclass `abc.ABC` and mark methods with `@abstractmethod`; instantiating a subclass that hasn't implemented them raises `TypeError`. For structural typing checked by tools like mypy, use `typing.Protocol`.

## Further reading

- [Java tutorial: Interfaces](https://docs.oracle.com/javase/tutorial/java/IandI/createinterface.html)
- [Java tutorial: Abstract methods and classes](https://docs.oracle.com/javase/tutorial/java/IandI/abstract.html)
- [Python docs: abc module](https://docs.python.org/3/library/abc.html)
- [Wikipedia: Composition over inheritance](https://en.wikipedia.org/wiki/Composition_over_inheritance)
