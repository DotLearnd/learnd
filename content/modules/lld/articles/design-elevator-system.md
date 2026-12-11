---
title: Design an elevator system
summary: Model a multi-elevator building with hall and car calls, a dispatcher that assigns calls through a strategy, the LOOK scheduling algorithm, elevator states, and the extension questions interviewers ask.
level: advanced
minutes: 16
---
The elevator question tests something the parking lot doesn't: **behaviour over time**. Elevators move, change direction, open doors, and must decide which request to serve next. Interviewers want to see a clean split between *which elevator* answers a call (dispatching) and *in what order* one elevator serves its stops (scheduling), plus a sensible state model. After this article you can design both and write a small simulation that actually runs.

## Step 1: Clarify requirements

Questions and the answers we'll assume:

- *How many elevators and floors?* M elevators, N floors (say 4 elevators, 20 floors).
- *What kinds of requests?* **Hall calls**: someone on floor 7 presses Up or Down. **Car calls**: someone inside presses a floor button.
- *Do we choose the elevator for a hall call?* Yes, a central dispatcher assigns each hall call to one elevator.
- *Capacity, weight limits?* Mention them, treat as an extension.
- *Emergency or maintenance mode?* An elevator can be taken out of service; it then accepts no new calls.
- *Goal?* Reasonable waiting time; no request should wait forever (no starvation).

**Functional:** accept hall and car calls; assign hall calls; move elevators floor by floor; stop at requested floors; open and close doors; report each elevator's floor and direction.

**Non-functional:** the assignment rule should be swappable; calls can arrive at any time from many panels (thread safety in a real system).

## Step 2: Entities

| Entity | Responsibility |
|---|---|
| `Direction` | Enum: UP, DOWN, IDLE |
| `Request` | Floor and (for hall calls) direction |
| `Elevator` | Current floor, direction, state, pending stops; moves one step at a time |
| `ElevatorState` | IDLE, MOVING, DOORS_OPEN, MAINTENANCE (enum or State pattern) |
| `DispatchStrategy` | Interface: choose an elevator for a hall call |
| `ElevatorController` (dispatcher) | Receives calls, asks the strategy, forwards stops, drives the clock |
| `HallPanel` / `CarPanel` | Buttons; send requests to the controller |
| `Display` | Shows floor and direction (observer of an elevator) |

Relationships: `ElevatorController` ◆— `Elevator` (owns the cars), controller ⇢ `DispatchStrategy` (injected), `Display` observes `Elevator`.

## Step 3: Scheduling one elevator

Before code, decide how one elevator orders its stops. This is a disk-scheduling problem in disguise, and naming the algorithms impresses interviewers.

| Algorithm | Rule | Problem |
|---|---|---|
| FCFS | Serve requests in arrival order | Zig-zags across the building; very slow |
| SSTF (shortest seek first) | Always go to the nearest stop | Far floors can starve if nearby calls keep coming |
| SCAN ("elevator algorithm") | Sweep in one direction to the end, then reverse | Travels to the top floor even with no request there |
| LOOK | Sweep in one direction until no stops remain ahead, then reverse | The usual practical choice |

We'll use **LOOK**. Keep two sets per elevator: stops above the current floor and stops below. While going up, serve the "above" set in increasing order; when it is empty, turn around and serve the "below" set in decreasing order. A new request lands in the right set based on where it is relative to the car *now*, so a request just behind the car waits for the return sweep instead of causing a U-turn. Every stop is reached within at most two sweeps, so nothing starves.

## Step 4: Dispatching hall calls

For a hall call at floor F going in direction D, a common cost function:

- An idle elevator: cost = distance to F.
- An elevator already moving towards F in direction D (F is "on the way"): cost = distance to F.
- Otherwise (moving away, or opposite direction): cost = distance + a large penalty, so it's chosen only if nothing better exists.

This rule lives in a `DispatchStrategy`. Other strategies (zoning: elevators 1-2 serve floors 0-10, 3-4 serve 11-20; or minimise energy at night) are new classes.

```seq
title: A hall call on floor 3, then a car call to floor 9
actors: Passenger, Hall panel, Controller, Strategy, Elevator A
Passenger -> Hall panel: press UP on floor 3
Hall panel -> Controller: hallCall(3, UP)
Controller -> Strategy: pick(elevators, 3, UP)
Strategy --> Controller: Elevator A (idle at floor 0, cost 3)
Controller -> Elevator A: addStop(3)
Elevator A -> Elevator A: tick: 0 to 1 to 2 to 3, open doors
note: Stops above the car go into the up set; LOOK serves them in increasing order.
Passenger -> Elevator A: press 9 (car call)
Elevator A -> Elevator A: addStop(9), close doors, move up
Elevator A --> Passenger: arrive at 9, doors open
```

