---
title: Creational patterns: singleton, factory, abstract factory, builder, prototype
summary: How to control object creation with the five classic creational patterns, including a thread-safe singleton in each language and when each pattern is the wrong choice.
level: intermediate
minutes: 17
---
Creational patterns answer one question: **who creates an object, and how?** Scattering `new ConcreteClass(...)` across a codebase ties every caller to that class and to its constructor arguments. These five patterns move creation into one place. After this article you can write each from memory, explain the problem it solves, and handle the favourite follow-up: "Make your singleton thread-safe."

| Pattern | Problem it solves |
|---|---|
| Singleton | Exactly one instance, reachable globally |
| Factory method | Let subclasses decide which class to create |
| Abstract factory | Create families of related objects that must match |
| Builder | Build a complex object step by step, readably |
| Prototype | Create new objects by copying a configured one |

## Singleton

Some things should exist once per process: a configuration object, a connection pool, an in-process cache. A singleton makes the constructor private and hands out one shared instance.

The naive version checks `if instance is null: create it`. With two threads, both can see `null` at the same moment and create two instances. That is the race condition interviewers want you to fix.

```seq
title: Why the naive singleton breaks under threads
actors: Thread A, Thread B, Singleton
Thread A -> Singleton: instance == null? yes
Thread B -> Singleton: instance == null? yes
note: Both threads passed the check before either assigned the field.
Thread A -> Singleton: create instance #1
Thread B -> Singleton: create instance #2
note: Two "singletons" now exist. A lock, or language-level lazy initialisation, prevents this.
```

Each language has an idiomatic thread-safe version:

```python
import threading

class Config:
    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        if cls._instance is None:              # fast path, no lock
            with cls._lock:
                if cls._instance is None:      # check again inside the lock
                    inst = super().__new__(cls)
                    inst.settings = {"env": "prod"}
                    cls._instance = inst
        return cls._instance

assert Config() is Config()
# Simplest Pythonic alternative: create one object in a module.
# Modules are imported once, so `from config import settings` is already a singleton.
```

```cpp
#include <iostream>
#include <string>

class Config {
public:
    static Config& instance() {
        static Config inst;   // C++11+: initialised once, thread-safe ("Meyers singleton")
        return inst;
    }
    std::string env = "prod";
    Config(const Config&) = delete;            // no copies
    Config& operator=(const Config&) = delete;
private:
    Config() = default;                        // no outside construction
};

int main() {
    std::cout << (&Config::instance() == &Config::instance()) << "\n"; // 1
}
```

```java
public final class Config {
    // volatile stops other threads seeing a half-constructed object
    private static volatile Config instance;
    private final String env = "prod";

    private Config() {}

    public static Config getInstance() {
        Config local = instance;
        if (local == null) {                       // 1st check, no lock
            synchronized (Config.class) {
                local = instance;
                if (local == null) {               // 2nd check, inside lock
                    instance = local = new Config();
                }
            }
        }
        return local;
    }
}
// Simpler thread-safe options: the holder idiom
//   private static class Holder { static final Config I = new Config(); }
// or an enum: enum Config { INSTANCE; }  (also safe against serialization and reflection)
```

```javascript
// JavaScript runs your code on one thread, so there is no race to guard.
// An ES module is evaluated once, so a module-level instance is a singleton.
class Config {
  static #instance = null;
  constructor() {
    if (Config.#instance) return Config.#instance;
    this.env = "prod";
    Config.#instance = this;
  }
  static getInstance() { return Config.#instance ?? new Config(); }
}

console.log(Config.getInstance() === new Config()); // true
// Note: each Worker thread has its own module copy, hence its own "singleton".
```

**Why double-checked locking needs `volatile` in Java:** `instance = new Config()` is not one step. Without `volatile`, the JVM may publish the reference before the constructor finishes, and another thread could use a half-built object. `volatile` (Java 5+) forbids that reordering.

**Criticism you should mention:** a singleton is global state. It hides dependencies (a class silently reaches for `Config.getInstance()`), makes unit tests share state, and is hard to replace with a fake. Modern code often creates one instance at startup and injects it, which gives "one instance" without the global access. Spring beans, for example, are singleton-scoped by default but injected.

