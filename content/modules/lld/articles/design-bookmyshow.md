---
title: Design BookMyShow (movie ticket booking)
summary: Design a movie ticket booking system with theatres, shows and seats, and solve the real problem in this question: holding seats for a few minutes and making sure two people can never book the same seat.
level: advanced
minutes: 18
---
"Design BookMyShow" looks like a modelling exercise (movies, theatres, shows, seats), but the interviewer is waiting for one moment: **two users tap the same seat at the same time. What happens?** After this article you can model the domain cleanly, design the seat-hold flow with expiry, and explain three ways to make booking safe under concurrency, in memory and in a database.

## Step 1: Clarify requirements

- *What can a user do?* Pick a city, browse movies, pick a show (theatre, screen, time), see the seat map, choose seats, pay, get a booking.
- *Seat categories and prices?* Yes: for example Recliner, Premium, Regular, with prices that can vary by show (weekend, morning).
- *How long are seats held during payment?* A temporary **hold**, for example 10 minutes. If payment doesn't complete, the seats are released.
- *Max seats per booking?* Say 10.
- *Cancellation?* An extension.
- *Out of scope:* the payment gateway internals, user login, recommendation.

**Non-functional:** a seat must **never** be booked twice; a hold must be all-or-nothing (if you choose 4 seats and one is taken, you get none, not 3); holds must expire reliably.

## Step 2: Entities

| Entity | Responsibility |
|---|---|
| `Movie` | Title, language, duration, certificate |
| `City` → `Theatre` → `Screen` | Where shows happen; a screen has a fixed layout of `Seat`s |
| `Seat` | Physical seat: row, number, category (layout, not per show) |
| `Show` | A movie on a screen at a start time |
| `ShowSeat` | A seat *for one show*: status AVAILABLE / HELD / BOOKED, who holds it, hold expiry, price |
| `Booking` | User, show, show seats, amount, status (PENDING, CONFIRMED, EXPIRED, CANCELLED) |
| `Payment` | Amount, method, status, gateway reference |
| `SeatLockProvider` | Interface: hold, release and validate holds (in-memory, Redis or DB implementation) |
| `PricingStrategy` | Price per category for a show (weekday, weekend, dynamic) |
| `BookingService` | `holdSeats`, `confirmBooking`, `expireHolds` |

The most important modelling decision: **`Seat` is not the same as `ShowSeat`**. Seat A7 exists once in the screen's layout, but it is available for the 6 pm show and booked for the 9 pm show. Status belongs to the pair (show, seat).

Relationships: `Theatre` ◆— `Screen` ◆— `Seat`; `Show` — `Movie` and `Show` — `Screen` (association); `Show` ◆— `ShowSeat`; `Booking` — `ShowSeat` (1 to many); `BookingService` ⇢ `SeatLockProvider`, `PricingStrategy`, `PaymentGateway`.

## Step 3: The booking flow and seat holds

A booking has two phases:

1. **Hold.** The user selects seats. In one atomic step, check that every chosen seat is AVAILABLE (or its hold has expired) and mark all of them HELD by this user until `now + 10 minutes`. Create a PENDING booking.
2. **Confirm.** Payment succeeds. Check that the hold still belongs to this user and hasn't expired, mark seats BOOKED and the booking CONFIRMED.

If the user abandons payment, the hold simply expires. A background job (or a lazy check during the next hold attempt) treats expired holds as available again.

```seq
title: Two users race for seat A7
actors: Ravi, Priya, BookingService, SeatLock, Payment
Ravi -> BookingService: holdSeats(show 9pm, [A7, A8])
BookingService -> SeatLock: atomically hold A7, A8 for Ravi
SeatLock --> BookingService: held until 21:10
Priya -> BookingService: holdSeats(show 9pm, [A7])
BookingService -> SeatLock: hold A7 for Priya
SeatLock --> BookingService: rejected, A7 held by another user
BookingService --> Priya: A7 unavailable, pick another seat
Ravi -> Payment: pay 640
Payment --> BookingService: success, booking B1
BookingService -> SeatLock: hold still Ravi's and not expired? mark BOOKED
note: If payment had arrived after 21:10, confirm would fail and the payment would be refunded.
```

## Step 4: Concurrency options

Interviewers want you to compare these, then pick one.

| Approach | How it works | Good for |
|---|---|---|
| In-memory lock per show | `synchronized` / mutex around "check all seats + mark held" for that show | Single server, interview code |
| Database, pessimistic | Transaction with `SELECT ... FOR UPDATE` on the show-seat rows, then update | One database, moderate contention |
| Database, optimistic | Conditional `UPDATE ... WHERE status = 'AVAILABLE'` (or a version column) and check the row count | High read traffic, rare conflicts |
| Distributed lock with TTL | Redis `SET key value NX PX 600000` per show-seat; the TTL is the hold expiry | Many app servers, fast holds |

