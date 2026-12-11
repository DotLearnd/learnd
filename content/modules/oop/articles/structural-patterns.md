---
title: Structural patterns: adapter, decorator, facade, proxy, composite
summary: How to fit classes together with the five structural patterns interviewers ask about most, with a runnable example of each and the differences people mix up (decorator vs proxy, adapter vs facade).
level: intermediate
minutes: 15
---
Structural patterns are about **how classes and objects are assembled into bigger structures** without tangling them together. Almost all of them use the same trick: one object holds another and forwards calls to it, adding or changing something on the way. What differs is *why*. After this article you can write each pattern, name it when you see it in real libraries, and answer "what is the difference between decorator and proxy?" without hesitating.

| Pattern | Intent in one line |
|---|---|
| Adapter | Make an existing class fit the interface your code expects |
| Decorator | Add behaviour to an object by wrapping it, stackable at run time |
| Facade | Give one simple entry point to a complicated subsystem |
| Proxy | Stand in for an object to control access to it |
| Composite | Treat a single item and a group of items the same way |

## Adapter

Your checkout code calls `gateway.pay(amount_in_rupees)`. The company signs up with a new payment provider whose SDK exposes `make_payment(paise, currency)`. You can't change the SDK, and you don't want to change every caller.

An **adapter** implements the interface your code expects and translates each call into the form the other class understands. It is the travel plug adapter of code.

```python
class PaymentGateway:                      # what our code expects
    def pay(self, rupees: float) -> bool: ...

class NewProviderSdk:                      # third-party, can't change
    def make_payment(self, paise: int, currency: str) -> dict:
        return {"status": "OK", "paise": paise, "currency": currency}

class NewProviderAdapter(PaymentGateway):
    def __init__(self, sdk: NewProviderSdk):
        self.sdk = sdk
    def pay(self, rupees):
        result = self.sdk.make_payment(round(rupees * 100), "INR")
        return result["status"] == "OK"

gateway: PaymentGateway = NewProviderAdapter(NewProviderSdk())
print(gateway.pay(499.50))   # True
```

```cpp
#include <cmath>
#include <iostream>
#include <string>

struct PaymentGateway {                                 // what our code expects
    virtual bool pay(double rupees) = 0;
    virtual ~PaymentGateway() = default;
};

struct NewProviderSdk {                                 // third-party, can't change
    std::string makePayment(long paise, const std::string& currency) { return "OK"; }
};

class NewProviderAdapter : public PaymentGateway {
    NewProviderSdk& sdk;
public:
    explicit NewProviderAdapter(NewProviderSdk& s) : sdk(s) {}
    bool pay(double rupees) override {
        return sdk.makePayment(std::lround(rupees * 100), "INR") == "OK";
    }
};

int main() {
    NewProviderSdk sdk;
    NewProviderAdapter gateway(sdk);
    std::cout << gateway.pay(499.50) << "\n";  // 1
}
```

```java
interface PaymentGateway { boolean pay(double rupees); }   // what our code expects

class NewProviderSdk {                                     // third-party, can't change
    String makePayment(long paise, String currency) { return "OK"; }
}

class NewProviderAdapter implements PaymentGateway {
    private final NewProviderSdk sdk;
    NewProviderAdapter(NewProviderSdk sdk) { this.sdk = sdk; }
    public boolean pay(double rupees) {
        return sdk.makePayment(Math.round(rupees * 100), "INR").equals("OK");
    }
}

public class Main {
    public static void main(String[] args) {
        PaymentGateway gateway = new NewProviderAdapter(new NewProviderSdk());
        System.out.println(gateway.pay(499.50)); // true
    }
}
```

```javascript
class NewProviderSdk {                 // third-party, can't change
  makePayment(paise, currency) { return { status: "OK", paise, currency }; }
}

class NewProviderAdapter {             // exposes the pay(rupees) our code expects
  constructor(sdk) { this.sdk = sdk; }
  pay(rupees) {
    return this.sdk.makePayment(Math.round(rupees * 100), "INR").status === "OK";
  }
}

const gateway = new NewProviderAdapter(new NewProviderSdk());
console.log(gateway.pay(499.5)); // true
```

