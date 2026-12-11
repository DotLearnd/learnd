---
title: Logical reasoning for online assessments
summary: A method for each reasoning type that shows up in company tests, covering number and letter series, coding-decoding, blood relations, direction sense, seating arrangements, syllogisms and data sufficiency, with worked puzzles.
level: intermediate
minutes: 14
---
The reasoning section rewards method more than talent. Each question type has a small number of patterns, and once you know them you stop staring at the screen. The danger is the opposite of the quant section: here the arithmetic is easy, but one careless reading (left versus right, "some" versus "all") costs the mark.

This article gives you a short method for each type that TCS NQT, Infosys, Wipro, Cognizant and Accenture tests use, and works at least one problem for each. Draw as you read. Nearly every reasoning question is easier on paper than in your head.

## Number series

Try these checks in order, stopping at the first that fits:

1. Differences between terms (and differences of differences).
2. Multiply-then-add patterns such as ×2 + 1.
3. Squares, cubes, primes, or n(n + 1), each possibly ±1.
4. Two series interleaved (look at odd and even positions separately).

**Worked example 1.** 2, 6, 12, 20, 30, ?

```text
Differences: 4, 6, 8, 10 → next difference 12 → 42
(Also n(n + 1): 1×2, 2×3, 3×4, 4×5, 5×6, 6×7 = 42)
```

**Worked example 2.** 3, 7, 15, 31, 63, ?

```text
Each term = previous × 2 + 1 → 63 × 2 + 1 = 127
```

**Worked example 3.** 4, 9, 7, 12, 10, 15, ?

```text
Alternating +5, -2: 4→9→7→12→10→15→13
```

**Worked example 4.** Find the wrong term: 1, 8, 27, 64, 124, 216.

```text
Cubes: 1³, 2³, 3³, 4³, 5³ = 125, 6³ → 124 is wrong
```

## Letter series and coding-decoding

Convert letters to positions. Two memory aids make this instant:

- **EJOTY**: E = 5, J = 10, O = 15, T = 20, Y = 25. Count from the nearest anchor.
- **Opposite letters** add up to 27: A↔Z, B↔Y, C↔X, M↔N.

**Worked example 5.** A, C, F, J, O, ?

```text
Positions 1, 3, 6, 10, 15 → differences +2, +3, +4, +5 → next +6 → 21 = U
```

**Worked example 6.** If COME is written DPNF, how is GONE written?

```text
Each letter moves +1: C→D, O→P, M→N, E→F
GONE → HPOF
```

**Worked example 7.** If MONKEY is coded XDJMNL, how is TIGER coded?

```text
Find the rule: M→L, O→N, N→M, K→J, E→D, Y→X (each letter -1)
gives LNMJDX, which written backwards is XDJMNL ✓
TIGER: -1 each → SHFDQ, reversed → QDFHS
```

> **Tip:** When a code looks random, check three things: a fixed shift, the opposite letter, and whether the result is reversed. Most coding questions use one or two of these.

## Blood relations

Draw a family tree. Use a fixed notation: + for male, − for female, a horizontal line for siblings or spouses, a vertical line for parent to child. Never assume a gender the question does not give.

**Worked example 8.** Pointing to a man, Riya, a woman, says: "His mother is the only daughter of my mother." How is Riya related to the man?

```text
"The only daughter of my mother" - Riya is a woman, so this is Riya herself.
So the man's mother is Riya. Riya is his mother.
```

**Worked example 9.** A is B's brother. C is A's father. D is C's sister. E is D's mother. How is B related to E?

```text
E (mother of D and of C, since D is C's sister)
├── C (A's father) ── children: A (male), B (gender not given)
└── D
E is the grandmother of A and B → B is E's grandchild
```

The question never says whether B is male or female, so "grandson" or "granddaughter" would be a guess. If the options include "grandchild" or "cannot be determined", that is the point of the question.

## Direction sense

Draw the compass first: north up, east right. Track the walker's position as coordinates. "Turn right" depends on the direction the walker currently faces, so update the facing direction after every turn.

**Worked example 10.** A person walks 6 km north, turns right and walks 4 km, then turns right again and walks 9 km. How far and in which direction is the person from the start?

```flow
title: Tracking a walk on a grid
Start (0, 0) -> P (0, 6): 6 km north
P (0, 6) -> Q (4, 6): turn right, 4 km east
Q (4, 6) -> End (4, -3): turn right, 9 km south
note: The end point is 4 km east and 3 km south of the start.
```

```text
Distance = √(4² + 3²) = 5 km, direction south-east
```

**Shadow questions.** In the morning the sun is in the east, so shadows fall to the west; in the evening shadows fall to the east. If, in the morning, your shadow falls to your right, west is on your right, so you are facing south.

## Seating arrangement

