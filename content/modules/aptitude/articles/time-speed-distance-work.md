---
title: Time, speed and distance, time and work, pipes and cisterns
summary: Trains, boats, relative speed, average speed, work done together and pipes filling a tank, all solved with two ideas, relative speed and total work as an LCM, across many worked problems.
level: intermediate
minutes: 12
---
Speed questions and work questions are the same question in different clothes. In both, something happens at a **rate**, for some **time**, to produce an **amount** (distance or work). Distance = speed × time; work = efficiency × time. If you can set up one, you can set up the other.

This article gives you the conversions and formulas, then two big shortcuts: **relative speed** for anything that moves towards or away from something else, and **total work = LCM** for anything done by several people or pipes. Every formula comes with a worked problem of the kind TCS NQT, AMCAT and company OAs use.

## The basics of speed

```text
Distance = Speed × Time
km/h → m/s: multiply by 5/18     (72 km/h = 20 m/s)
m/s → km/h: multiply by 18/5     (15 m/s = 54 km/h)
```

When the distance is fixed, speed and time are **inversely** proportional. If speed becomes 4/5 of usual, time becomes 5/4 of usual.

**Worked example 1.** Walking at 4/5 of the usual speed, a person reaches 10 minutes late. Usual time?

```text
New time = 5/4 × usual → the extra 1/4 of usual time = 10 min
Usual time = 40 minutes
```

### Average speed is not the average of speeds

Average speed = total distance ÷ total time. For two **equal distances** at speeds x and y, it is 2xy/(x + y).

**Worked example 2.** A car goes from A to B at 40 km/h and returns at 60 km/h. Average speed?

```text
2 × 40 × 60 / (40 + 60) = 4800 / 100 = 48 km/h  (not 50)
```

The car spends longer at the slower speed, so the average leans towards 40.

## Relative speed

When two objects move, look at the gap between them.

- **Opposite directions** (towards or away from each other): the gap changes at the **sum** of speeds.
- **Same direction**: the gap changes at the **difference** of speeds.

```flow
title: Picking the relative speed
Read the question -> Same direction?: yes
Same direction? -> Use difference: speeds subtract
Read the question -> Opposite directions?: yes
Opposite directions? -> Use sum: speeds add
Use difference -> Time = gap / relative speed
Use sum -> Time = gap / relative speed
note: For trains, the gap to close is the total length that must pass.
```

**Worked example 3.** Two cars start 300 km apart and drive towards each other at 40 km/h and 60 km/h. When and where do they meet?

```text
Relative speed = 100 km/h → they meet after 300 / 100 = 3 hours
The slower car covers 40 × 3 = 120 km, so they meet 120 km from its starting point
```

## Trains

A train has length, so "crossing" means the whole train passes the object. The distance to cover is:

| Train crosses | Distance |
|---|---|
| A pole, a person standing still | Length of the train |
| A platform or bridge | Train length + platform length |
| Another train | Sum of both lengths |

**Worked example 4.** A 240 m train at 54 km/h crosses a pole. Time?

```text
54 km/h = 15 m/s → 240 / 15 = 16 s
```

**Worked example 5.** A 300 m train at 72 km/h crosses a 200 m platform. Time?

```text
Distance = 300 + 200 = 500 m, speed = 20 m/s → 25 s
```

**Worked example 6.** Trains of 150 m and 100 m run at 50 km/h and 40 km/h. How long do they take to cross each other in opposite directions, and in the same direction?

```text
Total length = 250 m
Opposite: 50 + 40 = 90 km/h = 25 m/s → 250 / 25 = 10 s
Same:     50 - 40 = 10 km/h = 25/9 m/s → 250 ÷ 25/9 = 90 s
```

## Boats and streams

Let b be the boat's speed in still water and s the stream's speed.

```text
Downstream speed D = b + s      Upstream speed U = b - s
b = (D + U) / 2                 s = (D - U) / 2
```

**Worked example 7.** A boat covers 36 km downstream in 2 hours and 24 km upstream in 2 hours. Find b and s.

