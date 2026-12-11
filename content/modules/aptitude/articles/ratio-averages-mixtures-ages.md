---
title: Ratio and proportion, averages, mixtures and alligation, ages
summary: Four topics that share one skill, turning words into parts. Learn ratio chaining, partnership, the deviation method for averages, the alligation cross and the replacement formula, with fully worked problems.
level: beginner
minutes: 12
---
Ratios, averages, mixtures and ages look like four topics. They are really one skill: describing quantities as **parts** instead of absolute numbers, and only converting to real numbers at the end. Once you think in parts, most of these questions become two lines of working.

By the end of this article you will be able to combine ratios, split profits between partners, find a missing value from an average without adding everything, solve any two-ingredient mixture with the alligation cross, and set up age problems so the algebra stays tiny.

## Ratio and proportion

A ratio a : b says "for every a of the first, there are b of the second". Multiply or divide both sides by the same number and the ratio is unchanged, so 6 : 9 = 2 : 3.

### Chaining two ratios

When you know A : B and B : C, make the B values equal.

**Worked example 1.** A : B = 2 : 3 and B : C = 4 : 5. Find A : B : C.

```text
B is 3 in the first ratio and 4 in the second. LCM(3, 4) = 12.
A : B = 2 : 3 = 8 : 12
B : C = 4 : 5 = 12 : 15
A : B : C = 8 : 12 : 15
```

### Dividing an amount in a ratio

Add the parts, find the value of one part, then multiply.

**Worked example 2.** Divide ₹1,540 among A, B and C in the ratio 2 : 4 : 5.

```text
Total parts = 11, one part = 1540 / 11 = 140
A = 280, B = 560, C = 700  (sum 1540 ✓)
```

### Partnership

Profit is shared in the ratio of **capital × time**.

**Worked example 3.** A invests ₹50,000 for 12 months. B invests ₹40,000 for 9 months. The profit is ₹16,000. Share each?

```text
A : B = 50000 × 12 : 40000 × 9 = 600000 : 360000 = 5 : 3
A = 16000 × 5/8 = 10,000,  B = 6,000
```

> **Tip:** "B joined after 4 months" in a 12-month year means B's money worked for 8 months. Read joining and leaving dates carefully; that is where most partnership marks are lost.

### Proportion vocabulary

If a : b = c : d, then a × d = b × c. The **fourth proportional** to a, b, c is d = bc/a. The **mean proportional** of a and b is √(ab); for 4 and 9 it is 6.

## Averages

Average = sum ÷ count. The useful form is the reverse: **sum = average × count**. Most average questions are solved by comparing two sums.

**Worked example 4.** The average of 5 numbers is 24. One number is removed and the average of the rest is 22. Which number was removed?

```text
Sum before = 5 × 24 = 120, sum after = 4 × 22 = 88
Removed number = 120 - 88 = 32
```

**Worked example 5.** The average age of 30 students is 15. When the teacher's age is included, the average rises by 1. Teacher's age?

```text
Sum with teacher = 31 × 16 = 496, without = 30 × 15 = 450
Teacher = 496 - 450 = 46
```

**Worked example 6.** A batsman averages 32 after 10 innings. How many runs are needed in the 11th to raise the average to 34?

```text
Needed total = 11 × 34 = 374, current total = 10 × 32 = 320
Runs needed = 54
```

### The deviation method

To average numbers that sit close together, guess a value, average the deviations, and correct.

**Worked example 7.** Average of 47, 52, 49, 55 and 57.

```text
Assume 50. Deviations: -3, +2, -1, +5, +7 → total +10
Average deviation = 10 / 5 = 2 → average = 52
```

**Worked example 8.** The average weight of 8 people rises by 2.5 kg when a new person replaces one who weighs 65 kg. New person's weight?

```text
Total rises by 8 × 2.5 = 20 kg, so the new person is 65 + 20 = 85 kg
```

## Mixtures and alligation

