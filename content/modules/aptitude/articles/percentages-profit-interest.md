---
title: Percentages, profit and loss, simple and compound interest
summary: One idea, the multiplier, solves percentage change, discounts, profit and loss and compound interest. Learn it with fraction equivalents and a dozen worked problems.
level: beginner
minutes: 12
---
Percentages are the backbone of the quantitative section. Profit and loss is percentages applied to buying and selling. Interest is percentages applied over time. Data interpretation is percentages applied to tables. If you get fast at percentages, every one of those topics speeds up together.

This article teaches one idea, the **multiplier**, and then applies it everywhere. By the end you should be able to do a successive-discount or compound-interest question in your head.

## Step one: memorise the fraction table

Exams pick numbers that turn into neat fractions. Knowing these by heart saves a division each time.

| Percent | Fraction | Percent | Fraction |
|---|---|---|---|
| 50% | 1/2 | 12.5% | 1/8 |
| 33.33% | 1/3 | 11.11% | 1/9 |
| 25% | 1/4 | 9.09% | 1/11 |
| 20% | 1/5 | 8.33% | 1/12 |
| 16.67% | 1/6 | 6.25% | 1/16 |
| 14.28% | 1/7 | 37.5% | 3/8 |

So "37.5% of 640" is 3/8 of 640 = 240, done mentally.

## The multiplier idea

An increase of r% multiplies a value by (1 + r/100). A decrease of r% multiplies it by (1 − r/100). A rise of 20% is "× 1.2"; a fall of 15% is "× 0.85". Successive changes simply multiply.

**Worked example 1.** A price rises 20%, then falls 20%. Net change?

```text
1.2 × 0.8 = 0.96 → a 4% fall
```

People expect "no change". The second 20% is taken on a bigger base, so it removes more than the first added.

### The a + b + ab/100 shortcut

For two successive changes of a% and b% (use negative numbers for falls), the net change is a + b + ab/100.

**Worked example 2.** A rectangle's length rises 20% and its breadth falls 10%. Change in area?

```text
20 + (-10) + (20 × -10)/100 = 10 - 2 = +8%
```

### "More than" is not the mirror of "less than"

If A is r% more than B, then B is less than A by r/(100 + r) × 100%.

**Worked example 3.** A's salary is 25% more than B's. By what percent is B's salary less than A's?

```text
25 / 125 × 100 = 20%
```

The same logic answers price-and-consumption questions. If a price rises r%, consumption must fall r/(100 + r) × 100% to keep spending the same.

**Worked example 4.** Sugar becomes 25% dearer. By how much must a family cut consumption to keep its sugar bill unchanged?

```text
25 / 125 × 100 = 20%
```

**Worked example 5.** A town of 10,000 people grows 10% a year. Population after 2 years?

```text
10000 × 1.1 × 1.1 = 12,100
```

## Profit and loss

Vocabulary first:

- **CP** (cost price) is what the seller paid. **SP** (selling price) is what the buyer pays.
- Profit or loss percent is always on **CP**, unless the question says otherwise.
- **MP** (marked price, list price) is the price on the tag. A **discount** is always on MP.

So SP = CP × (1 + profit%/100) and SP = MP × (1 − discount%/100). Chain them and you have the whole topic.

```flow
title: From cost price to selling price
Cost price -> Marked price: mark up by m%
Marked price -> Selling price: give d% discount
Cost price -> Selling price: profit% = net multiplier minus 1
note: Multiply (1 + m/100) by (1 - d/100) to get the profit multiplier directly.
```

**Worked example 6.** A shopkeeper marks goods 40% above cost and gives a 10% discount. Profit percent?

```text
1.4 × 0.9 = 1.26 → 26% profit
```

**Worked example 7.** Successive discounts of 20% and 10% equal what single discount?

```text
0.8 × 0.9 = 0.72 → single discount of 28% (not 30%)
```

**Worked example 8.** Two articles are sold at ₹990 each. One gives a 10% profit, the other a 10% loss. Overall?

```text
CP1 = 990 / 1.1 = 900,   CP2 = 990 / 0.9 = 1100
Total CP = 2000, total SP = 1980 → loss of 20 = 1%
Shortcut: same SP, same x% gain and loss → always a loss of x²/100 % = 1%
```

**Worked example 9.** A dishonest trader claims to sell at cost price but uses a 900 g weight for 1 kg. Gain percent?

