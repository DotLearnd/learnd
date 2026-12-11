---
title: Permutations, combinations and probability
summary: Learn when order matters and when it does not, count arrangements with repeats, blocks and circles, choose committees with conditions, and turn counts into probabilities for dice, cards, coins and bags of balls.
level: intermediate
minutes: 12
---
Counting questions punish guessing. Two formulas that look almost the same, nPr and nCr, give very different answers, and choosing the wrong one is the most common mistake in this topic. The fix is a single question you ask every time: **does the order matter?**

This article builds counting from one principle, then adds arrangements, selections and finally probability, which is just counting twice and dividing. Every rule comes with a worked example of the kind you will see in TCS NQT, Accenture, Cognizant and AMCAT papers.

## The counting principle

If one choice can be made in m ways and a second, independent choice in n ways, both together can be made in **m × n** ways. If you must make one choice **or** the other (not both), there are **m + n** ways.

**Worked example 1.** How many three-digit numbers have all digits different?

```text
Hundreds digit: 1-9 → 9 ways (0 not allowed)
Tens digit: any digit except the one used → 9 ways
Units digit: 8 ways left
9 × 9 × 8 = 648
```

**Worked example 2.** How many three-digit even numbers can be formed from 1, 2, 3, 4, 5 without repeating a digit?

```text
Fill the restricted place first: units must be 2 or 4 → 2 ways
Hundreds: 4 remaining digits, tens: 3 remaining
2 × 4 × 3 = 24
```

> **Tip:** Always fill the place with a restriction first. If you fill the hundreds digit first, you cannot know how many even digits are left for the units place.

## Permutations: order matters

n! (n factorial) = n × (n − 1) × … × 1 counts the ways to arrange n different things in a row. To arrange r of them chosen from n:

```text
nPr = n! / (n - r)!
```

**Worked example 3.** In how many ways can 5 different books stand on a shelf? And 3 of them chosen from the 5?

```text
All 5: 5! = 120
3 of 5 in order: 5P3 = 5 × 4 × 3 = 60
```

### Arrangements with repeated letters

If some items are identical, divide by the factorial of each repeat count.

**Worked example 4.** How many arrangements of the letters of BANANA?

```text
6 letters: A three times, N twice, B once
6! / (3! × 2!) = 720 / 12 = 60
```

### Items that must stay together

Glue the group into one block, arrange the blocks, then arrange inside the block.

**Worked example 5.** In how many arrangements of ORANGE do the vowels stay together?

```text
Vowels O, A, E form one block. Units: [OAE], R, N, G → 4 units → 4! = 24
Inside the block: 3! = 6
Total = 24 × 6 = 144
```

### Circular arrangements

Around a round table, rotations of the same seating are the same arrangement. Fix one person and arrange the rest: **(n − 1)!** For necklaces or garlands, which can also be flipped over, divide by 2 again.

**Worked example 6.** Six people sit around a round table. Number of seatings?

```text
(6 - 1)! = 5! = 120
```

## Combinations: order does not matter

Choosing a team of 3 from 5 people gives the same team whatever order you pick them in. Divide out the orders:

```text
nCr = n! / (r! × (n - r)!)     and nCr = nC(n - r)
```

**Worked example 7.** A committee of 3 men and 2 women is to be formed from 6 men and 5 women. How many ways?

```text
6C3 × 5C2 = 20 × 10 = 200
```

**Worked example 8.** A committee of 4 is chosen from 5 men and 4 women. In how many ways does it include at least one woman?

```text
"At least one" → count everything, subtract the "none" case
All committees: 9C4 = 126
No women (all men): 5C4 = 5
Answer: 126 - 5 = 121
```

**Worked example 9.** Ten people shake hands once with each other. How many handshakes? How many diagonals does a hexagon have?

```text
Handshakes: 10C2 = 45 (a handshake is an unordered pair)
Hexagon: pairs of vertices 6C2 = 15, minus 6 sides → 9 diagonals
```

