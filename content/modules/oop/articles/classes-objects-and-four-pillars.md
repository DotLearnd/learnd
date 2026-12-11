---
title: Classes, objects and the four pillars of OOP
summary: What a class and an object really are, and how encapsulation, abstraction, inheritance and polymorphism work, including overloading versus overriding and compile-time versus run-time polymorphism.
level: beginner
minutes: 14
---
Almost every service-company interview and most product-company rounds open OOP with the same question: "Explain the four pillars." Most candidates recite four words. After this article you will be able to explain each pillar with a small example, say what problem it solves, and handle the follow-ups: overloading versus overriding, compile-time versus run-time polymorphism, and how Python and JavaScript differ from Java and C++ here.

## Start with a problem

Suppose you are writing a banking app without classes. You keep balances in a dictionary and write functions like `deposit(accounts, id, amount)`. Six months later, someone writes `accounts["A1"] = -5000` directly in a report script. Nothing stopped them, because the data and the rules that protect it live in different places.

Object-oriented programming fixes this by putting **data and the code that is allowed to change it in one unit**. That unit is a class.

## Classes and objects

A **class** is a blueprint: it says what data each thing holds (fields or attributes) and what it can do (methods). An **object** is one concrete thing built from that blueprint, with its own copy of the data. `BankAccount` is a class; "Asha's savings account with ₹12,000" is an object, also called an instance.

A **constructor** runs when an object is created and puts it in a valid starting state.

```python
class BankAccount:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self._balance = balance   # leading underscore: internal by convention

    def deposit(self, amount):
        if amount <= 0:
            raise ValueError("amount must be positive")
        self._balance += amount

    def balance(self):
        return self._balance

a = BankAccount("Asha", 12000)
a.deposit(500)
print(a.balance())  # 12500
```

```cpp
#include <iostream>
#include <stdexcept>
#include <string>

class BankAccount {
    std::string owner;
    long balance_;               // private by default in a class
public:
    BankAccount(std::string o, long b = 0) : owner(std::move(o)), balance_(b) {}
    void deposit(long amount) {
        if (amount <= 0) throw std::invalid_argument("amount must be positive");
        balance_ += amount;
    }
    long balance() const { return balance_; }
};

int main() {
    BankAccount a("Asha", 12000);
    a.deposit(500);
    std::cout << a.balance() << "\n";  // 12500
}
```

```java
public class BankAccount {
    private final String owner;
    private long balance;

    public BankAccount(String owner, long balance) {
        this.owner = owner;
        this.balance = balance;
    }

    public void deposit(long amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be positive");
        balance += amount;
    }

    public long getBalance() { return balance; }

    public static void main(String[] args) {
        BankAccount a = new BankAccount("Asha", 12000);
        a.deposit(500);
        System.out.println(a.getBalance()); // 12500
    }
}
```

```javascript
class BankAccount {
  #balance; // # makes a truly private field
  constructor(owner, balance = 0) {
    this.owner = owner;
    this.#balance = balance;
  }
  deposit(amount) {
    if (amount <= 0) throw new Error("amount must be positive");
    this.#balance += amount;
  }
  get balance() { return this.#balance; }
}

const a = new BankAccount("Asha", 12000);
a.deposit(500);
console.log(a.balance); // 12500
```

Two vocabulary points interviewers like: **instance members** belong to each object (`balance`), while **static (class) members** belong to the class itself and are shared, such as a counter of how many accounts exist. And `this` (or `self` in Python) is the reference to the current object inside a method.

## Pillar 1: Encapsulation

Encapsulation means **bundling data with the methods that operate on it, and hiding the data so it can only change through those methods**. In the example above, nobody can set the balance to −5000 because the only way in is `deposit`, which checks the amount.

The tool for hiding is the **access modifier**:

| Language | How you hide a member |
|---|---|
| Java | `private`, package-private (no keyword), `protected`, `public` |
| C++ | `private`, `protected`, `public` (class members are private by default) |
| JavaScript | `#field` is enforced private (ES2022) |
| Python | No enforcement. `_name` means "internal, please don't touch"; `__name` triggers name mangling, which makes accidental access harder but not impossible |

The benefit is not secrecy. It is that the class can **keep its invariants** (balance never negative) and **change its internals later** (store paise instead of rupees) without breaking callers.