Real examples: Java's `Arrays.asList` (array to `List`), `InputStreamReader` (byte stream to character reader).

## Decorator

A coffee shop prices a coffee, then milk, then extra shot, then caramel, in any combination. One subclass per combination explodes. A **decorator** wraps an object that has the same interface, does its own bit, and forwards to the wrapped object. Because the wrapper *is also* a beverage, wrappers can be stacked in any order at run time.

```python
class Beverage:
    def cost(self): ...
    def describe(self): ...

class Coffee(Beverage):
    def cost(self): return 100
    def describe(self): return "Coffee"

class AddOn(Beverage):                 # base decorator: wraps a Beverage
    def __init__(self, inner: Beverage): self.inner = inner

class Milk(AddOn):
    def cost(self): return self.inner.cost() + 20
    def describe(self): return self.inner.describe() + " + milk"

class Caramel(AddOn):
    def cost(self): return self.inner.cost() + 35
    def describe(self): return self.inner.describe() + " + caramel"

order = Caramel(Milk(Coffee()))
print(order.describe(), order.cost())   # Coffee + milk + caramel 155
```

```cpp
#include <iostream>
#include <memory>
#include <string>

struct Beverage {
    virtual int cost() const = 0;
    virtual std::string describe() const = 0;
    virtual ~Beverage() = default;
};
struct Coffee : Beverage {
    int cost() const override { return 100; }
    std::string describe() const override { return "Coffee"; }
};
struct AddOn : Beverage {                          // base decorator
    std::unique_ptr<Beverage> inner;
    explicit AddOn(std::unique_ptr<Beverage> b) : inner(std::move(b)) {}
};
struct Milk : AddOn {
    using AddOn::AddOn;
    int cost() const override { return inner->cost() + 20; }
    std::string describe() const override { return inner->describe() + " + milk"; }
};
struct Caramel : AddOn {
    using AddOn::AddOn;
    int cost() const override { return inner->cost() + 35; }
    std::string describe() const override { return inner->describe() + " + caramel"; }
};

int main() {
    auto order = std::make_unique<Caramel>(std::make_unique<Milk>(std::make_unique<Coffee>()));
    std::cout << order->describe() << " " << order->cost() << "\n"; // 155
}
```

```java
interface Beverage { int cost(); String describe(); }

class Coffee implements Beverage {
    public int cost() { return 100; }
    public String describe() { return "Coffee"; }
}

abstract class AddOn implements Beverage {          // base decorator
    protected final Beverage inner;
    AddOn(Beverage inner) { this.inner = inner; }
}
class Milk extends AddOn {
    Milk(Beverage b) { super(b); }
    public int cost() { return inner.cost() + 20; }
    public String describe() { return inner.describe() + " + milk"; }
}
class Caramel extends AddOn {
    Caramel(Beverage b) { super(b); }
    public int cost() { return inner.cost() + 35; }
    public String describe() { return inner.describe() + " + caramel"; }
}

public class Main {
    public static void main(String[] args) {
        Beverage order = new Caramel(new Milk(new Coffee()));
        System.out.println(order.describe() + " " + order.cost()); // 155
    }
}
```

```javascript
class Coffee {
  cost() { return 100; }
  describe() { return "Coffee"; }
}
class Milk {
  constructor(inner) { this.inner = inner; }
  cost() { return this.inner.cost() + 20; }
  describe() { return this.inner.describe() + " + milk"; }
}
class Caramel {
  constructor(inner) { this.inner = inner; }
  cost() { return this.inner.cost() + 35; }
  describe() { return this.inner.describe() + " + caramel"; }
}

const order = new Caramel(new Milk(new Coffee()));
console.log(order.describe(), order.cost()); // Coffee + milk + caramel 155
```