## Step 5: Key code

A small, runnable simulation: an `Elevator` with LOOK scheduling, a cost-based dispatch strategy, and a controller whose `tick()` advances time by one floor. Door timing is simplified to "stop at the floor".

```python
from enum import Enum

class Dir(Enum):
    UP = 1; DOWN = -1; IDLE = 0

class Elevator:
    def __init__(self, eid, floor=0):
        self.id, self.floor, self.dir = eid, floor, Dir.IDLE
        self.up, self.down = set(), set()        # pending stops above / below
        self.in_service = True

    def add_stop(self, f):
        if f > self.floor: self.up.add(f)
        elif f < self.floor: self.down.add(f)

    def step(self):
        """Move one floor using LOOK. Return the floor if the car stops there."""
        if self.dir != Dir.DOWN and self.up: self.dir = Dir.UP
        elif self.down: self.dir = Dir.DOWN
        elif self.up: self.dir = Dir.UP
        else:
            self.dir = Dir.IDLE
            return None
        self.floor += self.dir.value
        stops = self.up if self.dir == Dir.UP else self.down
        if self.floor in stops:
            stops.discard(self.floor)
            return self.floor
        return None

class NearestOnTheWay:                           # DispatchStrategy
    PENALTY = 1000
    def pick(self, elevators, floor, direction):
        def cost(e):
            d = abs(e.floor - floor)
            on_way = (e.dir == Dir.UP and direction == Dir.UP and floor >= e.floor) or \
                     (e.dir == Dir.DOWN and direction == Dir.DOWN and floor <= e.floor)
            return d if e.dir == Dir.IDLE or on_way else d + self.PENALTY
        return min((e for e in elevators if e.in_service), key=cost)

class Controller:
    def __init__(self, elevators, strategy):
        self.elevators, self.strategy = elevators, strategy
    def hall_call(self, floor, direction):
        e = self.strategy.pick(self.elevators, floor, direction)
        e.add_stop(floor)
        return e.id
    def car_call(self, eid, floor):
        self.elevators[eid].add_stop(floor)
    def tick(self):
        return [(e.id, s) for e in self.elevators if (s := e.step()) is not None]

c = Controller([Elevator(0, 0), Elevator(1, 15)], NearestOnTheWay())
print("assigned", c.hall_call(3, Dir.UP))       # assigned 0
for t in range(3): print(t, c.tick())            # car 0 stops at 3 on the third tick
c.car_call(0, 9)
for t in range(6): print(t, c.tick())            # car 0 stops at 9 on the sixth tick
```

```cpp
#include <climits>
#include <cstdlib>
#include <iostream>
#include <set>
#include <utility>
#include <vector>

enum class Dir { UP = 1, DOWN = -1, IDLE = 0 };

struct Elevator {
    int id, floor; Dir dir = Dir::IDLE; bool inService = true;
    std::set<int> up, down;                         // pending stops above / below
    Elevator(int id, int floor) : id(id), floor(floor) {}

    void addStop(int f) { if (f > floor) up.insert(f); else if (f < floor) down.insert(f); }

    int step() {                                    // returns floor stopped at, or -1
        if (dir != Dir::DOWN && !up.empty()) dir = Dir::UP;
        else if (!down.empty()) dir = Dir::DOWN;
        else if (!up.empty()) dir = Dir::UP;
        else { dir = Dir::IDLE; return -1; }
        floor += static_cast<int>(dir);
        auto& stops = dir == Dir::UP ? up : down;
        if (stops.erase(floor)) return floor;
        return -1;
    }
};

struct DispatchStrategy {
    virtual Elevator& pick(std::vector<Elevator>& es, int floor, Dir d) = 0;
    virtual ~DispatchStrategy() = default;
};

struct NearestOnTheWay : DispatchStrategy {
    Elevator& pick(std::vector<Elevator>& es, int floor, Dir d) override {
        Elevator* best = nullptr; int bestCost = INT_MAX;
        for (auto& e : es) {
            if (!e.inService) continue;
            int dist = std::abs(e.floor - floor);
            bool onWay = (e.dir == Dir::UP && d == Dir::UP && floor >= e.floor) ||
                         (e.dir == Dir::DOWN && d == Dir::DOWN && floor <= e.floor);
            int cost = (e.dir == Dir::IDLE || onWay) ? dist : dist + 1000;
            if (cost < bestCost) { bestCost = cost; best = &e; }
        }
        return *best;                               // assumes at least one in service
    }
};

class Controller {
    std::vector<Elevator> es; DispatchStrategy& strategy;
public:
    Controller(std::vector<Elevator> e, DispatchStrategy& s) : es(std::move(e)), strategy(s) {}
    int hallCall(int floor, Dir d) { auto& e = strategy.pick(es, floor, d); e.addStop(floor); return e.id; }
    void carCall(int id, int floor) { es[id].addStop(floor); }
    void tick() {
        for (auto& e : es) { int s = e.step(); if (s >= 0) std::cout << "car " << e.id << " stops at " << s << "\n"; }
    }
};

int main() {
    NearestOnTheWay strategy;
    Controller c({Elevator(0, 0), Elevator(1, 15)}, strategy);
    std::cout << "assigned " << c.hallCall(3, Dir::UP) << "\n";
    for (int t = 0; t < 3; ++t) c.tick();
    c.carCall(0, 9);
    for (int t = 0; t < 6; ++t) c.tick();
}
```

