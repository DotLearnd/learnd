---
title: Design a parking lot
summary: The most common LLD question, worked end to end: requirements, entities, a class design with allocation and pricing strategies, thread-safe park and unpark code, and the extensions interviewers ask next.
level: intermediate
minutes: 16
---
"Design a parking lot" is the most frequently asked LLD question in Indian product and service company interviews, because it is small enough for 45 minutes yet tests everything: modelling, inheritance vs composition, strategies, and a little concurrency. After this article you can run this round using the method from the previous article and produce working core code.

## Step 1: Clarify requirements

Questions worth asking, with the answers we'll assume:

- *How many floors and what spot sizes?* Several floors; spots are **small** (bikes), **medium** (cars) and **large** (trucks, buses).
- *Can a bike take a car spot?* Start with exact-size matching; we'll treat "fit into a bigger spot" as an extension.
- *How are spots chosen?* The nearest free spot to the entrance, but this may change.
- *How is the fee calculated?* Hourly, rounded up, with a rate per vehicle size. Pricing rules may change (weekend rates, flat night rates).
- *Multiple entry and exit gates?* Yes, so two gates may try to assign spots at the same moment.
- *Payments?* Out of scope beyond computing the amount.

**Functional requirements:** park a vehicle and issue a ticket; unpark with a ticket and compute the fee; show free spots per floor and size.

**Non-functional:** no two vehicles may get the same spot (concurrency); new vehicle types, allocation rules and pricing rules should be easy to add.

## Step 2: Entities

| Entity | Responsibility |
|---|---|
| `Vehicle` | Licence plate and size (bike, car, truck) |
| `SpotSize` | Enum: SMALL, MEDIUM, LARGE |
| `ParkingSpot` | ID, floor, size, the vehicle currently in it (if any) |
| `ParkingFloor` | Holds the spots on one level; can report free counts |
| `Ticket` | Ticket ID, vehicle, spot, entry time |
| `SpotAllocationStrategy` | Interface: picks a free spot for a vehicle (nearest-first, floor-balancing...) |
| `PricingStrategy` | Interface: computes the fee for a ticket at exit time |
| `ParkingLot` | Coordinates `park` and `unpark`; owns floors; keeps active tickets |
| `EntryGate` / `ExitGate` | Call `park` / `unpark`; thin in this design |

## Step 3: Relationships and class design