## Factory method

A logistics app first ships only by truck, so `Truck` is created everywhere. Then ships arrive. A **factory method** is a method in a base class that returns a product through an interface; subclasses override it to decide which concrete product to make. The rest of the base class works with the interface only.

```python
from abc import ABC, abstractmethod

class Transport(ABC):
    @abstractmethod
    def deliver(self): ...

class Truck(Transport):
    def deliver(self): return "by road"

class Ship(Transport):
    def deliver(self): return "by sea"

class Logistics(ABC):
    @abstractmethod
    def create_transport(self) -> Transport: ...   # the factory method

    def plan(self):                                # uses the product, not the class
        return f"Delivering {self.create_transport().deliver()}"

class RoadLogistics(Logistics):
    def create_transport(self): return Truck()

class SeaLogistics(Logistics):
    def create_transport(self): return Ship()

print(SeaLogistics().plan())
```

```cpp
#include <iostream>
#include <memory>
#include <string>

struct Transport { virtual std::string deliver() = 0; virtual ~Transport() = default; };
struct Truck : Transport { std::string deliver() override { return "by road"; } };
struct Ship : Transport { std::string deliver() override { return "by sea"; } };

struct Logistics {
    virtual std::unique_ptr<Transport> createTransport() = 0;   // factory method
    std::string plan() { return "Delivering " + createTransport()->deliver(); }
    virtual ~Logistics() = default;
};
struct RoadLogistics : Logistics {
    std::unique_ptr<Transport> createTransport() override { return std::make_unique<Truck>(); }
};
struct SeaLogistics : Logistics {
    std::unique_ptr<Transport> createTransport() override { return std::make_unique<Ship>(); }
};

int main() { std::cout << SeaLogistics().plan() << "\n"; }
```

```java
interface Transport { String deliver(); }
class Truck implements Transport { public String deliver() { return "by road"; } }
class Ship implements Transport { public String deliver() { return "by sea"; } }

abstract class Logistics {
    protected abstract Transport createTransport();      // factory method
    public String plan() { return "Delivering " + createTransport().deliver(); }
}
class RoadLogistics extends Logistics {
    protected Transport createTransport() { return new Truck(); }
}
class SeaLogistics extends Logistics {
    protected Transport createTransport() { return new Ship(); }
}

public class Main {
    public static void main(String[] args) { System.out.println(new SeaLogistics().plan()); }
}
```

```javascript
class Truck { deliver() { return "by road"; } }
class Ship { deliver() { return "by sea"; } }

class Logistics {
  createTransport() { throw new Error("subclass must implement"); } // factory method
  plan() { return `Delivering ${this.createTransport().deliver()}`; }
}
class RoadLogistics extends Logistics { createTransport() { return new Truck(); } }
class SeaLogistics extends Logistics { createTransport() { return new Ship(); } }

console.log(new SeaLogistics().plan());
```

**Simple factory vs factory method:** a static `TransportFactory.create("sea")` with a `switch` is a *simple factory*. It is useful and common, but it is not the GoF factory method, which relies on subclasses overriding a creation method. Say this distinction if asked.

## Abstract factory

Now a UI library supports a light and a dark theme. A dark button next to a light checkbox looks broken, so products must come in **matching families**. An **abstract factory** is an interface with one creation method per product (`createButton`, `createCheckbox`). Each concrete factory makes one consistent family.

```python
class LightButton:
    def render(self): return "[ light button ]"
class DarkButton:
    def render(self): return "[ dark button ]"
class LightCheckbox:
    def render(self): return "( light checkbox )"
class DarkCheckbox:
    def render(self): return "( dark checkbox )"

class LightFactory:
    def button(self): return LightButton()
    def checkbox(self): return LightCheckbox()

class DarkFactory:
    def button(self): return DarkButton()
    def checkbox(self): return DarkCheckbox()

def build_form(factory):          # never names a concrete theme
    return [factory.button().render(), factory.checkbox().render()]

print(build_form(DarkFactory()))
```

