---
title: How to approach a low-level design interview
summary: A step-by-step method for LLD rounds, from clarifying requirements to a class diagram, APIs, a walkthrough and extensions, plus the UML relationships (association, aggregation, composition, dependency) explained with code.
level: intermediate
minutes: 14
---
A low-level design (LLD) round, also called machine coding or object-oriented design, asks you to design the classes for something like a parking lot or a ticket booking system in 45 to 90 minutes. Many candidates who know OOP well still fail because they start typing classes in minute two, miss a key requirement, and run out of time with nothing that works. After this article you will have a repeatable seven-step method, know how to draw a class diagram with the right relationships, and know what interviewers are scoring.

## What interviewers are scoring

Formats vary by company (as of 2026, some ask for a diagram and discussion, others for runnable code within 90 minutes, sometimes with tests), but the rubric is usually similar:

| Signal | What they look for |
|---|---|
| Requirement gathering | You asked questions and wrote down scope before designing |
| Object modelling | Sensible entities, clear responsibilities, correct relationships |
| Design principles | SOLID, interfaces at points of change, no god class |
| Patterns | Used where they fit (strategy, state, observer, factory), not forced |
| Code quality | Readable names, small methods, working core flow |
| Extensibility | A new requirement can be added without rewriting |
| Concurrency awareness | You notice where two users can collide (bookings, spots, balances) |

LLD is not HLD. You are not drawing load balancers and databases at scale. You are designing classes, their methods and how they collaborate inside one service.

## The seven-step method

```flow
title: Running an LLD round
Clarify requirements -> Identify entities -> Relationships -> Class diagram -> APIs and methods -> Walk a use case -> Extensions
note: Spend roughly 5-10 minutes on requirements and entities before writing any class. It saves time later.
```

### 1. Clarify requirements (5 to 8 minutes)

Ask, then write a short list the interviewer agrees with. Split into:

- **Functional:** what the system does. "Users can book seats for a show." "A vehicle gets the nearest free spot of its size."
- **Non-functional (only those that affect class design):** concurrency ("can two users book the same seat at once?"), extensibility ("will we add new vehicle types?"), persistence ("in-memory is fine?").
- **Out of scope:** say it out loud. "I'll skip login and payments internals; I'll model payment as an interface."

Good clarifying questions are specific: "Is a spot reserved by size, or can a bike park in a car spot?" is better than "Any constraints?"

### 2. Identify entities (3 to 5 minutes)

A quick trick: **nouns in the requirements become candidate classes, verbs become methods**. From "a customer books seats for a show at a theatre", you get `Customer`, `Seat`, `Show`, `Theatre`, `Booking` and a method `book()`.

Then filter:
- Is it just a value? `Address` or `Money` may be a small value object, or just a field.
- Does it have behaviour or identity? Then it's a class.
- Is it a "manager" that coordinates? Those become services (`BookingService`).

Put them in a table with one-line responsibilities. This table is often the most useful thing on the whiteboard.

### 3. Relationships

For each pair that interacts, decide which UML relationship it is (explained in detail below): is-a (inheritance), has-a (aggregation or composition), uses (dependency or association), and the multiplicity (one-to-one, one-to-many).

### 4. Class diagram

Draw boxes with the class name, key fields and key methods. Use interfaces or abstract classes at the points where you expect change: payment methods, pricing rules, allocation strategies, notification channels. Don't draw every getter.

### 5. APIs and methods

Write the public methods of the main service with signatures and return types: `Ticket park(Vehicle v)`, `Receipt unpark(String ticketId)`. Interviewers judge whether your API is easy to use correctly. Decide what happens on failure: return `null`, an `Optional`, or throw a specific exception.

### 6. Walk through a main use case

Trace one flow end to end through your classes, out loud or as a sequence diagram: "`ParkingLot.park` asks the `SpotAllocator` strategy for a spot, marks it occupied, creates a `Ticket`, returns it." This catches missing links between classes. If the round expects code, implement this flow first so something works.

### 7. Extensibility and edge cases

Finish by showing the design bends without breaking: "To add EV charging spots, I add a new `SpotType` and the allocator handles it." Mention concurrency where two actors touch shared state, and how you'd guard it.