- `ParkingLot` ◆— `ParkingFloor` ◆— `ParkingSpot` (composition: spots don't exist without their floor).
- `ParkingSpot` — `Vehicle` (association, 0..1: a spot may hold one vehicle).
- `Ticket` — `Vehicle`, `Ticket` — `ParkingSpot` (association).
- `ParkingLot` uses `SpotAllocationStrategy` and `PricingStrategy` (composition through interfaces, injected in the constructor).

Text class diagram:

```text
ParkingLot
  - floors: List<ParkingFloor>
  - allocator: SpotAllocationStrategy      <<interface>> find(spots, size): ParkingSpot?
  - pricing: PricingStrategy               <<interface>> fee(ticket, exitTime): Money
  - activeTickets: Map<ticketId, Ticket>
  + park(vehicle): Ticket
  + unpark(ticketId): fee
ParkingFloor  - number, spots: List<ParkingSpot>  + freeCount(size)
ParkingSpot   - id, floor, size, vehicle?         + isFree()
Ticket        - id, vehicle, spot, entryTime
Vehicle       - plate, size
```

Why strategies? The interviewer will almost certainly say "now allocate on the least busy floor" or "now charge a flat ₹100 at night". With strategies, each change is a new class; `ParkingLot` doesn't change (Open/Closed principle).

Why not a subclass per vehicle (`Car extends Vehicle`)? Here vehicles differ only by size, which is data. Subclasses would add classes without new behaviour. If vehicles later gain behaviour (an EV that needs charging), introduce it then.

> **Common mistake:** Making `ParkingLot` a singleton because "there is only one lot". It makes testing harder and breaks the moment the company runs two lots. Create one instance and pass it around.

## Step 4: The main flow

```seq
title: A car enters, parks, and later leaves
actors: Driver, Entry gate, ParkingLot, Allocator, Pricing
Driver -> Entry gate: arrives with car KA01AB1234
Entry gate -> ParkingLot: park(vehicle)
ParkingLot -> ParkingLot: acquire lock
ParkingLot -> Allocator: find(spots, MEDIUM)
Allocator --> ParkingLot: spot F1-M07
note: The allocator only chooses; ParkingLot marks the spot occupied while still holding the lock.
ParkingLot --> Entry gate: Ticket T1 (spot F1-M07, 10:05)
Driver -> ParkingLot: unpark(T1) at exit, 13:20
ParkingLot -> Pricing: fee(T1, 13:20)
Pricing --> ParkingLot: 4 hours x 40 = 160
ParkingLot --> Driver: pay 160, spot F1-M07 freed
```

## Step 5: Key code

The core: two strategies and a `ParkingLot` whose `park` and `unpark` are safe when several gates call them at once. Spots are kept in order of distance from the entrance, so nearest-first is a linear scan. (For thousands of spots you would keep one free-list or min-heap per size; see the extensions.)

```python
import itertools, math, threading, time
from enum import Enum

class Size(Enum):
    SMALL = 1; MEDIUM = 2; LARGE = 3

class Vehicle:
    def __init__(self, plate, size): self.plate, self.size = plate, size

class Spot:
    def __init__(self, spot_id, floor, size):
        self.id, self.floor, self.size, self.vehicle = spot_id, floor, size, None
    def is_free(self): return self.vehicle is None

class Ticket:
    def __init__(self, tid, vehicle, spot, entry):
        self.id, self.vehicle, self.spot, self.entry = tid, vehicle, spot, entry

class NearestFirst:                                   # SpotAllocationStrategy
    def find(self, spots, size):
        return next((s for s in spots if s.is_free() and s.size == size), None)

class HourlyPricing:                                  # PricingStrategy
    RATE = {Size.SMALL: 20, Size.MEDIUM: 40, Size.LARGE: 100}
    def fee(self, ticket, exit_time):
        hours = max(1, math.ceil((exit_time - ticket.entry) / 3600))
        return hours * self.RATE[ticket.vehicle.size]

class ParkingLot:
    def __init__(self, spots, allocator, pricing):
        self.spots, self.allocator, self.pricing = spots, allocator, pricing
        self.active, self.ids, self.lock = {}, itertools.count(1), threading.Lock()

    def park(self, vehicle):
        with self.lock:                               # find + occupy must be atomic
            spot = self.allocator.find(self.spots, vehicle.size)
            if spot is None:
                raise RuntimeError("no free spot for this size")
            spot.vehicle = vehicle
            ticket = Ticket(f"T{next(self.ids)}", vehicle, spot, time.time())
            self.active[ticket.id] = ticket
            return ticket

    def unpark(self, ticket_id, exit_time=None):
        with self.lock:
            ticket = self.active.pop(ticket_id, None)
            if ticket is None:
                raise KeyError("unknown or already used ticket")
            ticket.spot.vehicle = None
        return self.pricing.fee(ticket, exit_time or time.time())

spots = [Spot(f"F1-M{i}", 1, Size.MEDIUM) for i in range(1, 4)]
lot = ParkingLot(spots, NearestFirst(), HourlyPricing())
t = lot.park(Vehicle("KA01AB1234", Size.MEDIUM))
print(t.spot.id, lot.unpark(t.id, t.entry + 3.2 * 3600))   # F1-M1 160
```

```cpp
#include <algorithm>
#include <chrono>
#include <cmath>
#include <map>
#include <memory>
#include <mutex>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

enum class Size { SMALL, MEDIUM, LARGE };

struct Vehicle { std::string plate; Size size; };

struct Spot {
    std::string id; int floor; Size size;
    const Vehicle* vehicle = nullptr;
    bool isFree() const { return vehicle == nullptr; }
};

struct Ticket { std::string id; Vehicle vehicle; Spot* spot; double entryHours; };

struct AllocationStrategy {
    virtual Spot* find(std::vector<Spot>& spots, Size size) = 0;
    virtual ~AllocationStrategy() = default;
};
struct NearestFirst : AllocationStrategy {
    Spot* find(std::vector<Spot>& spots, Size size) override {
        for (auto& s : spots) if (s.isFree() && s.size == size) return &s;
        return nullptr;
    }
};

struct PricingStrategy {
    virtual long fee(const Ticket& t, double exitHours) = 0;
    virtual ~PricingStrategy() = default;
};
struct HourlyPricing : PricingStrategy {
    std::map<Size, long> rate{{Size::SMALL, 20}, {Size::MEDIUM, 40}, {Size::LARGE, 100}};
    long fee(const Ticket& t, double exitHours) override {
        long hours = std::max(1L, (long)std::ceil(exitHours - t.entryHours));
        return hours * rate[t.vehicle.size];
    }
};

class ParkingLot {
    std::vector<Spot> spots;                 // never resized after construction
    std::unique_ptr<AllocationStrategy> allocator;
    std::unique_ptr<PricingStrategy> pricing;
    std::unordered_map<std::string, Ticket> active;
    std::mutex m;
    int nextId = 1;
public:
    ParkingLot(std::vector<Spot> s, std::unique_ptr<AllocationStrategy> a, std::unique_ptr<PricingStrategy> p)
        : spots(std::move(s)), allocator(std::move(a)), pricing(std::move(p)) {}

    Ticket park(const Vehicle& v, double nowHours) {
        std::lock_guard<std::mutex> lock(m);             // find + occupy atomically
        Spot* spot = allocator->find(spots, v.size);
        if (!spot) throw std::runtime_error("no free spot for this size");
        Ticket t{"T" + std::to_string(nextId++), v, spot, nowHours};
        auto it = active.emplace(t.id, t).first;
        spot->vehicle = &it->second.vehicle;
        return t;
    }

    long unpark(const std::string& ticketId, double nowHours) {
        Ticket t;
        {
            std::lock_guard<std::mutex> lock(m);
            auto it = active.find(ticketId);
            if (it == active.end()) throw std::runtime_error("unknown or used ticket");
            t = it->second;
            t.spot->vehicle = nullptr;
            active.erase(it);
        }
        return pricing->fee(t, nowHours);
    }
};
```

```java
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;

enum Size { SMALL, MEDIUM, LARGE }

record Vehicle(String plate, Size size) {}

class Spot {
    final String id; final int floor; final Size size;
    Vehicle vehicle;                                   // guarded by ParkingLot's lock
    Spot(String id, int floor, Size size) { this.id = id; this.floor = floor; this.size = size; }
    boolean isFree() { return vehicle == null; }
}

record Ticket(String id, Vehicle vehicle, Spot spot, Instant entry) {}

interface AllocationStrategy { Optional<Spot> find(List<Spot> spots, Size size); }
class NearestFirst implements AllocationStrategy {
    public Optional<Spot> find(List<Spot> spots, Size size) {
        return spots.stream().filter(s -> s.isFree() && s.size == size).findFirst();
    }
}

interface PricingStrategy { long fee(Ticket t, Instant exit); }
class HourlyPricing implements PricingStrategy {
    private static final Map<Size, Long> RATE = Map.of(Size.SMALL, 20L, Size.MEDIUM, 40L, Size.LARGE, 100L);
    public long fee(Ticket t, Instant exit) {
        long minutes = Duration.between(t.entry(), exit).toMinutes();
        long hours = Math.max(1, (minutes + 59) / 60);           // round up
        return hours * RATE.get(t.vehicle().size());
    }
}

class ParkingLot {
    private final List<Spot> spots;
    private final AllocationStrategy allocator;
    private final PricingStrategy pricing;
    private final Map<String, Ticket> active = new HashMap<>();
    private final AtomicLong ids = new AtomicLong();

    ParkingLot(List<Spot> spots, AllocationStrategy a, PricingStrategy p) {
        this.spots = spots; this.allocator = a; this.pricing = p;
    }

    public synchronized Ticket park(Vehicle v) {               // find + occupy atomically
        Spot spot = allocator.find(spots, v.size())
            .orElseThrow(() -> new IllegalStateException("no free spot for " + v.size()));
        spot.vehicle = v;
        Ticket t = new Ticket("T" + ids.incrementAndGet(), v, spot, Instant.now());
        active.put(t.id(), t);
        return t;
    }

    public long unpark(String ticketId, Instant exit) {
        Ticket t;
        synchronized (this) {
            t = active.remove(ticketId);
            if (t == null) throw new IllegalArgumentException("unknown or used ticket");
            t.spot().vehicle = null;
        }
        return pricing.fee(t, exit);                              // no lock needed
    }
}
```

```javascript
const Size = Object.freeze({ SMALL: "SMALL", MEDIUM: "MEDIUM", LARGE: "LARGE" });

class Spot {
  constructor(id, floor, size) { Object.assign(this, { id, floor, size, vehicle: null }); }
  isFree() { return this.vehicle === null; }
}

const nearestFirst = {
  find: (spots, size) => spots.find((s) => s.isFree() && s.size === size) ?? null,
};

const hourlyPricing = {
  rate: { SMALL: 20, MEDIUM: 40, LARGE: 100 },
  fee(ticket, exitMs) {
    const hours = Math.max(1, Math.ceil((exitMs - ticket.entry) / 3_600_000));
    return hours * this.rate[ticket.vehicle.size];
  },
};

class ParkingLot {
  #active = new Map();
  #nextId = 1;
  constructor(spots, allocator, pricing) { Object.assign(this, { spots, allocator, pricing }); }

  // Node runs this synchronously on one thread, so find + occupy can't interleave.
  // If you add an await between them, you need a lock or a reservation step.
  park(vehicle, now = Date.now()) {
    const spot = this.allocator.find(this.spots, vehicle.size);
    if (!spot) throw new Error("no free spot for this size");
    spot.vehicle = vehicle;
    const ticket = { id: `T${this.#nextId++}`, vehicle, spot, entry: now };
    this.#active.set(ticket.id, ticket);
    return ticket;
  }

  unpark(ticketId, exit = Date.now()) {
    const ticket = this.#active.get(ticketId);
    if (!ticket) throw new Error("unknown or used ticket");
    this.#active.delete(ticketId);
    ticket.spot.vehicle = null;
    return this.pricing.fee(ticket, exit);
  }
}