```flow
title: A call travels through stacked decorators
Client -> Caramel: cost()
Caramel -> Milk: inner.cost()
Milk -> Coffee: inner.cost()
Coffee -> Milk: 100
Milk -> Caramel: 100 + 20
Caramel -> Client: 120 + 35 = 155
note: Each wrapper adds its part on the way back. Reordering or removing wrappers needs no new classes.
```

Real examples: Java I/O (`new BufferedReader(new InputStreamReader(new FileInputStream(f)))`) and HTTP middleware that wraps a handler with logging, auth and compression. Python's `@decorator` syntax is related in spirit (it wraps a function), but it is a language feature, not the object pattern.

## Facade

Placing an order touches inventory, payments, shipping and notifications, each with its own API and call order. Every client (web, mobile, admin tool) repeating that choreography is fragile. A **facade** is one class with a small, task-focused method (`place_order`) that calls the subsystems in the right order. The subsystems still exist for anyone who needs fine control.

```python
class Inventory:
    def reserve(self, sku): print("reserved", sku); return True
class Payments:
    def charge(self, user, amount): print("charged", user, amount); return "txn-91"
class Shipping:
    def schedule(self, sku, user): print("shipping", sku, "to", user)

class OrderFacade:
    def __init__(self):
        self.inv, self.pay, self.ship = Inventory(), Payments(), Shipping()
    def place_order(self, user, sku, amount):
        if not self.inv.reserve(sku):
            return None
        txn = self.pay.charge(user, amount)
        self.ship.schedule(sku, user)
        return txn

OrderFacade().place_order("asha", "BOOK-42", 399)
```

```cpp
#include <iostream>
#include <string>

struct Inventory { bool reserve(const std::string& sku) { std::cout << "reserved " << sku << "\n"; return true; } };
struct Payments { std::string charge(const std::string& u, int amt) { std::cout << "charged " << amt << "\n"; return "txn-91"; } };
struct Shipping { void schedule(const std::string& sku, const std::string& u) { std::cout << "shipping " << sku << "\n"; } };

class OrderFacade {
    Inventory inv; Payments pay; Shipping ship;
public:
    std::string placeOrder(const std::string& user, const std::string& sku, int amount) {
        if (!inv.reserve(sku)) return "";
        std::string txn = pay.charge(user, amount);
        ship.schedule(sku, user);
        return txn;
    }
};

int main() { OrderFacade().placeOrder("asha", "BOOK-42", 399); }
```

```java
class Inventory { boolean reserve(String sku) { System.out.println("reserved " + sku); return true; } }
class Payments { String charge(String user, int amt) { System.out.println("charged " + amt); return "txn-91"; } }
class Shipping { void schedule(String sku, String user) { System.out.println("shipping " + sku); } }

class OrderFacade {
    private final Inventory inv = new Inventory();
    private final Payments pay = new Payments();
    private final Shipping ship = new Shipping();

    String placeOrder(String user, String sku, int amount) {
        if (!inv.reserve(sku)) return null;
        String txn = pay.charge(user, amount);
        ship.schedule(sku, user);
        return txn;
    }
}

public class Main {
    public static void main(String[] args) { new OrderFacade().placeOrder("asha", "BOOK-42", 399); }
}
```

```javascript
const inventory = { reserve: (sku) => (console.log("reserved", sku), true) };
const payments = { charge: (user, amt) => (console.log("charged", amt), "txn-91") };
const shipping = { schedule: (sku, user) => console.log("shipping", sku, "to", user) };

class OrderFacade {
  placeOrder(user, sku, amount) {
    if (!inventory.reserve(sku)) return null;
    const txn = payments.charge(user, amount);
    shipping.schedule(sku, user);
    return txn;
  }
}

new OrderFacade().placeOrder("asha", "BOOK-42", 399);
```