| Clue in the question | Usually means |
|---|---|
| arrange, order, rank, seat, password, number | Permutation |
| choose, select, team, committee, group, handshake | Combination |
| at least one | Total minus none |
| together | Glue into a block |
| never together | Total minus together |

## Probability: count twice, divide

```text
P(event) = favourable outcomes / total equally likely outcomes
P(not A) = 1 - P(A)
```

Know the standard sample spaces: one coin has 2 outcomes, n coins have 2^n; one die has 6, two dice have 36; a deck has 52 cards in 4 suits of 13, with 12 face cards (J, Q, K of each suit).

**Worked example 10.** Two dice are rolled. Probability that the sum is 7? That it is at least 10?

```text
Sum 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1) → 6/36 = 1/6
Sum ≥ 10: (4,6), (5,5), (6,4), (5,6), (6,5), (6,6) → 6/36 = 1/6
```

**Worked example 11.** One card is drawn. Probability that it is a king or a heart?

```text
Kings 4 + hearts 13 - king of hearts counted twice 1 = 16
P = 16/52 = 4/13
```

This is the addition rule: P(A or B) = P(A) + P(B) − P(A and B).

**Worked example 12.** A bag has 5 red and 3 blue balls. Two are drawn without replacement. Probability both are red?

```text
Ways to pick 2 red: 5C2 = 10.  Ways to pick any 2: 8C2 = 28
P = 10/28 = 5/14
Same by multiplying: 5/8 × 4/7 = 20/56 = 5/14 ✓
```

**Worked example 13.** Three coins are tossed. Probability of at least one head?

```text
P(no heads) = 1/8 → P(at least one head) = 1 - 1/8 = 7/8
```

### Independent events

If two events do not affect each other, P(A and B) = P(A) × P(B).

**Worked example 14.** A hits a target with probability 0.6 and B with probability 0.5, independently. Both shoot once. Probability that the target is hit?

```text
P(missed by both) = 0.4 × 0.5 = 0.2
P(hit) = 1 - 0.2 = 0.8
```

> **Common mistake:** Adding 0.6 + 0.5 = 1.1. A probability can never exceed 1. Whenever you see "at least one", go through the complement.

## A checklist for every counting question

1. Does order matter? Permutation if yes, combination if no.
2. Are there identical items? Divide by their factorials.
3. Is there a restriction? Fill the restricted place first, or count the opposite and subtract.
4. For probability, make sure the total counts equally likely outcomes, and use the same method (ordered or unordered) for the top and the bottom.

## Interview questions

**Q:** What is the difference between a permutation and a combination?

A permutation counts ordered arrangements and a combination counts unordered selections. Picking a captain and vice-captain from 10 is 10P2 = 90, because the roles differ; picking two players for a team is 10C2 = 45.

**Q:** Why is a circular arrangement (n − 1)! and not n!?

Rotating everyone one seat to the left gives the same circular order, and each order has n rotations. Dividing n! by n gives (n − 1)!, which is the same as fixing one person's seat.

**Q:** How do you count arrangements where two people must never sit together?

Count all arrangements, then subtract the ones where they sit together (glue them into one block and multiply by 2 for their internal order).

**Q:** Why do we often use "1 minus" in probability?

"At least one" covers many cases, while its opposite, "none", is a single case. Computing the single case and subtracting from 1 is faster and less error-prone.

**Q:** Are drawing with and without replacement the same?

No. Without replacement the second draw depends on the first, so the probabilities change (5/8 then 4/7 in a bag of 5 red and 3 blue). With replacement each draw is independent and the probability stays 5/8.

## Further reading

- [Permutation (Wikipedia)](https://en.wikipedia.org/wiki/Permutation)
- [Combination (Wikipedia)](https://en.wikipedia.org/wiki/Combination)
- [Statistics and probability (Khan Academy)](https://www.khanacademy.org/math/statistics-probability)