```cpp
#include <iostream>
#include <memory>
#include <string>

struct Button { virtual std::string render() = 0; virtual ~Button() = default; };
struct Checkbox { virtual std::string render() = 0; virtual ~Checkbox() = default; };
struct DarkButton : Button { std::string render() override { return "[ dark button ]"; } };
struct DarkCheckbox : Checkbox { std::string render() override { return "( dark checkbox )"; } };

struct UiFactory {
    virtual std::unique_ptr<Button> button() = 0;
    virtual std::unique_ptr<Checkbox> checkbox() = 0;
    virtual ~UiFactory() = default;
};
struct DarkFactory : UiFactory {
    std::unique_ptr<Button> button() override { return std::make_unique<DarkButton>(); }
    std::unique_ptr<Checkbox> checkbox() override { return std::make_unique<DarkCheckbox>(); }
};

void buildForm(UiFactory& f) {
    std::cout << f.button()->render() << " " << f.checkbox()->render() << "\n";
}

int main() { DarkFactory dark; buildForm(dark); }
```

```java
interface Button { String render(); }
interface Checkbox { String render(); }
class DarkButton implements Button { public String render() { return "[ dark button ]"; } }
class DarkCheckbox implements Checkbox { public String render() { return "( dark checkbox )"; } }
class LightButton implements Button { public String render() { return "[ light button ]"; } }
class LightCheckbox implements Checkbox { public String render() { return "( light checkbox )"; } }

interface UiFactory { Button button(); Checkbox checkbox(); }
class DarkFactory implements UiFactory {
    public Button button() { return new DarkButton(); }
    public Checkbox checkbox() { return new DarkCheckbox(); }
}
class LightFactory implements UiFactory {
    public Button button() { return new LightButton(); }
    public Checkbox checkbox() { return new LightCheckbox(); }
}

public class Main {
    static void buildForm(UiFactory f) {
        System.out.println(f.button().render() + " " + f.checkbox().render());
    }
    public static void main(String[] args) { buildForm(new DarkFactory()); }
}
```

```javascript
const DarkFactory = {
  button: () => ({ render: () => "[ dark button ]" }),
  checkbox: () => ({ render: () => "( dark checkbox )" }),
};
const LightFactory = {
  button: () => ({ render: () => "[ light button ]" }),
  checkbox: () => ({ render: () => "( light checkbox )" }),
};

function buildForm(factory) {
  return [factory.button().render(), factory.checkbox().render()];
}
console.log(buildForm(DarkFactory));
```

The cost: adding a new *product* (say `Slider`) means changing the factory interface and every factory. Adding a new *family* (a high-contrast theme) is easy. Choose it when families change more often than the product list.

## Builder

An HTTP request can have a URL, method, headers, body, timeout and retries. A constructor with seven parameters, most optional, is unreadable (`new Request(url, "POST", null, body, 30, 3, true)`) and invites mistakes. Overloading every combination is the "telescoping constructor" problem.

A **builder** collects settings one named step at a time and creates the finished, often immutable, object in `build()`, where it can also validate.

```python
class HttpRequest:
    def __init__(self, b):
        self.url, self.method = b.url, b.method
        self.headers, self.body, self.timeout = dict(b.headers), b.body, b.timeout

class HttpRequestBuilder:
    def __init__(self, url):
        self.url, self.method, self.headers = url, "GET", {}
        self.body, self.timeout = None, 30
    def method_(self, m): self.method = m; return self
    def header(self, k, v): self.headers[k] = v; return self
    def body_(self, b): self.body = b; return self
    def timeout_(self, s): self.timeout = s; return self
    def build(self):
        if self.method == "GET" and self.body is not None:
            raise ValueError("GET cannot have a body")
        return HttpRequest(self)

req = (HttpRequestBuilder("https://api.example.com/orders")
       .method_("POST").header("Content-Type", "application/json")
       .body_('{"id": 7}').timeout_(10).build())
```