**Adapter vs facade:** an adapter makes *one* existing interface match *another specific* interface. A facade *invents a simpler* interface over *many* classes. An adapter is about compatibility; a facade is about convenience.

## Proxy

A product page shows 50 high-resolution images, but the user may only scroll to five. Loading all 50 at startup wastes time and memory. A **proxy** has the same interface as the real object and sits in front of it, deciding *when* and *whether* the real object is used.

Common kinds: **virtual proxy** (lazy creation, as here), **protection proxy** (checks permissions), **caching proxy** (remembers results), **remote proxy** (hides a network call, such as a gRPC stub).

```python
class Image:
    def display(self): ...

class RealImage(Image):
    def __init__(self, path):
        self.path = path
        print("loading", path)          # expensive
    def display(self): print("showing", self.path)

class ImageProxy(Image):
    def __init__(self, path):
        self.path, self._real = path, None
    def display(self):
        if self._real is None:          # create only on first use
            self._real = RealImage(self.path)
        self._real.display()

gallery = [ImageProxy(f"img{i}.jpg") for i in range(50)]  # nothing loaded yet
gallery[3].display()                                       # loads one image
```

```cpp
#include <iostream>
#include <memory>
#include <string>

struct Image { virtual void display() = 0; virtual ~Image() = default; };

struct RealImage : Image {
    std::string path;
    explicit RealImage(std::string p) : path(std::move(p)) { std::cout << "loading " << path << "\n"; }
    void display() override { std::cout << "showing " << path << "\n"; }
};

class ImageProxy : public Image {
    std::string path;
    std::unique_ptr<RealImage> real;
public:
    explicit ImageProxy(std::string p) : path(std::move(p)) {}
    void display() override {
        if (!real) real = std::make_unique<RealImage>(path);   // lazy
        real->display();
    }
};

int main() {
    ImageProxy img("img3.jpg");   // nothing loaded yet
    img.display();                // loads, then shows
    img.display();                // shows only
}
```

```java
interface Image { void display(); }

class RealImage implements Image {
    private final String path;
    RealImage(String path) { this.path = path; System.out.println("loading " + path); }
    public void display() { System.out.println("showing " + path); }
}

class ImageProxy implements Image {
    private final String path;
    private RealImage real;
    ImageProxy(String path) { this.path = path; }
    public void display() {
        if (real == null) real = new RealImage(path);          // lazy
        real.display();
    }
}

public class Main {
    public static void main(String[] args) {
        Image img = new ImageProxy("img3.jpg");
        img.display();
        img.display();
    }
}
```

```javascript
class RealImage {
  constructor(path) { this.path = path; console.log("loading", path); }
  display() { console.log("showing", this.path); }
}
class ImageProxy {
  constructor(path) { this.path = path; this.real = null; }
  display() {
    this.real ??= new RealImage(this.path); // lazy
    this.real.display();
  }
}

const img = new ImageProxy("img3.jpg");
img.display();
img.display();
// JavaScript also has a built-in Proxy object for intercepting property access.
```

**Decorator vs proxy:** the code shapes are nearly identical. The intent differs. A decorator *adds behaviour* and is usually stacked by the client, who knows it is wrapping something. A proxy *controls access* to the real object, usually creates or manages it itself, and the client typically doesn't know a proxy is there.

## Composite

A file system has files and folders; folders contain files *and other folders*. To compute the size of a folder you shouldn't need to write `if isinstance(x, File) ... else ...` everywhere. **Composite** gives the leaf (file) and the container (folder) one common interface. A folder's `size()` simply sums its children's `size()`, whatever they are.

```python
class Node:
    def size(self): ...

class File(Node):
    def __init__(self, name, kb): self.name, self.kb = name, kb
    def size(self): return self.kb

class Folder(Node):
    def __init__(self, name): self.name, self.children = name, []
    def add(self, node): self.children.append(node); return self
    def size(self): return sum(c.size() for c in self.children)

root = Folder("root").add(File("a.txt", 4)).add(
    Folder("photos").add(File("1.jpg", 900)).add(File("2.jpg", 700)))
print(root.size())   # 1604
```

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <vector>