Draw the empty seats first, place the definite clues (fixed positions, ends, middle) before the relative ones, and note "not" clues on the side.

**Linear, facing north.** Left and right are the reader's left and right.

**Worked example 11.** Five friends P, Q, R, S, T sit in a row facing north. R is in the middle. T is second to the left of R. P sits at one end. Q is not next to T. Find the order.

```text
Seats 1 2 3 4 5 (left to right)
R in the middle → seat 3
T second to the left of R → seat 1
P at an end, seat 1 taken → seat 5
Q not next to T → not seat 2 → Q in 4, S in 2
Order: T S R Q P
```

**Circular, facing the centre.** Here is the rule people forget: when everyone faces the centre, a person's **left is the clockwise direction** and their right is anticlockwise. If they face outwards, it flips.

**Worked example 12.** Six people A to F sit around a round table facing the centre. A is opposite D. B is immediately to A's left. E is immediately to D's right. F is not next to A. Who is immediately to D's left?

```text
Number seats 0-5 clockwise. A = 0, D = 3 (opposite).
B immediately left of A → clockwise → seat 1
E immediately right of D → anticlockwise → seat 2
Seats 4 and 5 remain; seat 5 is next to A, so F = 4, C = 5
D's left (clockwise from seat 3) is seat 4 → F
```

## Syllogisms

You get statements, assumed true even if absurd, and must say which conclusions **must** follow. Draw the smallest possible Venn diagram that satisfies the statements, then try to draw one that breaks each conclusion. If you can break it, it does not follow.

Rules worth memorising:

- "All A are B" gives "Some B are A", but not "All B are A".
- "Some A are B" means at least one, possibly all.
- "No A is B" gives "No B is A".
- Two "some" statements together never give a definite conclusion.

**Worked example 13.** All cats are animals. Some animals are dogs. Conclusions: I. Some cats are dogs. II. Some animals are cats.

```text
I: you can draw the cats circle inside animals but away from dogs → does not follow
II: all cats are animals, so some animals are cats → follows
Answer: only II follows
```

**Worked example 14.** No A is B. All B are C. Does "Some C are not A" follow?

```text
Every B is a C, and no B is an A. So those C that are B are not A.
Yes, "Some C are not A" follows.
```

**Either-or case.** When two conclusions have the same subject and predicate and one must be true ("Some pens are erasers" and "No pen is an eraser"), and neither follows by itself, the answer is "either I or II follows".

## Data sufficiency

You do not solve the problem; you decide whether the statements give **enough** information. The usual answer choices are: I alone is sufficient; II alone is sufficient; either alone is sufficient; both together are needed; even both together are not sufficient. The exact wording and order vary by test, so read them once at the start.

Method: test I alone, then II alone, then both together only if neither worked alone.

**Worked example 15.** What is x? I: x² = 9. II: x > 0.

```text
I alone: x = 3 or -3 → not sufficient
II alone: any positive number → not sufficient
Together: x = 3 → both together are needed
```

**Worked example 16.** Is the integer n even? I: 3n is even. II: n + 4 is odd.

```text
I: 3 is odd, so 3n is even only if n is even → answers "yes" → sufficient
II: n + 4 odd → n odd → answers "no" → sufficient
Either statement alone is sufficient
```

> **Common mistake:** Thinking a statement is insufficient because it gives the answer "no". A definite "no" is still a sufficient answer.

## Interview questions

**Q:** How do you approach a number series you cannot crack in 30 seconds?

Check differences, then second differences, then multiply-and-add patterns, then squares and cubes, then interleaved series. If none fits within about a minute, mark it and move on; reasoning sections reward coverage.

**Q:** In a circular seating where everyone faces the centre, which way is "left"?

Clockwise. Picture yourself at the bottom of the table facing up: your left hand points to the seat that comes next going clockwise. If people face outwards, left becomes anticlockwise.

**Q:** Why do two "some" premises never give a definite conclusion?

"Some A are B" and "Some B are C" can be drawn with the A-part of B and the C-part of B not overlapping, and also with them overlapping. Since both pictures satisfy the statements, no conclusion about A and C must hold.

**Q:** What is the trap in blood-relation questions?

Assuming genders from names or roles not stated. Draw the tree with only the given genders, and keep "child", "sibling" or "grandchild" when the gender is unknown.

**Q:** In data sufficiency, do you need to find the actual answer?

No. You only need to know whether a unique answer can be found. Stopping as soon as you know saves time for the rest of the section.

## Further reading

- [Syllogism (Wikipedia)](https://en.wikipedia.org/wiki/Syllogism)
- [Venn diagram (Wikipedia)](https://en.wikipedia.org/wiki/Venn_diagram)
- [Cardinal direction (Wikipedia)](https://en.wikipedia.org/wiki/Cardinal_direction)