```text
D = 18 km/h, U = 12 km/h
b = (18 + 12)/2 = 15 km/h,  s = (18 - 12)/2 = 3 km/h
```

> **Common mistake:** Adding the stream speed upstream. Upstream the river pushes against you, so subtract.

## Time and work: the LCM method

Fractions such as 1/12 + 1/18 are slow and error-prone. Instead, **assume the total work is the LCM of the given times**. Then each person's daily output is a whole number.

**Worked example 8.** A does a job in 12 days and B in 18 days. Together?

```text
Total work = LCM(12, 18) = 36 units
A = 36/12 = 3 units/day, B = 36/18 = 2 units/day
Together = 5 units/day → 36 / 5 = 7.2 days
```

**Worked example 9.** A and B together finish in 10 days. A alone takes 15 days. How long does B take alone?

```text
Total = LCM(10, 15) = 30 units
A + B = 3/day, A = 2/day → B = 1/day → 30 days
```

**Worked example 10.** A can finish a job in 20 days and B in 30 days. They work together for 6 days, then A leaves. How long does the whole job take?

```text
Total = 60 units; A = 3/day, B = 2/day
6 days together = 6 × 5 = 30 units → 30 units left
B alone: 30 / 2 = 15 more days → total 6 + 15 = 21 days
```

### Man-days

When the team size, days and hours change, the total effort stays fixed:

```text
M1 × D1 × H1 / W1 = M2 × D2 × H2 / W2
(men, days, hours per day, work)
```

**Worked example 11.** 12 men finish a job in 18 days working 8 hours a day. How many days will 16 men take working 9 hours a day?

```text
12 × 18 × 8 = 16 × D × 9 → 1728 = 144 D → D = 12 days
```

## Pipes and cisterns

A pipe that fills is a worker; a pipe that empties (or a leak) is a worker with **negative** output. The LCM method works unchanged.

**Worked example 12.** Pipe A fills a tank in 20 minutes, pipe B in 30 minutes, and pipe C empties it in 15 minutes. All three are opened together. Time to fill?

```text
Tank = LCM(20, 30, 15) = 60 units
A = +3, B = +2, C = -4 per minute → net +1 per minute
Time = 60 minutes
```

**Worked example 13.** A pipe fills a tank in 6 hours. Because of a leak it takes 8 hours. How long would the leak take to empty a full tank?

```text
Tank = 24 units. Pipe = 4/hour, pipe with leak = 3/hour
Leak = 1 unit/hour → 24 hours
```

> **Tip:** Write rates in units per hour next to each name before you start. Most mistakes in these questions are sign mistakes, and a list of +3, +2, −4 makes them visible.

## Interview questions

**Q:** Why is the average speed for a round trip at 40 and 60 km/h not 50 km/h?

Average speed is total distance over total time. You spend more time at 40 km/h than at 60 km/h, so the slower speed carries more weight. For equal distances the answer is 2xy/(x + y) = 48 km/h.

**Q:** What distance does a train cover when it crosses a bridge?

Its own length plus the bridge's length, because the front must travel across the bridge and then the rear must clear it.

**Q:** Why assume total work equals the LCM of the times?

It makes every worker's rate a whole number, so you add and subtract integers instead of fractions. The answer does not depend on the size you assume for the work.

**Q:** How do you handle a leak in a pipes question?

Treat the leak as a pipe with negative rate. If a pipe fills at +4 units per hour and the tank fills at +3 with the leak, the leak empties at 1 unit per hour.

**Q:** A boat's downstream speed is 20 km/h and upstream speed is 12 km/h. What is the stream's speed?

Half the difference: (20 − 12)/2 = 4 km/h. The boat's speed in still water is half the sum, 16 km/h.

## Further reading

- [Speed (Wikipedia)](https://en.wikipedia.org/wiki/Speed)
- [Relative velocity (Wikipedia)](https://en.wikipedia.org/wiki/Relative_velocity)
- [Harmonic mean (Wikipedia)](https://en.wikipedia.org/wiki/Harmonic_mean)