Whatever the hold mechanism, keep a **final guarantee in the database**: a unique constraint so that the same (show, seat) can appear in only one confirmed booking. Locks reduce conflicts; the constraint makes double booking impossible even if something else goes wrong.

The optimistic version of the hold in SQL is a single statement that only succeeds if every seat was free:

```sql
-- Hold seats 101, 102 for user 42 on show 9001, all or nothing
BEGIN;
UPDATE show_seat
   SET status = 'HELD', held_by = 42, hold_until = now() + interval '10 minutes'
 WHERE show_id = 9001
   AND seat_id IN (101, 102)
   AND (status = 'AVAILABLE' OR (status = 'HELD' AND hold_until < now()));
-- If the row count is not 2, another user got one of the seats: ROLLBACK.
COMMIT;
```

> **Common mistake:** Checking availability in one query and updating in another without a lock or a conditional update. Between the two statements another transaction can grab the seat. This is the same check-then-act race as everywhere else in LLD.

## Step 5: Key code

An in-memory `BookingService` with a lock per show, all-or-nothing holds, lazy expiry and confirmation. Time is passed in as `now` (seconds) to keep the code testable.

```python
import itertools, threading
from enum import Enum

class Status(Enum):
    AVAILABLE = 1; HELD = 2; BOOKED = 3

class ShowSeat:
    def __init__(self, seat_id, price):
        self.seat_id, self.price = seat_id, price
        self.status, self.held_by, self.hold_until = Status.AVAILABLE, None, 0

    def is_free(self, now):
        return self.status == Status.AVAILABLE or (self.status == Status.HELD and self.hold_until <= now)

class Show:
    def __init__(self, show_id, seats):
        self.id, self.seats = show_id, {s.seat_id: s for s in seats}
        self.lock = threading.Lock()             # one lock per show, not one global lock

class BookingService:
    HOLD_SECONDS = 600

    def __init__(self):
        self.bookings, self.ids = {}, itertools.count(1)

    def hold_seats(self, show, user, seat_ids, now):
        with show.lock:
            chosen = [show.seats[s] for s in seat_ids]
            if not all(s.is_free(now) for s in chosen):
                raise RuntimeError("one or more seats are no longer available")
            for s in chosen:                     # all checks passed: hold every seat
                s.status, s.held_by, s.hold_until = Status.HELD, user, now + self.HOLD_SECONDS
        booking_id = f"B{next(self.ids)}"
        self.bookings[booking_id] = {"show": show, "user": user, "seats": seat_ids,
                                     "amount": sum(s.price for s in chosen), "status": "PENDING"}
        return booking_id

    def confirm(self, booking_id, now):          # called after payment succeeds
        b = self.bookings[booking_id]
        show = b["show"]
        with show.lock:
            seats = [show.seats[s] for s in b["seats"]]
            if any(s.status != Status.HELD or s.held_by != b["user"] or s.hold_until <= now for s in seats):
                b["status"] = "EXPIRED"          # trigger a refund outside the lock
                return False
            for s in seats:
                s.status = Status.BOOKED
            b["status"] = "CONFIRMED"
            return True

show = Show("9pm", [ShowSeat(f"A{i}", 320) for i in range(1, 11)])
svc = BookingService()
b1 = svc.hold_seats(show, "ravi", ["A7", "A8"], now=0)
try:
    svc.hold_seats(show, "priya", ["A7"], now=5)
except RuntimeError as e:
    print("priya:", e)
print(svc.confirm(b1, now=120), svc.bookings[b1]["amount"])   # True 640
```