```cpp
#include <map>
#include <stdexcept>
#include <string>

class HttpRequest {
public:
    std::string url, method, body;
    std::map<std::string, std::string> headers;
    int timeout;
    class Builder;
private:
    HttpRequest() = default;
};

class HttpRequest::Builder {
    HttpRequest r;
public:
    explicit Builder(std::string url) { r.url = std::move(url); r.method = "GET"; r.timeout = 30; }
    Builder& method(std::string m) { r.method = std::move(m); return *this; }
    Builder& header(std::string k, std::string v) { r.headers[k] = v; return *this; }
    Builder& body(std::string b) { r.body = std::move(b); return *this; }
    Builder& timeout(int s) { r.timeout = s; return *this; }
    HttpRequest build() {
        if (r.method == "GET" && !r.body.empty()) throw std::invalid_argument("GET cannot have a body");
        return r;
    }
};

int main() {
    HttpRequest req = HttpRequest::Builder("https://api.example.com/orders")
        .method("POST").header("Content-Type", "application/json")
        .body("{\"id\": 7}").timeout(10).build();
}
```

```java
import java.util.HashMap;
import java.util.Map;

public final class HttpRequest {
    private final String url, method, body;
    private final Map<String, String> headers;
    private final int timeout;

    private HttpRequest(Builder b) {
        url = b.url; method = b.method; body = b.body;
        headers = Map.copyOf(b.headers); timeout = b.timeout;
    }

    public static class Builder {
        private final String url;
        private String method = "GET", body;
        private final Map<String, String> headers = new HashMap<>();
        private int timeout = 30;

        public Builder(String url) { this.url = url; }
        public Builder method(String m) { method = m; return this; }
        public Builder header(String k, String v) { headers.put(k, v); return this; }
        public Builder body(String b) { body = b; return this; }
        public Builder timeout(int s) { timeout = s; return this; }
        public HttpRequest build() {
            if (method.equals("GET") && body != null) throw new IllegalStateException("GET cannot have a body");
            return new HttpRequest(this);
        }
    }

    public static void main(String[] args) {
        HttpRequest req = new HttpRequest.Builder("https://api.example.com/orders")
            .method("POST").header("Content-Type", "application/json")
            .body("{\"id\": 7}").timeout(10).build();
    }
}
```

```javascript
class HttpRequest {
  constructor(b) {
    Object.assign(this, { url: b.url, method: b.method, headers: { ...b.headers }, body: b.body, timeout: b.timeout });
    Object.freeze(this);
  }
}
class HttpRequestBuilder {
  constructor(url) { Object.assign(this, { url, method: "GET", headers: {}, body: null, timeout: 30 }); }
  setMethod(m) { this.method = m; return this; }
  header(k, v) { this.headers[k] = v; return this; }
  setBody(b) { this.body = b; return this; }
  setTimeout(s) { this.timeout = s; return this; }
  build() {
    if (this.method === "GET" && this.body !== null) throw new Error("GET cannot have a body");
    return new HttpRequest(this);
  }
}

const req = new HttpRequestBuilder("https://api.example.com/orders")
  .setMethod("POST").header("Content-Type", "application/json")
  .setBody('{"id": 7}').setTimeout(10).build();
```

In Python, keyword arguments with defaults (or a `dataclass`) often remove the need for a builder; use one when construction has steps or validation across fields. Java's `StringBuilder` and Lombok's `@Builder` are familiar examples.

## Prototype

Sometimes building an object is expensive (it parses a big template, or was configured through many steps), and you need many similar ones. **Prototype** creates new objects by **cloning an existing one** and then tweaking the copy. The object itself knows how to copy itself, so callers need not know its concrete class.

