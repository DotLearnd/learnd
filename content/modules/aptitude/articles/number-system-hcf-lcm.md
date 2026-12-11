---
title: Number system, HCF, LCM, divisibility and remainders
summary: The number tricks behind a third of every aptitude paper, with divisibility rules, the HCF/LCM toolkit, unit digits, remainders of big powers and trailing zeros, each shown on worked problems.
level: beginner
minutes: 13
---
Number system questions look scary because the numbers are big. They are rarely hard. Almost every one of them falls to a small set of rules: a divisibility test, an HCF or LCM, a repeating cycle of unit digits, or a remainder you can shrink before you multiply. After this article you will be able to solve the common TCS NQT, AMCAT and Infosys number questions in under a minute each, without long division.

Keep a pen ready. Every rule below comes with a worked example; try each one before reading the solution.

## Divisibility rules you must know cold

| Divisor | Test |
|---|---|
| 2 | Last digit is even |
| 3 | Sum of digits divisible by 3 |
| 4 | Last two digits divisible by 4 |
| 5 | Last digit 0 or 5 |
| 6 | Divisible by both 2 and 3 |
| 8 | Last three digits divisible by 8 |
| 9 | Sum of digits divisible by 9 |
| 11 | Alternating sum of digits (from the right) is 0 or a multiple of 11 |
| 12, 15, 18, 72… | Split into co-prime factors and test each: 72 = 8 × 9 |

The last row matters most. To test for 72 you test 8 and 9, because 8 and 9 share no factor. You cannot test 72 with 4 and 18, because 4 and 18 share a 2.

**Worked example 1.** Is 918,027 divisible by 11?

```text
Digits from the right: 7, 2, 0, 8, 1, 9
Alternating sum: 7 - 2 + 0 - 8 + 1 - 9 = -11
-11 is a multiple of 11, so yes. (918027 = 11 × 83457)
```

**Worked example 2.** The number 5a24 is divisible by 9. Find a.

```text
Sum of digits = 5 + a + 2 + 4 = 11 + a
The next multiple of 9 above 11 is 18, so a = 7.  (5724 = 9 × 636)
```

> **Tip:** When an option-based question asks "which of these is divisible by 88", test 8 and 11 on each option. You will usually eliminate three options in seconds.

## HCF and LCM

The **HCF** (highest common factor, also called GCD) is the biggest number that divides all the given numbers. The **LCM** (least common multiple) is the smallest number that all of them divide.

With prime factorisation:

- HCF = product of common primes, each to its **lowest** power.
- LCM = product of all primes, each to its **highest** power.

**Worked example 3.** LCM of 12, 18 and 30.

```text
12 = 2² × 3
18 = 2 × 3²
30 = 2 × 3 × 5
LCM = 2² × 3² × 5 = 180
HCF = 2 × 3 = 6
```

For large numbers, factorising is slow. Use Euclid's method: keep replacing the bigger number by its remainder when divided by the smaller.

**Worked example 4.** HCF of 1071 and 462.

```text
1071 = 2 × 462 + 147
 462 = 3 × 147 + 21
 147 = 7 × 21 + 0      → HCF = 21
```

### The product rule

For **two** numbers, HCF × LCM = first number × second number. It does not hold for three numbers.

**Worked example 5.** The HCF of two numbers is 12 and their LCM is 360. One number is 72. Find the other.

```text
Other = (12 × 360) / 72 = 60
Check: HCF(72, 60) = 12, LCM(72, 60) = 360 ✓
```

### HCF and LCM of fractions

HCF of fractions = HCF of numerators ÷ LCM of denominators. LCM of fractions = LCM of numerators ÷ HCF of denominators. Example: LCM of 2/3 and 4/9 = LCM(2, 4) / HCF(3, 9) = 4/3.

## The four classic HCF/LCM word problems

Most exam questions are one of four shapes. Learn to recognise the shape, and the method follows.

| Question says | Use |
|---|---|
| "Largest number that divides… leaving remainders r1, r2" | HCF of (each number − its remainder) |
| "Largest number that divides… leaving the **same** remainder" | HCF of the **differences** |
| "Smallest number that, divided by a, b, c, leaves remainder r each time" | LCM + r |
| "Bells ring / lights flash / runners meet together again" | LCM of the intervals |

**Worked example 6.** Find the largest number that divides 1657 and 2037 leaving remainders 6 and 5.

```text
1657 - 6 = 1651,  2037 - 5 = 2032
HCF(1651, 2032) = 127    (1651 = 13 × 127, 2032 = 16 × 127)
```

**Worked example 7.** Find the largest number that divides 43, 91 and 183 leaving the same remainder.

```text
Differences: 91 - 43 = 48, 183 - 91 = 92, 183 - 43 = 140
HCF(48, 92, 140) = 4
Check: 43, 91 and 183 all leave remainder 3 when divided by 4 ✓
```

Why differences? If two numbers leave the same remainder when divided by d, their difference leaves remainder 0, so d divides the difference.

**Worked example 8.** Find the smallest number that leaves remainders 4, 7 and 10 when divided by 6, 9 and 12.

