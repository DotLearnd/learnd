---
title: Product strategy and estimation - market sizing, competition, go-to-market and pricing
summary: How to size a market top-down and bottom-up with worked Indian examples, analyse competitors, plan a go-to-market launch, and reason about pricing models, unit economics and the trade-offs interviewers probe.
level: intermediate
minutes: 16
---
"How many smartphones are sold in India every year?" "Should we enter the tier-2 market?" "How would you price this?" Strategy and estimation questions test whether you can reason with numbers you do not have, and whether you understand how a product makes money and wins against alternatives. After this article you can build a market-sizing estimate out loud, analyse competitors with more than a SWOT table, outline a go-to-market plan, and discuss pricing and unit economics with confidence.

## Market sizing: the idea

Interviewers do not expect the right number. They want a **clear structure**, **reasonable assumptions stated out loud**, **simple arithmetic done carefully**, and a **sanity check** at the end. This kind of problem is often called a **Fermi estimate**, after the physicist who liked them.

Two directions:

- **Top-down**: start from a big known number (population, households) and narrow it with percentages.
- **Bottom-up**: start from a unit you understand (one customer, one shop, one transaction) and multiply out.

Doing both and comparing is the strongest sanity check.

Three market layers that come up in strategy discussions:

- **TAM (total addressable market)**: total demand if you had 100% of every possible customer.
- **SAM (serviceable available market)**: the part your product and business model can actually reach (your cities, your price band, your channel).
- **SOM (serviceable obtainable market)**: the share you can realistically win in a few years, given competition.

> **Tip:** keep Indian number words straight: 1 lakh = 100,000 and 1 crore = 10 million = 100 lakh. Say "Rs 288 crore, which is about Rs 2.9 billion" when the interviewer might think in millions.

## Worked example 1 (top-down): smartphones sold in India per year

**Clarify**: new phones only, units not value, one year, all price bands.

**Structure**: annual sales = replacement purchases by existing users + first-time buyers.

1. **Smartphone users.** India's population is about 1.45 billion. Industry reports in recent years put smartphone users somewhere around 650 to 750 million. I will assume **650 million**.
2. **Replacement cycle.** Budget phones are often kept a long time or handed down in the family; I will assume an average replacement every **4 years**. That gives 650 / 4, about **160 million** replacements a year.
3. **Not all replacements are new phones.** A meaningful share buy used or refurbished devices; assume **15%**. New-phone replacements: 160 x 0.85, about **136 million**.
4. **First-time buyers.** People moving from feature phones or getting their first phone; assume about **15 million** a year.
5. **Total**: 136 + 15, about **150 million new smartphones a year**.

**Sanity check**: industry trackers such as IDC have reported Indian smartphone shipments of roughly 150 million units a year recently (about 151 million for 2024). The estimate lands close. If it had been 400 million, the right move would be to say "that is more than half the user base replacing a phone every year, which seems too high", and revisit the replacement cycle.

**Sensitivity**: say which assumption matters most. Here it is the replacement cycle: 3 years instead of 4 would add about 50 million.

## Worked example 2 (bottom-up): a two-wheeler servicing app in Pune

**Question:** "We want to launch an app that books doorstep two-wheeler servicing in Pune. How big is the opportunity?"

```flow
title: Sizing a two-wheeler servicing app in Pune
Pune population -> Households: divide by 4 per household
Households -> Two-wheelers: 60% own, 1.5 each
Two-wheelers -> Paid services per year: 2 per vehicle
Paid services per year -> TAM: times Rs 900 average bill
TAM -> SAM: 30% willing to book online, doorstep
SAM -> SOM: 10% share in 3 years
SOM -> Platform revenue: 18% commission
note: Each arrow is one assumption you say out loud. The interviewer can challenge any single step.
```