```java
import java.util.*;

enum Dir { UP(1), DOWN(-1), IDLE(0); final int step; Dir(int s) { step = s; } }

class Elevator {
    final int id; int floor; Dir dir = Dir.IDLE; boolean inService = true;
    final TreeSet<Integer> up = new TreeSet<>(), down = new TreeSet<>();
    Elevator(int id, int floor) { this.id = id; this.floor = floor; }

    synchronized void addStop(int f) { if (f > floor) up.add(f); else if (f < floor) down.add(f); }

    synchronized Integer step() {                     // floor stopped at, or null
        if (dir != Dir.DOWN && !up.isEmpty()) dir = Dir.UP;
        else if (!down.isEmpty()) dir = Dir.DOWN;
        else if (!up.isEmpty()) dir = Dir.UP;
        else { dir = Dir.IDLE; return null; }
        floor += dir.step;
        return (dir == Dir.UP ? up : down).remove(floor) ? floor : null;
    }
}

interface DispatchStrategy { Elevator pick(List<Elevator> es, int floor, Dir d); }

class NearestOnTheWay implements DispatchStrategy {
    public Elevator pick(List<Elevator> es, int floor, Dir d) {
        return es.stream().filter(e -> e.inService).min(Comparator.comparingInt(e -> {
            int dist = Math.abs(e.floor - floor);
            boolean onWay = (e.dir == Dir.UP && d == Dir.UP && floor >= e.floor)
                         || (e.dir == Dir.DOWN && d == Dir.DOWN && floor <= e.floor);
            return (e.dir == Dir.IDLE || onWay) ? dist : dist + 1000;
        })).orElseThrow(() -> new IllegalStateException("no elevator in service"));
    }
}

class Controller {
    private final List<Elevator> es; private final DispatchStrategy strategy;
    Controller(List<Elevator> es, DispatchStrategy s) { this.es = es; this.strategy = s; }
    int hallCall(int floor, Dir d) { Elevator e = strategy.pick(es, floor, d); e.addStop(floor); return e.id; }
    void carCall(int id, int floor) { es.get(id).addStop(floor); }
    void tick() {
        for (Elevator e : es) { Integer s = e.step(); if (s != null) System.out.println("car " + e.id + " stops at " + s); }
    }

    public static void main(String[] args) {
        Controller c = new Controller(List.of(new Elevator(0, 0), new Elevator(1, 15)), new NearestOnTheWay());
        System.out.println("assigned " + c.hallCall(3, Dir.UP));
        for (int t = 0; t < 3; t++) c.tick();
        c.carCall(0, 9);
        for (int t = 0; t < 6; t++) c.tick();
    }
}
```