> **Tip:** Narrate decisions and trade-offs: "I'm using composition here because the pricing rule changes per city." Silent coding gives the interviewer nothing to score.

## UML relationships you must know

Class diagrams use a small set of relationships. Interviewers often ask, "Is this aggregation or composition?" Here they are in text form.

| Relationship | Meaning | Lifetime | UML notation | Example |
|---|---|---|---|---|
| Association | A knows about B and uses it over time (a long-lived link) | Independent | Solid line, optional arrow | `Teacher` — `Student` |
| Aggregation | A *has* B as a part, but B can exist without A | Independent | Solid line, **hollow diamond** at A | `Team` ◇— `Player` |
| Composition | A *owns* B; B cannot exist without A and dies with it | Dependent | Solid line, **filled diamond** at A | `House` ◆— `Room` |
| Dependency | A uses B briefly (a parameter, a local variable, a static call) | No stored link | **Dashed arrow** A ⇢ B | `OrderService` ⇢ `EmailSender` |
| Inheritance (generalisation) | A is a B | n/a | Solid line, **hollow triangle** at B | `Car` —▷ `Vehicle` |
| Realisation | A implements interface B | n/a | Dashed line, **hollow triangle** at B | `UpiPayment` ⇢▷ `Payment` |

Multiplicity goes at the line ends: `1`, `0..1`, `*` (many), `1..*` (at least one). "A `Show` has `1..*` `ShowSeat`s."

The strength of the link grows in this order: dependency < association < aggregation < composition.

### The same ideas in code

The difference between aggregation and composition shows up in **who creates the part and who controls its lifetime**.

```python
class Player:
    def __init__(self, name): self.name = name

class Team:                                  # aggregation: players come from outside
    def __init__(self, players): self.players = list(players)

class Room:
    def __init__(self, name): self.name = name

class House:                                 # composition: house creates and owns rooms
    def __init__(self, room_names):
        self.rooms = [Room(n) for n in room_names]

class EmailSender:
    def send(self, to, text): print("mail to", to)

class OrderService:                          # dependency: used only inside a method
    def confirm(self, order_id, sender: EmailSender):
        sender.send("user@example.com", f"Order {order_id} confirmed")

virat = Player("Virat")
team = Team([virat])
del team                  # virat still exists: aggregation
house = House(["Kitchen", "Bedroom"])  # rooms live and die with the house
```

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <vector>

struct Player { std::string name; };

struct Team {                                         // aggregation: non-owning references
    std::vector<std::shared_ptr<Player>> players;
};

struct Room { std::string name; };

struct House {                                        // composition: owns rooms by value
    std::vector<Room> rooms;
    explicit House(const std::vector<std::string>& names) {
        for (auto& n : names) rooms.push_back(Room{n});
    }
};                                                    // rooms destroyed with the house

struct EmailSender { void send(const std::string& to) { std::cout << "mail to " << to << "\n"; } };

struct OrderService {                                 // dependency: parameter only
    void confirm(int id, EmailSender& s) { s.send("user@example.com"); }
};

int main() {
    auto virat = std::make_shared<Player>(Player{"Virat"});
    { Team t{{virat}}; }                              // team gone, player remains
    House h({"Kitchen", "Bedroom"});
}
```

```java
import java.util.ArrayList;
import java.util.List;

class Player { final String name; Player(String n) { name = n; } }

class Team {                                         // aggregation: players passed in
    private final List<Player> players;
    Team(List<Player> players) { this.players = new ArrayList<>(players); }
}

class House {                                        // composition: rooms created inside
    private final List<Room> rooms = new ArrayList<>();
    House(List<String> names) { names.forEach(n -> rooms.add(new Room(n))); }
    private static class Room {                       // can't exist outside a House
        final String name; Room(String n) { name = n; }
    }
}

class EmailSender { void send(String to, String text) { System.out.println("mail to " + to); } }

class OrderService {                                 // dependency: method parameter
    void confirm(int orderId, EmailSender sender) {
        sender.send("user@example.com", "Order " + orderId + " confirmed");
    }
}
```

```javascript
class Player { constructor(name) { this.name = name; } }