1. **Population**: Pune's metro area, about **7 million** (assumption).
2. **Households**: at about 4 people each, **1.75 million**.
3. **Two-wheelers**: Pune is a city where two-wheelers are very common. Assume **60%** of households own at least one, and owning households have **1.5** on average: 1.75 million x 0.6 x 1.5, about **1.6 million** two-wheelers.
4. **Paid services**: free services under warranty aside, assume **2 paid services** per vehicle per year: **3.2 million** services.
5. **Average bill**: labour plus oil and small parts, about **Rs 900**.
6. **TAM**: 3.2 million x Rs 900 = Rs 2.88 billion, about **Rs 288 crore** of servicing spend a year.
7. **SAM**: not everyone wants to book online or have servicing at their doorstep; many have a trusted local mechanic. Assume **30%**: about **Rs 86 crore**.
8. **SOM**: with local garages and brand service centres competing, aim for **10%** of SAM in 3 years: about **Rs 8.6 crore** of servicing value a year.
9. **Platform revenue**: if the app takes an **18%** commission from partner mechanics, revenue is about **Rs 1.5 crore** a year.

That last step is the insight most candidates miss: the value flowing through the platform (**GMV**, gross merchandise value) is not the company's revenue. Rs 1.5 crore of annual revenue in one city tells you a lot: to be a large business, this needs many cities, higher-value services (repairs, insurance, resale), or a different model.

## Competitive analysis

"Who are the competitors?" is not only "other apps that do the same thing". For the servicing app:

- **Direct competitors**: other servicing apps or aggregators.
- **Indirect competitors**: authorised brand service centres, the neighbourhood mechanic.
- **Substitutes and non-consumption**: doing basic maintenance yourself, or simply skipping services.

For each, compare on what customers care about, not on feature lists:

| | Servicing app | Brand service centre | Local mechanic |
|---|---|---|---|
| Convenience | High (doorstep) | Low (drop off, queue) | Medium |
| Trust and quality | Unknown at first | High, genuine parts | Varies; personal relationship |
| Price | Medium | Highest | Lowest |
| Warranty compliance | Needs partnerships | Yes | Usually no |

This shows a clear positioning question: can the app win trust fast enough, for example with verified mechanics, transparent price lists, genuine parts and a service guarantee?

Frameworks that help:

- **Porter's five forces**: rivalry among competitors, threat of new entrants, threat of substitutes, bargaining power of buyers, bargaining power of suppliers. For the servicing app, supplier power (good mechanics can leave for a competitor) and low switching costs for customers are the main threats.
- **Moats**: what would make the position defensible over time: network effects (more customers attract more mechanics and vice versa), switching costs, brand, economies of scale, proprietary data (service history per vehicle).
- **SWOT** (strengths, weaknesses, opportunities, threats) is fine as a summary, but on its own it often becomes a list. Always end with "so what we should do is...".

## Go-to-market

A **go-to-market (GTM)** plan answers: who exactly are we launching to first, what do we tell them, how do they hear about us, what does it cost, and how do we know it is working?

1. **Beachhead segment**: start narrow. For the servicing app: office-goers in a few dense Pune neighbourhoods who own scooters less than 5 years old. Winning one segment well beats being average everywhere.
2. **Value proposition and positioning**: a one-line promise that differs from alternatives. "Your scooter serviced at your building while you work, fixed price, genuine parts, 30-day guarantee."
3. **Channels**: where these users already are. In India this often includes WhatsApp, apartment and office community groups, regional-language content and creators, partnerships (housing societies, employers, insurers, dealers), and offline presence. Performance marketing works but gets expensive.
4. **Pricing and offers** for launch (see below).
5. **Launch sequencing**: pilot in one area, fix operations, measure, then expand. A marketplace needs supply (mechanics) ready before demand arrives, or the first experience fails.
6. **Metrics**: customer acquisition cost (CAC), activation (first service booked), repeat rate, on-time and quality ratings, contribution margin per service.

For B2B products, also decide the **sales motion**: self-serve sign-up, inside sales over calls and demos, or field sales for large enterprise accounts. The price of the product usually decides which one you can afford.

## Pricing

Three ways to set a price:

- **Cost-plus**: cost plus a margin. Simple, but ignores what customers would pay.
- **Competitor-based**: anchor to alternatives. Safe, but can start a price war.
- **Value-based**: price on the value delivered to the customer. Hardest to estimate, usually captures the most. A service that saves a shop owner Rs 5,000 a month can charge far more than its cost.