```javascript
const Dir = Object.freeze({ UP: 1, DOWN: -1, IDLE: 0 });

class Elevator {
  constructor(id, floor = 0) {
    Object.assign(this, { id, floor, dir: Dir.IDLE, inService: true, up: new Set(), down: new Set() });
  }
  addStop(f) { if (f > this.floor) this.up.add(f); else if (f < this.floor) this.down.add(f); }
  step() {                                   // floor stopped at, or null
    if (this.dir !== Dir.DOWN && this.up.size) this.dir = Dir.UP;
    else if (this.down.size) this.dir = Dir.DOWN;
    else if (this.up.size) this.dir = Dir.UP;
    else { this.dir = Dir.IDLE; return null; }
    this.floor += this.dir;
    const stops = this.dir === Dir.UP ? this.up : this.down;
    return stops.delete(this.floor) ? this.floor : null;
  }
}

const nearestOnTheWay = {
  pick(elevators, floor, d) {
    const cost = (e) => {
      const dist = Math.abs(e.floor - floor);
      const onWay = (e.dir === Dir.UP && d === Dir.UP && floor >= e.floor) ||
                    (e.dir === Dir.DOWN && d === Dir.DOWN && floor <= e.floor);
      return e.dir === Dir.IDLE || onWay ? dist : dist + 1000;
    };
    return elevators.filter((e) => e.inService).reduce((a, b) => (cost(b) < cost(a) ? b : a));
  },
};

class Controller {
  constructor(elevators, strategy) { Object.assign(this, { elevators, strategy }); }
  hallCall(floor, d) { const e = this.strategy.pick(this.elevators, floor, d); e.addStop(floor); return e.id; }
  carCall(id, floor) { this.elevators[id].addStop(floor); }
  tick() {
    for (const e of this.elevators) { const s = e.step(); if (s !== null) console.log(`car ${e.id} stops at ${s}`); }
  }
}

const c = new Controller([new Elevator(0, 0), new Elevator(1, 15)], nearestOnTheWay);
console.log("assigned", c.hallCall(3, Dir.UP));
for (let t = 0; t < 3; t++) c.tick();
c.carCall(0, 9);
for (let t = 0; t < 6; t++) c.tick();
```

In a real controller, panels call `hallCall` from different threads while a timer calls `tick`, so the stop sets must be guarded (the Java version marks the elevator methods `synchronized`; in C++ you would add a mutex per elevator).

## Step 6: Elevator states

Direction alone is not enough. Doors must not open while moving, and a car in maintenance must refuse calls. Model states explicitly:

| State | Accepts calls? | Can move? | Next states |
|---|---|---|---|
| IDLE | Yes | Yes, when a stop exists | MOVING, DOORS_OPEN, MAINTENANCE |
| MOVING | Yes | Yes | DOORS_OPEN (on arriving at a stop) |
| DOORS_OPEN | Yes | No | IDLE or MOVING (after a timeout, if the door sensor is clear) |
| MAINTENANCE | No | No | IDLE (when restored) |

With a handful of states an enum plus a transition check is fine. If each state's behaviour grows (door-hold timers, fire-service mode that ignores hall calls and returns to the lobby), move each state into its own class with the **State pattern**, as shown in the vending machine article.

> **Tip:** Say out loud that dispatching (which car) and scheduling (stop order within a car) are separate decisions with separate classes. It is the single most useful sentence in this round.

## Interview questions

These are the follow-ups and extensions interviewers usually ask after the core design.

**Q:** Why LOOK instead of always going to the nearest requested floor?

Nearest-first (SSTF) can starve a far floor if nearby requests keep arriving. LOOK keeps sweeping in one direction until no stops remain ahead, then reverses, so every stop is served within at most two sweeps, while avoiding SCAN's wasted trips to the end of the shaft.

**Q:** How would you add zoning or rush-hour modes?

Add new `DispatchStrategy` implementations, such as a zone strategy that only considers elevators assigned to the caller's floor range, or a morning-peak strategy that sends idle cars back to the lobby. The controller can switch strategies by time of day without other changes.

**Q:** How do you handle capacity limits?

Track load per elevator from a weight sensor. When full, the car skips hall-call stops (but still serves car calls for people inside), and the dispatcher treats a full car's cost as very high so another car takes the hall call.

**Q:** What happens if an elevator goes into maintenance with pending stops?

Its state becomes MAINTENANCE, the dispatcher stops considering it, and its pending hall calls are reassigned to other elevators. Car calls are cleared after passengers are let out at the nearest floor.

**Q:** How do displays on each floor learn about elevator positions?

Each elevator acts as an observable subject and notifies subscribed displays when its floor, direction or state changes. Adding a mobile app view later is just another observer.

**Q:** How would you make the controller thread-safe?

Requests arrive concurrently from many panels while a timer drives movement. Guard each elevator's stops and state with its own lock (or confine all mutation to one controller thread fed by a queue of events), and make dispatch read a consistent snapshot of elevator positions.

## Further reading

- [Wikipedia: Elevator algorithm (SCAN)](https://en.wikipedia.org/wiki/Elevator_algorithm)
- [Wikipedia: LOOK algorithm](https://en.wikipedia.org/wiki/LOOK_algorithm)
- [Refactoring.Guru: State pattern](https://refactoring.guru/design-patterns/state)