> **Common mistake:** Writing a public getter and setter for every private field and calling it encapsulation. If `setBalance(any)` exists, the rule is gone. Expose behaviour (`deposit`, `withdraw`), not raw fields.

## Pillar 2: Abstraction

Abstraction means **showing what an object does and hiding how it does it**. When you call `list.sort()`, you don't care whether it uses Timsort or quicksort. When you drive, you use a steering wheel and pedals, not the fuel injection timing.

Encapsulation and abstraction are often confused. A short way to separate them:

- **Encapsulation** is about *protecting data*: who is allowed to touch it.
- **Abstraction** is about *simplifying the interface*: which operations a caller needs to know about at all.

In code, abstraction usually shows up as an interface or abstract class (the next article covers these): a `PaymentGateway` with one method `pay(amount)`, behind which Razorpay, a UPI app or a card network can all sit.

## Pillar 3: Inheritance

Inheritance lets a new class **reuse and extend an existing class**. A `SavingsAccount` *is a* `BankAccount` with an interest rate added. The existing class is the parent (base, super) class; the new one is the child (derived, sub) class.

Kinds of inheritance you may be asked to name:

- **Single**: one parent.
- **Multilevel**: A → B → C.
- **Hierarchical**: several children share one parent.
- **Multiple**: one child, two or more parents. C++ and Python allow it. Java and JavaScript do not allow multiple class inheritance; Java lets a class implement many interfaces instead.
- **Hybrid**: a mix, which can produce the **diamond problem**: if B and C both inherit from A and D inherits from both, which copy of A's method does D get? C++ solves it with `virtual` inheritance; Python uses a fixed method resolution order (C3 linearisation, visible as `D.__mro__`).

Inheritance is powerful but couples the child tightly to the parent. The next article explains when composition is the better choice.

## Pillar 4: Polymorphism

Polymorphism means "many forms": **one name, different behaviour depending on the type involved**. There are two kinds, and the distinction is a favourite interview question.

### Compile-time polymorphism: overloading

**Method overloading** is several methods with the same name but different parameter lists (number or types) in the same class. The compiler picks which one to call by looking at the arguments, before the program runs. This is also called static binding or early binding. Operator overloading (`a + b` for your own `Money` class in C++) is the same idea.

- The return type alone cannot distinguish overloads in Java or C++.
- **Python and JavaScript have no method overloading**: a second `def area` replaces the first. You get similar behaviour with default arguments, `*args`, or type checks inside one method. Python's `functools.singledispatchmethod` can dispatch on the type of the first argument, but that happens at run time.

### Run-time polymorphism: overriding

**Method overriding** is a child class giving its own version of a method that the parent already has, with the same signature. Which version runs is decided **at run time by the actual type of the object**, not the type of the variable. This is dynamic binding or late binding.

```python
class Shape:
    def area(self):
        raise NotImplementedError

class Circle(Shape):
    def __init__(self, r): self.r = r
    def area(self): return 3.14159 * self.r * self.r      # overrides

class Rect(Shape):
    def __init__(self, w, h): self.w, self.h = w, h
    def area(self): return self.w * self.h

shapes = [Circle(1), Rect(2, 3)]
for s in shapes:
    print(s.area())   # each object runs its own area()
```

```cpp
#include <iostream>
#include <memory>
#include <vector>

struct Shape {
    virtual double area() const = 0;   // virtual: decided at run time
    virtual ~Shape() = default;        // virtual destructor for safe delete
};
struct Circle : Shape {
    double r;
    explicit Circle(double r) : r(r) {}
    double area() const override { return 3.14159 * r * r; }
};
struct Rect : Shape {
    double w, h;
    Rect(double w, double h) : w(w), h(h) {}
    double area() const override { return w * h; }
    // Overloading: same name, different parameters, chosen at compile time
    static double area(double w, double h) { return w * h; }
};

int main() {
    std::vector<std::unique_ptr<Shape>> shapes;
    shapes.push_back(std::make_unique<Circle>(1));
    shapes.push_back(std::make_unique<Rect>(2, 3));
    for (auto& s : shapes) std::cout << s->area() << "\n";
}
```