Common models:

| Model | Example | Watch out for |
|---|---|---|
| Freemium | Free tier, paid premium features | Most users never pay; the free tier must create upgrade moments |
| Subscription | Monthly or yearly plans | Churn; needs ongoing value |
| Tiered | Basic, Plus, Pro | Too many tiers confuse; the middle tier is often the target |
| Usage-based | Pay per API call or per GB | Unpredictable bills worry customers |
| Transaction fee / take rate | Commission per order | Partners may route around the platform |
| Advertising | Free for users, paid by advertisers | Needs very large scale |

Strategy choices: **penetration pricing** (low to gain share quickly, harder to raise later) versus **skimming** (high at first for early adopters, then lower).

Indian-market considerations that interviewers appreciate:

- **High price sensitivity**, so small, frequent price points ("sachet pricing") such as daily or weekly passes can unlock users who will not commit to a yearly plan.
- **Regional price differences** between metros and smaller cities.
- **Payments**: UPI is the default for many users, and UPI AutoPay mandates make recurring subscriptions easier than card-based billing used to be.
- **Show the final price** clearly; surprise fees at checkout hurt conversion.

### Unit economics

A pricing discussion is incomplete without unit economics:

- **CAC**: total acquisition spend / new customers.
- **LTV (lifetime value)**: roughly average monthly revenue per user x gross margin / monthly churn. With Rs 200 a month, 60% margin and 5% monthly churn: 200 x 0.6 / 0.05 = Rs 2,400.
- A commonly quoted rule of thumb is that LTV should be around 3 times CAC or more, and CAC should be recovered within about a year. With LTV of Rs 2,400, spending Rs 2,000 to acquire each user would be a problem.

## Interview questions

**Q:** How would you estimate the number of smartphones sold in India each year?

Clarify scope, then estimate smartphone users (say 650 million), divide by an average replacement cycle (say 4 years) for about 160 million, remove used-phone purchases, and add first-time buyers, landing near 150 million. Sanity-check against reported figures and say which assumption the answer is most sensitive to.

**Q:** What is the difference between TAM, SAM and SOM?

TAM is the total demand for the category; SAM is the part your product, geography and business model can actually serve; SOM is the share you can realistically win in a few years. Investors and leaders care most about whether SOM is big enough to build a business on.

**Q:** Why is GMV not the same as revenue?

GMV is the total value of transactions on the platform; revenue is the part the company keeps, such as its commission or fees. A marketplace with Rs 8.6 crore GMV at an 18% take rate earns about Rs 1.5 crore in revenue.

**Q:** How would you analyse competitors for a new product?

Look at direct competitors, indirect alternatives and substitutes, including doing nothing. Compare them on what customers value, such as convenience, trust and price, and identify where the product can win and what moat it can build. Use frameworks such as Porter's five forces, but always end with what we should do.

**Q:** Walk me through a go-to-market plan.

Choose a narrow beachhead segment, write a clear value proposition against alternatives, pick channels where those users already are, set launch pricing, pilot in one area to fix operations, then expand. Track CAC, activation, repeat rate and contribution margin to decide when to scale.

**Q:** How would you price a new subscription product in India?

Start from the value delivered and the alternatives customers have, then test price points. Consider small, frequent plans for price-sensitive users, tiered plans for different needs, and UPI AutoPay for recurring billing. Check unit economics: LTV should comfortably exceed CAC.

**Q:** What is the difference between penetration and skimming pricing?

Penetration pricing starts low to win market share quickly, which can be hard to raise later. Skimming starts high to capture early adopters willing to pay more, then lowers the price to reach wider segments.

## Further reading

- [Fermi problem on Wikipedia](https://en.wikipedia.org/wiki/Fermi_problem)
- [Total addressable market on Wikipedia](https://en.wikipedia.org/wiki/Total_addressable_market)
- [Porter's five forces analysis on Wikipedia](https://en.wikipedia.org/wiki/Porter%27s_five_forces_analysis)
- [Pricing strategies on Wikipedia](https://en.wikipedia.org/wiki/Pricing_strategies)