```cpp
#include <iostream>
#include <mutex>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

enum class Status { AVAILABLE, HELD, BOOKED };

struct ShowSeat {
    std::string id; int price;
    Status status = Status::AVAILABLE; std::string heldBy; double holdUntil = 0;
    bool isFree(double now) const {
        return status == Status::AVAILABLE || (status == Status::HELD && holdUntil <= now);
    }
};

struct Show {
    std::string id;
    std::unordered_map<std::string, ShowSeat> seats;
    std::mutex m;                                             // lock per show
};

struct Booking { Show* show; std::string user; std::vector<std::string> seats; int amount; std::string status; };

class BookingService {
    std::unordered_map<std::string, Booking> bookings;
    std::mutex bookingsMutex;
    int nextId = 1;
    static constexpr double HOLD_SECONDS = 600;
public:
    std::string holdSeats(Show& show, const std::string& user, const std::vector<std::string>& ids, double now) {
        int amount = 0;
        {
            std::lock_guard<std::mutex> lock(show.m);
            for (auto& id : ids) if (!show.seats.at(id).isFree(now)) throw std::runtime_error("seat unavailable: " + id);
            for (auto& id : ids) {
                auto& s = show.seats.at(id);
                s.status = Status::HELD; s.heldBy = user; s.holdUntil = now + HOLD_SECONDS;
                amount += s.price;
            }
        }
        std::lock_guard<std::mutex> lock(bookingsMutex);
        std::string bid = "B" + std::to_string(nextId++);
        bookings[bid] = Booking{&show, user, ids, amount, "PENDING"};
        return bid;
    }

    bool confirm(const std::string& bid, double now) {
        Booking* b;
        { std::lock_guard<std::mutex> lock(bookingsMutex); b = &bookings.at(bid); }
        std::lock_guard<std::mutex> lock(b->show->m);
        for (auto& id : b->seats) {
            auto& s = b->show->seats.at(id);
            if (s.status != Status::HELD || s.heldBy != b->user || s.holdUntil <= now) { b->status = "EXPIRED"; return false; }
        }
        for (auto& id : b->seats) b->show->seats.at(id).status = Status::BOOKED;
        b->status = "CONFIRMED";
        return true;
    }
};

int main() {
    Show show; show.id = "9pm";
    for (int i = 1; i <= 10; ++i) show.seats["A" + std::to_string(i)] = ShowSeat{"A" + std::to_string(i), 320};
    BookingService svc;
    auto b1 = svc.holdSeats(show, "ravi", {"A7", "A8"}, 0);
    try { svc.holdSeats(show, "priya", {"A7"}, 5); } catch (const std::exception& e) { std::cout << "priya: " << e.what() << "\n"; }
    std::cout << svc.confirm(b1, 120) << "\n"; // 1
}
```

```java
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

enum Status { AVAILABLE, HELD, BOOKED }

class ShowSeat {
    final String id; final int price;
    Status status = Status.AVAILABLE; String heldBy; double holdUntil;
    ShowSeat(String id, int price) { this.id = id; this.price = price; }
    boolean isFree(double now) { return status == Status.AVAILABLE || (status == Status.HELD && holdUntil <= now); }
}

class Show {
    final String id; final Map<String, ShowSeat> seats = new HashMap<>();
    Show(String id, List<ShowSeat> list) { this.id = id; list.forEach(s -> seats.put(s.id, s)); }
}

class Booking {
    final Show show; final String user; final List<String> seats; final int amount; volatile String status = "PENDING";
    Booking(Show show, String user, List<String> seats, int amount) { this.show = show; this.user = user; this.seats = seats; this.amount = amount; }
}

class BookingService {
    static final double HOLD_SECONDS = 600;
    private final Map<String, Booking> bookings = new ConcurrentHashMap<>();
    private final AtomicInteger ids = new AtomicInteger();

    String holdSeats(Show show, String user, List<String> seatIds, double now) {
        int amount = 0;
        synchronized (show) {                                  // lock per show
            for (String id : seatIds)
                if (!show.seats.get(id).isFree(now)) throw new IllegalStateException("seat unavailable: " + id);
            for (String id : seatIds) {
                ShowSeat s = show.seats.get(id);
                s.status = Status.HELD; s.heldBy = user; s.holdUntil = now + HOLD_SECONDS;
                amount += s.price;
            }
        }
        String bid = "B" + ids.incrementAndGet();
        bookings.put(bid, new Booking(show, user, List.copyOf(seatIds), amount));
        return bid;
    }

    boolean confirm(String bookingId, double now) {           // after payment succeeds
        Booking b = bookings.get(bookingId);
        synchronized (b.show) {
            for (String id : b.seats) {
                ShowSeat s = b.show.seats.get(id);
                if (s.status != Status.HELD || !b.user.equals(s.heldBy) || s.holdUntil <= now) { b.status = "EXPIRED"; return false; }
            }
            b.seats.forEach(id -> b.show.seats.get(id).status = Status.BOOKED);
            b.status = "CONFIRMED";
            return true;
        }
    }

    public static void main(String[] args) {
        List<ShowSeat> seats = new ArrayList<>();
        for (int i = 1; i <= 10; i++) seats.add(new ShowSeat("A" + i, 320));
        Show show = new Show("9pm", seats);
        BookingService svc = new BookingService();
        String b1 = svc.holdSeats(show, "ravi", List.of("A7", "A8"), 0);
        try { svc.holdSeats(show, "priya", List.of("A7"), 5); }
        catch (IllegalStateException e) { System.out.println("priya: " + e.getMessage()); }
        System.out.println(svc.confirm(b1, 120)); // true
    }
}
```