Alligation answers one question fast: **in what ratio must two ingredients be mixed to reach a target average?** Write the cheaper value, the dearer value and the mean, then cross-subtract.

```flow
title: The alligation cross
Cheaper price c -> Mean price m: m minus c
Dearer price d -> Mean price m: d minus m
Mean price m -> Ratio: cheaper to dearer = (d - m) to (m - c)
note: Each ingredient's share is the distance of the OTHER one from the mean.
```

**Worked example 9.** Rice at ₹40/kg is mixed with rice at ₹55/kg to get a mixture worth ₹45/kg. Ratio?

```text
Cheaper : dearer = (55 - 45) : (45 - 40) = 10 : 5 = 2 : 1
Check: (2 × 40 + 1 × 55) / 3 = 135 / 3 = 45 ✓
```

The same cross works for any weighted average: two classes with average marks, two speeds over time, two solutions of different strength.

**Worked example 10.** A 60-litre mixture has milk and water in the ratio 2 : 1. How much water must be added to make the ratio 1 : 2?

```text
Milk = 40 L, water = 20 L. Milk does not change.
For milk : water = 1 : 2, water must be 80 L → add 60 L
```

The trick is to hold the quantity that does not change (here, milk) fixed.

### Repeated replacement

When x litres are removed from V litres and replaced with water, n times over, the pure liquid left is:

```text
Final = Initial × (1 - x/V)^n
```

**Worked example 11.** A 40-litre can holds pure milk. 4 litres are taken out and replaced with water, three times. Milk left?

```text
40 × (1 - 4/40)³ = 40 × 0.9³ = 40 × 0.729 = 29.16 L
```

## Ages

Age questions become easy when you remember one thing: **the age difference between two people never changes**. Use one unknown, write each person's age now, and shift both by the same number of years.

**Worked example 12.** The ratio of A's and B's ages is 4 : 5. In 6 years it will be 5 : 6. Present ages?

```text
Now: 4x and 5x. In 6 years: (4x + 6) / (5x + 6) = 5/6
24x + 36 = 25x + 30 → x = 6
A = 24, B = 30
```

**Worked example 13.** A father is three times as old as his son. In 15 years he will be twice as old. Present ages?

```text
Son = s, father = 3s
3s + 15 = 2(s + 15) → s = 15
Son 15, father 45
```

> **Common mistake:** Adding years to only one person. If the question jumps 6 years ahead, every person in it is 6 years older.

## Interview questions

**Q:** How do you combine A : B = 3 : 4 and B : C = 6 : 7?

Make B equal in both ratios. LCM of 4 and 6 is 12, so A : B = 9 : 12 and B : C = 12 : 14, giving A : B : C = 9 : 12 : 14.

**Q:** In a partnership, why does time matter as much as money?

Profit is earned by money that is at work. ₹10,000 invested for 12 months does twice the work of ₹10,000 for 6 months, so shares are split by capital × time.

**Q:** Explain the alligation rule in one sentence.

To reach a mean m from a cheaper value c and a dearer value d, mix them in the ratio (d − m) : (m − c), because each ingredient's share is the other ingredient's distance from the mean.

**Q:** Why is the replacement formula a power and not a simple subtraction?

Each time you remove liquid, you remove some water that was added earlier, not just milk. The fraction of milk falls by the same factor (1 − x/V) each round, so it compounds like interest in reverse.

**Q:** A group's average rises by 3 when a 40 kg person is replaced in a group of 10. What do you know?

The total rose by 10 × 3 = 30 kg, so the new person weighs 40 + 30 = 70 kg. You never need the individual weights.

## Further reading

- [Ratio (Wikipedia)](https://en.wikipedia.org/wiki/Ratio)
- [Alligation (Wikipedia)](https://en.wikipedia.org/wiki/Alligation)
- [Weighted arithmetic mean (Wikipedia)](https://en.wikipedia.org/wiki/Weighted_arithmetic_mean)