```text
Each remainder is 2 less than its divisor (6-4 = 9-7 = 12-10 = 2).
So the number is 2 short of a common multiple: LCM(6, 9, 12) - 2 = 36 - 2 = 34
Check: 34 = 5×6 + 4 = 3×9 + 7 = 2×12 + 10 ✓
```

**Worked example 9.** Three bells ring at intervals of 9, 12 and 15 minutes. They ring together at 8:00 a.m. When do they next ring together?

```text
LCM(9, 12, 15) = 180 minutes = 3 hours → 11:00 a.m.
```

## Unit digits and cyclicity

The last digit of a power repeats in a cycle of length at most 4.

| Last digit | Cycle | Length |
|---|---|---|
| 0, 1, 5, 6 | always itself | 1 |
| 4 | 4, 6 | 2 |
| 9 | 9, 1 | 2 |
| 2 | 2, 4, 8, 6 | 4 |
| 3 | 3, 9, 7, 1 | 4 |
| 7 | 7, 9, 3, 1 | 4 |
| 8 | 8, 4, 2, 6 | 4 |

Method: divide the power by 4 and look at the remainder. Remainder 1, 2, 3 picks that position in the cycle; remainder 0 picks the **last** position.

**Worked example 10.** Unit digit of 7^95.

```text
95 ÷ 4 leaves remainder 3 → third item of (7, 9, 3, 1) = 3
```

For a product, find each unit digit and multiply only those.

## Remainders of large expressions

Two facts do most of the work:

1. The remainder of a product equals the remainder of the product of the remainders.
2. Negative remainders are allowed and often simpler: 29 leaves remainder −1 when divided by 6.

**Worked example 11.** Remainder when 17 × 23 × 29 is divided by 6.

```text
17, 23 and 29 each leave remainder 5, which is -1 (mod 6).
(-1) × (-1) × (-1) = -1, and -1 + 6 = 5
Answer: 5   (17 × 23 × 29 = 11339 = 6 × 1889 + 5 ✓)
```

**Worked example 12.** Remainder when 2^100 is divided by 7.

```text
Look for a power of 2 that leaves remainder 1: 2³ = 8 = 7 + 1.
2^100 = (2³)^33 × 2 → remainder = 1^33 × 2 = 2
```

This "find a power that leaves 1 (or −1)" move solves most remainder-of-power questions.

## Trailing zeros of a factorial

A trailing zero needs a factor 10 = 2 × 5. A factorial has far more 2s than 5s, so count the 5s:

```text
zeros in n! = n/5 + n/25 + n/125 + …   (whole-number parts only)
```

**Worked example 13.** Trailing zeros in 100! and in 250!.

```text
100!: 100/5 = 20, 100/25 = 4            → 24
250!: 250/5 = 50, 250/25 = 10, 250/125 = 2 → 62
```

## Number of factors

If N = p^a × q^b × r^c (primes), the number of factors is (a + 1)(b + 1)(c + 1).

**Worked example 14.** How many factors does 360 have?

```text
360 = 2³ × 3² × 5¹ → (3 + 1)(2 + 1)(1 + 1) = 24
```

> **Common mistake:** Forgetting that 1 and the number itself are counted. The formula already includes them, so do not add 2.

## A 60-second plan for number questions

1. Read the last line first: is it asking for an HCF, LCM, remainder, unit digit or count?
2. Match it to one of the shapes above.
3. Check your answer against an option by direct division when time allows. A wrong answer usually costs negative marks in AMCAT-style tests; check the test's own instructions.

## Interview questions

**Q:** Why does the "same remainder" problem use the HCF of the differences?

If a and b both leave remainder r when divided by d, then a − b leaves remainder 0, so d divides a − b. The largest such d is the HCF of all the pairwise differences.

**Q:** Does HCF × LCM = product of the numbers work for three numbers?

No. It holds only for two numbers. For 2, 4 and 8, the HCF is 2 and the LCM is 8, so HCF × LCM = 16, while the product is 64.

**Q:** How would you find the remainder of 3^50 divided by 8 without a calculator?

Find a power of 3 that leaves remainder 1 when divided by 8: 3² = 9 does. Then 3^50 = (3²)^25 leaves remainder 1^25 = 1.

**Q:** Why do we count 5s and not 2s for trailing zeros?

Every trailing zero needs one 2 and one 5. In n! the 2s are far more plentiful than the 5s, so the number of 5s limits how many 10s you can make.

**Q:** How do you test divisibility by 36?

Split 36 into co-prime factors 4 and 9, then check that the last two digits are divisible by 4 and the digit sum is divisible by 9. Using 6 × 6 would be wrong because 6 and 6 are not co-prime.

## Further reading

- [Greatest common divisor (Wikipedia)](https://en.wikipedia.org/wiki/Greatest_common_divisor)
- [Least common multiple (Wikipedia)](https://en.wikipedia.org/wiki/Least_common_multiple)
- [Divisibility rule (Wikipedia)](https://en.wikipedia.org/wiki/Divisibility_rule)
- [Modular arithmetic (Wikipedia)](https://en.wikipedia.org/wiki/Modular_arithmetic)