```javascript
const Status = Object.freeze({ AVAILABLE: "AVAILABLE", HELD: "HELD", BOOKED: "BOOKED" });
const HOLD_SECONDS = 600;

const isFree = (s, now) => s.status === Status.AVAILABLE || (s.status === Status.HELD && s.holdUntil <= now);

class BookingService {
  #bookings = new Map();
  #nextId = 1;

  // Each method is synchronous, so on Node's single thread it cannot interleave with
  // another call. Across servers, the database or Redis must enforce the hold instead.
  holdSeats(show, user, seatIds, now) {
    const chosen = seatIds.map((id) => show.seats.get(id));
    if (!chosen.every((s) => isFree(s, now))) throw new Error("one or more seats are no longer available");
    for (const s of chosen) Object.assign(s, { status: Status.HELD, heldBy: user, holdUntil: now + HOLD_SECONDS });
    const id = `B${this.#nextId++}`;
    this.#bookings.set(id, { show, user, seatIds, amount: chosen.reduce((a, s) => a + s.price, 0), status: "PENDING" });
    return id;
  }

  confirm(bookingId, now) {
    const b = this.#bookings.get(bookingId);
    const seats = b.seatIds.map((id) => b.show.seats.get(id));
    if (seats.some((s) => s.status !== Status.HELD || s.heldBy !== b.user || s.holdUntil <= now)) {
      b.status = "EXPIRED";
      return false;
    }
    seats.forEach((s) => { s.status = Status.BOOKED; });
    b.status = "CONFIRMED";
    return true;
  }
}

const show = { id: "9pm", seats: new Map() };
for (let i = 1; i <= 10; i++) show.seats.set(`A${i}`, { id: `A${i}`, price: 320, status: Status.AVAILABLE });
const svc = new BookingService();
const b1 = svc.holdSeats(show, "ravi", ["A7", "A8"], 0);
try { svc.holdSeats(show, "priya", ["A7"], 5); } catch (e) { console.log("priya:", e.message); }
console.log(svc.confirm(b1, 120)); // true
```

Points to say while walking through the code:

- The check for **all** seats happens before any seat is changed, under the same lock, so a hold is all-or-nothing.
- The lock is **per show**. Bookings for different shows never wait for each other.
- Expiry is **lazy**: a held seat whose `hold_until` has passed counts as free. A periodic job can also reset expired holds and mark their bookings EXPIRED so the seat map looks right.
- `confirm` re-checks the hold. Payment can succeed after the hold expired (slow bank OTP); then the booking fails and the payment must be refunded. Taking payment only while the hold is valid, with a small grace period, reduces this.

## Interview questions

These are the follow-ups and extensions interviewers usually ask after the core design.

**Q:** Why separate Seat and ShowSeat?

A seat's physical position belongs to the screen layout and never changes, but its availability and price differ for every show. Keeping status on `ShowSeat` (the show-seat pair) lets one layout serve thousands of shows without copying it.

**Q:** How do you guarantee a seat is never booked twice across many servers?

Do the hold atomically in a shared store: a conditional update in the database that only changes rows still free, or a Redis `SET NX` with an expiry per show-seat. Back it with a database unique constraint on (show, seat) for confirmed bookings so double booking is impossible even if a lock fails.

**Q:** Pessimistic or optimistic locking for seat booking?

Pessimistic locking (`SELECT ... FOR UPDATE`) is simple and fine when contention is moderate, but holds row locks for the transaction's duration. Optimistic conditional updates take no locks while reading and fail fast on conflict, which suits a popular show where most users are only browsing the seat map. Either way, keep transactions short and never hold a database lock while waiting for payment.

**Q:** How are seat holds released if a user closes the app?

Every hold has an expiry time. Expired holds are treated as free by the next hold attempt (lazy expiry), and a scheduled job or the store's TTL (Redis key expiry) clears them and marks pending bookings expired.

**Q:** How would you add dynamic pricing?

Introduce a `PricingStrategy` that computes the price per category for a show, for example higher on weekend evenings or when occupancy crosses a threshold. The price is fixed on the `ShowSeat` (or the booking) at hold time so the user pays what they saw.

**Q:** How would you notify users when their booking is confirmed or a show is cancelled?

Publish events (BookingConfirmed, ShowCancelled) and let notification handlers for SMS, email and push subscribe, using the observer pattern in-process or a message queue across services. Cancellation also triggers refunds through the payment service.

**Q:** How do you stop one user from holding 200 seats to block a show?

Limit seats per booking and active holds per user, rate-limit hold requests, and keep the hold time short. These rules belong in a validation step of `holdSeats`.

## Further reading

- [PostgreSQL docs: Explicit locking (row-level locks, FOR UPDATE)](https://www.postgresql.org/docs/current/explicit-locking.html)
- [PostgreSQL docs: Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html)
- [Redis docs: SET command (NX and PX options)](https://redis.io/docs/latest/commands/set/)