const lot = new ParkingLot([1, 2, 3].map((i) => new Spot(`F1-M${i}`, 1, Size.MEDIUM)), nearestFirst, hourlyPricing);
const t = lot.park({ plate: "KA01AB1234", size: Size.MEDIUM }, 0);
console.log(t.spot.id, lot.unpark(t.id, 3.2 * 3_600_000)); // F1-M1 160
```

### Why the lock is around find *and* occupy

If two gates call `find` at the same moment, both can see spot F1-M1 free and both assign it. Checking and claiming must happen as one atomic step. A single lock on the lot is simple and correct; at higher scale you could lock per floor, or claim a spot with an atomic compare-and-set on the spot itself and retry on failure.

## Step 6: Extensions interviewers ask

- **"Let a bike use a car spot when bike spots are full."** Change only the allocator: look for the smallest spot whose size is at least the vehicle's size.
- **"Find a spot in O(log n) instead of scanning."** Keep a min-heap (or ordered set) of free spots per size, keyed by distance; `park` pops, `unpark` pushes back.
- **"Add EV charging spots."** Add a spot feature (`hasCharger`) or a new size category, and an allocator that prefers charger spots for EVs. Pricing can add a per-kWh component through a new `PricingStrategy`.
- **"Show a live free-spot display board on each floor."** Make floors publish occupancy changes and let display boards subscribe (Observer).
- **"Different rates on weekends and nights."** A `PricingStrategy` that combines rules, or a chain of pricing rules each adjusting the amount.
- **"Lost ticket."** Look up by licence plate (keep a plate-to-ticket map) and apply a lost-ticket charge.
- **"Persist state across restarts."** Repositories behind interfaces (`TicketRepository`) and a database transaction or row lock when claiming a spot.

## Interview questions

**Q:** Why did you use the strategy pattern for allocation and pricing?

Both are rules the business is likely to change: nearest-first versus floor-balancing, hourly versus flat or weekend pricing. With a strategy interface, each new rule is a new class injected into `ParkingLot`, so tested code doesn't change and rules can be swapped per lot or at run time.

**Q:** How do you stop two entry gates from assigning the same spot?

Make "find a free spot and mark it occupied" a single atomic operation, with one lock around both steps or an atomic compare-and-set on the spot followed by a retry. In a database-backed version, use a transaction that updates the spot only where it is still free (or a row lock) so only one gate wins.

**Q:** Should Vehicle have subclasses like Car, Bike and Truck?

Only if they behave differently. If the only difference is size, an enum field is simpler and avoids a class per type. Introduce subclasses or composition when real behaviour appears, such as EV charging.

**Q:** Should ParkingLot be a singleton?

Generally no. A single instance can be created at startup and injected; a singleton adds global state, complicates tests and breaks when the operator runs several lots.

**Q:** How would you calculate fees for a stay crossing day and night rates?

Split the stay into time segments by rate window and sum each segment's charge, implemented as a new `PricingStrategy`. The ticket keeps entry time, so no other class changes.

**Q:** How would you support multiple lots in a city with a single app?

Add a `ParkingLotRegistry` or service that holds many `ParkingLot` instances by ID and routes requests to the right one; each lot keeps its own floors, strategies and locks.

## Further reading

- [Python docs: threading.Lock](https://docs.python.org/3/library/threading.html#lock-objects)
- [Java tutorial: Synchronized methods](https://docs.oracle.com/javase/tutorial/essential/concurrency/syncmeth.html)
- [Refactoring.Guru: Strategy pattern](https://refactoring.guru/design-patterns/strategy)