class Team {                                // aggregation: players come from outside
  constructor(players) { this.players = [...players]; }
}

class House {                               // composition: house creates its rooms
  #rooms;
  constructor(roomNames) { this.#rooms = roomNames.map((n) => ({ name: n })); }
}

class OrderService {                        // dependency: sender used only in this call
  confirm(orderId, sender) { sender.send("user@example.com", `Order ${orderId} confirmed`); }
}

const virat = new Player("Virat");
let team = new Team([virat]);
team = null;                                 // virat is still referenced: aggregation
```

**Association vs dependency in code:** an association is usually a *field* (the object keeps a reference for its lifetime, like a `Ticket` that stores its `Vehicle`). A dependency is a *parameter or local variable* used during one method call.

## A worked micro-example of the first steps

Prompt: "Design a system for a library to lend books."

1. **Requirements:** members borrow and return books; a book can have several copies; max 5 books per member; 14-day loan; fine per late day. Out of scope: payments, search UI.
2. **Entities:**

| Entity | Responsibility |
|---|---|
| `Book` | Title, author, ISBN (the catalogue entry) |
| `BookCopy` | A physical copy with a barcode and status |
| `Member` | Who borrows; current loans |
| `Loan` | Copy, member, issue date, due date, return date |
| `FinePolicy` | Computes a fine from days late (interface: rules may change) |
| `LibraryService` | `issue(memberId, barcode)`, `returnCopy(barcode)` |

3. **Relationships:** `Book` 1 ◆— `*` `BookCopy` (composition); `Member` 1 — `*` `Loan` (association); `LibraryService` ⇢ `FinePolicy` (depends on the interface).

From here you'd draw the diagram, write `issue` and `returnCopy`, walk a late return through `FinePolicy`, and discuss extensions like reservations. The design articles that follow apply this same method.

## Common mistakes

- **Jumping to code** before requirements are agreed.
- **A god class** (`ParkingLotManager` with 40 methods) instead of small classes with clear jobs.
- **Inheritance for everything**: `class Admin extends User extends Person` when a role field or composition would be simpler.
- **Using enums with `switch` everywhere** for things that will grow; reach for polymorphism at those points.
- **Ignoring concurrency** in booking-style problems.
- **Over-engineering**: ten patterns in a 45-minute round. Use one where it clearly helps and say why.

## Interview questions

**Q:** What is the difference between aggregation and composition?

Both are has-a relationships. In aggregation, the part can exist independently of the whole (a player outlives a team) and is usually passed in from outside. In composition, the whole creates and owns the part, and the part's lifetime ends with the whole (rooms in a house). UML shows aggregation with a hollow diamond and composition with a filled diamond.

**Q:** What is the difference between association and dependency?

Association is a lasting structural link, usually a field: an object holds a reference to another across calls. Dependency is a short-lived use, such as a method parameter or local variable, drawn as a dashed arrow. Changing a dependency's interface still affects you, but you don't keep it.

**Q:** How do you identify classes from a problem statement?

List the nouns as candidates and the verbs as candidate methods, then keep the nouns that have identity or behaviour, turn simple values into fields or value objects, and add service classes to coordinate use cases. Write each class's one-line responsibility to check it isn't doing too much.

**Q:** How do you show extensibility in an LLD round?

Put interfaces at points likely to change (pricing, allocation, payment, notification), use patterns like strategy or factory there, and then demonstrate by adding a new requirement, such as a new vehicle type, with only a new class and no edits to existing logic.

**Q:** What should you do in the first five minutes?

Ask clarifying questions, agree on functional requirements, state the important non-functional ones such as concurrency, and say what is out of scope. Write them down so you and the interviewer can refer back to them.

**Q:** How much code should you write?

Follow the interviewer's format. If code is expected, implement the core flow end to end with clean classes before polishing edge cases; working code for the main use case beats half-written code for everything.

## Further reading

- [Wikipedia: Class diagram](https://en.wikipedia.org/wiki/Class_diagram)
- [Wikipedia: Object composition (aggregation vs composition)](https://en.wikipedia.org/wiki/Object_composition)
- [Refactoring.Guru: Design patterns catalogue](https://refactoring.guru/design-patterns/catalog)