```java
abstract class Shape {
    abstract double area();
}
class Circle extends Shape {
    double r;
    Circle(double r) { this.r = r; }
    @Override double area() { return Math.PI * r * r; }
}
class Rect extends Shape {
    double w, h;
    Rect(double w, double h) { this.w = w; this.h = h; }
    @Override double area() { return w * h; }
    // Overloading: same name, different parameter list
    static double area(double w, double h) { return w * h; }
}
public class Main {
    public static void main(String[] args) {
        Shape[] shapes = { new Circle(1), new Rect(2, 3) };
        for (Shape s : shapes) System.out.println(s.area());
    }
}
```

```javascript
class Shape {
  area() { throw new Error("not implemented"); }
}
class Circle extends Shape {
  constructor(r) { super(); this.r = r; }
  area() { return Math.PI * this.r * this.r; }
}
class Rect extends Shape {
  constructor(w, h) { super(); this.w = w; this.h = h; }
  area() { return this.w * this.h; }
}

for (const s of [new Circle(1), new Rect(2, 3)]) console.log(s.area());
```

The loop never asks "is this a circle?". It just calls `area()`, and each object answers for itself. That is the real payoff: **new shapes can be added without changing the loop**.

### How run-time dispatch works

In C++, a call through a base pointer is only dynamic if the method is marked `virtual`; without it, the base version runs. Each class with virtual functions gets a **vtable** (a table of function pointers), and each object carries a hidden pointer to its class's vtable. In Java, every non-static, non-final, non-private method is virtual by default. Python and JavaScript look the method up on the object's class (or prototype chain) at every call.

```flow
title: What happens on shape.area() at run time
Caller -> Variable of type Shape: call area()
Variable of type Shape -> Actual object: follow reference
Actual object -> Class vtable: which area()?
Class vtable -> Circle.area: object is a Circle
note: The variable's declared type only decides what you may call; the object's real type decides which code runs.
```

### Overloading vs overriding at a glance

| | Overloading | Overriding |
|---|---|---|
| Where | Same class (or inherited names) | Parent and child class |
| Signature | Must differ in parameters | Must match |
| Decided | Compile time | Run time |
| Needs inheritance | No | Yes |
| Python / JS | Not supported natively | Supported |
| Java rules | Return type alone can't differ | Can't reduce visibility; `static`, `final`, `private` methods can't be overridden |

> **Tip:** A static method in Java with the same signature in a child class is **method hiding**, not overriding. The version called depends on the reference type, not the object.

## Interview questions

**Q:** What is the difference between a class and an object?

A class is a blueprint describing fields and methods; it takes no per-instance memory for those fields. An object is a concrete instance created from the class at run time, with its own copy of the instance fields. Many objects can be created from one class.

**Q:** Encapsulation and abstraction sound similar. How are they different?

Encapsulation bundles data with the methods that change it and hides the data behind access modifiers, so invariants hold. Abstraction hides implementation details and exposes only the operations a caller needs, usually through an interface. Encapsulation is about protecting state; abstraction is about simplifying use.

**Q:** Why doesn't Java support multiple inheritance of classes?

To avoid the diamond problem, where two parents provide conflicting implementations or state for the same member. Java allows a class to implement multiple interfaces; if two interfaces give conflicting default methods, the class must override the method and choose explicitly.

**Q:** Explain compile-time and run-time polymorphism with examples.

Compile-time polymorphism is method or operator overloading: the compiler chooses the method from the argument types. Run-time polymorphism is overriding: a parent reference points to a child object and the child's method runs, decided by the actual object type through dynamic dispatch (vtables in C++).

**Q:** Can we override a static method or a private method in Java?

No. Static methods belong to the class; redeclaring one in a subclass hides it rather than overriding it. Private methods are not visible to the subclass, so a same-named method there is a new, unrelated method.

**Q:** Does Python support method overloading?

Not in the Java sense: defining a method twice keeps only the last definition. You achieve similar results with default arguments, `*args` and `**kwargs`, or `functools.singledispatch`, which picks an implementation from the first argument's type at run time.

**Q:** Why should a base class in C++ have a virtual destructor?

If you delete a derived object through a base pointer and the destructor is not virtual, only the base destructor runs, which is undefined behaviour and usually leaks the derived part's resources. Making it virtual ensures the derived destructor runs first.

## Further reading

- [Python tutorial: Classes](https://docs.python.org/3/tutorial/classes.html)
- [Java tutorial: Inheritance and interfaces](https://docs.oracle.com/javase/tutorial/java/IandI/index.html)
- [MDN: JavaScript classes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes)
- [cppreference: virtual function specifier](https://en.cppreference.com/w/cpp/language/virtual)