struct Node { virtual long size() const = 0; virtual ~Node() = default; };

struct File : Node {
    long kb;
    explicit File(long k) : kb(k) {}
    long size() const override { return kb; }
};

struct Folder : Node {
    std::vector<std::unique_ptr<Node>> children;
    Folder& add(std::unique_ptr<Node> n) { children.push_back(std::move(n)); return *this; }
    long size() const override {
        long total = 0;
        for (auto& c : children) total += c->size();
        return total;
    }
};

int main() {
    auto photos = std::make_unique<Folder>();
    photos->add(std::make_unique<File>(900)).add(std::make_unique<File>(700));
    Folder root;
    root.add(std::make_unique<File>(4)).add(std::move(photos));
    std::cout << root.size() << "\n"; // 1604
}
```

```java
import java.util.ArrayList;
import java.util.List;

interface Node { long size(); }

class FileNode implements Node {
    private final long kb;
    FileNode(long kb) { this.kb = kb; }
    public long size() { return kb; }
}

class Folder implements Node {
    private final List<Node> children = new ArrayList<>();
    Folder add(Node n) { children.add(n); return this; }
    public long size() { return children.stream().mapToLong(Node::size).sum(); }
}

public class Main {
    public static void main(String[] args) {
        Folder root = new Folder().add(new FileNode(4))
            .add(new Folder().add(new FileNode(900)).add(new FileNode(700)));
        System.out.println(root.size()); // 1604
    }
}
```

```javascript
class FileNode {
  constructor(kb) { this.kb = kb; }
  size() { return this.kb; }
}
class Folder {
  constructor() { this.children = []; }
  add(node) { this.children.push(node); return this; }
  size() { return this.children.reduce((s, c) => s + c.size(), 0); }
}

const root = new Folder().add(new FileNode(4))
  .add(new Folder().add(new FileNode(900)).add(new FileNode(700)));
console.log(root.size()); // 1604
```

Other places you'll see composite: UI component trees (a panel contains buttons and other panels), organisation charts, menus with sub-menus, and expression trees.

## Interview questions

**Q:** What is the difference between decorator and proxy?

Both wrap an object with the same interface. A decorator adds responsibilities and is designed to be stacked by the client. A proxy controls access to the real object (lazy loading, permissions, caching, remote calls) and usually manages that object's lifecycle itself, often without the client knowing.

**Q:** What is the difference between adapter and facade?

An adapter converts one existing interface into another interface that clients already expect, usually wrapping a single class. A facade defines a new, simpler interface over a whole subsystem of classes to make common tasks easy.

**Q:** Why use decorator instead of subclassing?

Subclassing fixes combinations at compile time and multiplies classes (MilkCoffee, MilkCaramelCoffee...). Decorators compose at run time, so n add-ons need n classes and any combination or order can be built on the fly.

**Q:** Give real-world examples of the proxy pattern.

ORM lazy-loading (Hibernate returns a proxy that queries the database when a field is first accessed), Spring AOP proxies that add transactions around a method, RPC client stubs that look local but make network calls, and caching layers in front of an expensive service.

**Q:** When is composite the right choice?

When your data is a tree (part-whole hierarchy) and clients should treat single items and groups uniformly, such as files and folders or UI components. The operation on a container is defined recursively in terms of its children.

## Further reading

- [Refactoring.Guru: Structural design patterns](https://refactoring.guru/design-patterns/structural-patterns)
- [Wikipedia: Decorator pattern](https://en.wikipedia.org/wiki/Decorator_pattern)
- [Wikipedia: Proxy pattern](https://en.wikipedia.org/wiki/Proxy_pattern)
- [MDN: Proxy object in JavaScript](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy)