```text
The trader gives 900 g and charges for 1000 g.
Gain = 100 / 900 × 100 = 11.11%
```

The denominator is what is actually given (900), not what is claimed (1000).

**Worked example 10.** The profit made by selling 12 pens equals the selling price of 3 pens. Profit percent?

```text
SP(12) - CP(12) = SP(3) → CP(12) = SP(9)
So 9 pens' SP = 12 pens' CP → profit = (12 - 9)/9 × 100 = 33.33%
```

> **Common mistake:** Taking profit percent on the selling price. Unless the question says "profit on selling price", divide by CP.

## Simple interest

Simple interest is paid only on the original principal:

```text
SI = P × R × T / 100       Amount = P + SI
```

**Worked example 11.** SI on ₹8,000 at 6% a year for 3 years.

```text
8000 × 6 × 3 / 100 = ₹1,440
```

**Worked example 12.** A sum doubles in 8 years at simple interest. Rate?

```text
Interest = P in 8 years → P × R × 8 / 100 = P → R = 12.5%
```

## Compound interest

Compound interest adds each year's interest to the principal, so next year's interest is earned on a bigger base. It is the multiplier idea again:

```text
Amount = P × (1 + R/100)^n       CI = Amount - P
```

If interest is compounded half-yearly, halve the rate and double the number of periods. Quarterly: rate ÷ 4, periods × 4.

**Worked example 13.** CI on ₹10,000 at 10% for 2 years, compounded yearly. Compare with SI.

```text
Amount = 10000 × 1.1 × 1.1 = 12,100 → CI = 2,100
SI = 10000 × 10 × 2 / 100 = 2,000
Difference = 100
```

**Worked example 14.** CI on ₹20,000 at 10% a year for 1 year, compounded half-yearly.

```text
Rate per half-year = 5%, periods = 2
20000 × 1.05 × 1.05 = 22,050 → CI = ₹2,050
```

### CI minus SI shortcuts

These two formulas appear in almost every bank and services paper:

```text
2 years: CI - SI = P × (R/100)²
3 years: CI - SI = P × (R/100)² × (3 + R/100)
```

**Worked example 15.** Difference between CI and SI on ₹8,000 at 5% for 3 years.

```text
8000 × 0.0025 × 3.05 = ₹61
Check: CI = 8000 × 1.157625 - 8000 = 1261, SI = 1200, difference 61 ✓
```

> **Tip:** For 2 or 3 years at a round rate, build CI year by year instead of using powers. At 10%: year 1 interest 1000 on 10,000, year 2 interest 1100, year 3 interest 1210. Total CI for 3 years = 3310.

## How to attack these questions in the exam

1. Turn every percentage into a multiplier or a fraction from the table.
2. For chains (mark-up then discount, rise then fall, year after year), multiply the multipliers.
3. Check which base the question uses: profit on CP, discount on MP, "more than" on the smaller value.
4. When stuck, assume a convenient starting value such as 100 and work forward.

## Interview questions

**Q:** Why is a 20% rise followed by a 20% fall a net loss?

Because the fall is applied to the raised value. 1.2 × 0.8 = 0.96, so the final value is 4% lower than the start. In general, equal percentage rise and fall always give a net loss of x²/100 %.

**Q:** Is a 30% discount the same as successive discounts of 20% and 10%?

No. Successive discounts multiply: 0.8 × 0.9 = 0.72, which is a single discount of 28%. The second discount is taken on an already reduced price.

**Q:** What changes when interest is compounded half-yearly instead of yearly?

You use half the annual rate per period and twice as many periods. The amount is slightly higher than with yearly compounding because interest starts earning interest sooner.

**Q:** A trader sells at cost price but gives 950 g for every kilogram. What is the gain?

The trader gains 50 g on every 950 g given, so the gain is 50/950 × 100 ≈ 5.26%. The base is the weight actually given, not the weight claimed.

**Q:** How do you find the principal if you know the 2-year difference between CI and SI?

Use CI − SI = P × (R/100)². For example, a difference of ₹25 at 5% gives P = 25 / 0.0025 = ₹10,000.

## Further reading

- [Percentage (Wikipedia)](https://en.wikipedia.org/wiki/Percentage)
- [Compound interest (Wikipedia)](https://en.wikipedia.org/wiki/Compound_interest)
- [Interest (Wikipedia)](https://en.wikipedia.org/wiki/Interest)