The key interview point is **shallow vs deep copy**: a shallow copy shares nested objects (change the copy's list and the original changes too); a deep copy duplicates them.

```python
import copy

class Document:
    def __init__(self, title, sections):
        self.title, self.sections = title, sections
    def clone(self):
        return copy.deepcopy(self)       # nested list copied too

template = Document("Offer letter", ["Header", "Salary", "Signature"])
letter = template.clone()
letter.title = "Offer letter - Asha"
letter.sections.append("Joining bonus")
print(template.sections)   # unchanged: ['Header', 'Salary', 'Signature']
```

```cpp
#include <memory>
#include <string>
#include <vector>

struct Document {
    std::string title;
    std::vector<std::string> sections;
    Document(std::string t, std::vector<std::string> s) : title(std::move(t)), sections(std::move(s)) {}
    virtual std::unique_ptr<Document> clone() const {
        return std::make_unique<Document>(*this);   // copy constructor deep-copies the vector
    }
    virtual ~Document() = default;
};

int main() {
    Document tmpl{"Offer letter", {"Header", "Salary", "Signature"}};
    auto letter = tmpl.clone();
    letter->sections.push_back("Joining bonus");     // tmpl is unaffected
}
```

```java
import java.util.ArrayList;
import java.util.List;

class Document {
    String title;
    List<String> sections;

    Document(String title, List<String> sections) { this.title = title; this.sections = sections; }

    Document copy() {                                  // explicit deep copy
        return new Document(title, new ArrayList<>(sections));
    }

    public static void main(String[] args) {
        Document tmpl = new Document("Offer letter", new ArrayList<>(List.of("Header", "Salary")));
        Document letter = tmpl.copy();
        letter.sections.add("Joining bonus");
        System.out.println(tmpl.sections); // [Header, Salary]
    }
}
// Object.clone() with Cloneable exists but is shallow and awkward;
// a copy constructor or copy() method is the usual recommendation.
```

```javascript
class Document {
  constructor(title, sections) { this.title = title; this.sections = sections; }
  clone() { return new Document(this.title, [...this.sections]); } // keeps the class
}

const tmpl = new Document("Offer letter", ["Header", "Salary"]);
const letter = tmpl.clone();
letter.sections.push("Joining bonus");
console.log(tmpl.sections); // [ 'Header', 'Salary' ]
// structuredClone(tmpl) deep-copies data but returns a plain object, losing the class.
```

## Choosing between them

| If you hear... | Think of |
|---|---|
| "Only one of these should exist" | Singleton (or one instance injected) |
| "Which class to create depends on the subclass or config" | Factory method or simple factory |
| "These objects must match each other" | Abstract factory |
| "Many optional parameters, validation before creation" | Builder |
| "Make many copies of a configured object" | Prototype |

## Interview questions

**Q:** How do you make a singleton thread-safe in Java?

Use double-checked locking with a `volatile` field, the static holder idiom (the JVM initialises the holder class lazily and safely), or a single-element enum. The enum is also safe against serialization and reflection creating extra instances.

**Q:** Why is a function-local static thread-safe in C++?

Since C++11 the standard guarantees that a block-scope static is initialised exactly once, even if several threads reach it at the same time; the others wait. This makes the Meyers singleton safe without explicit locks.

**Q:** What are the drawbacks of the singleton pattern?

It is global mutable state, hides dependencies, couples callers to a concrete class, and makes tests interfere with each other. Prefer creating one instance at startup and injecting it where needed.

**Q:** What is the difference between factory method and abstract factory?

Factory method is one overridable method that creates one product, letting subclasses choose the class. Abstract factory is an object with several creation methods that produce a family of related products that must be used together.

**Q:** When would you use the builder pattern?

When an object has many optional fields, when you want it immutable once built, or when fields must be validated together before creation. It replaces telescoping constructors with readable named steps.

**Q:** What is the difference between a shallow and a deep copy in the prototype pattern?

A shallow copy duplicates the top-level object but shares nested objects, so changing a nested list in the copy also changes the original. A deep copy duplicates nested objects too. Prototypes usually need deep copies of mutable parts.

## Further reading

- [Refactoring.Guru: Creational design patterns](https://refactoring.guru/design-patterns/creational-patterns)
- [Wikipedia: Double-checked locking](https://en.wikipedia.org/wiki/Double-checked_locking)
- [Wikipedia: Singleton pattern](https://en.wikipedia.org/wiki/Singleton_pattern)
- [Python docs: copy module](https://docs.python.org/3/library/copy.html)
