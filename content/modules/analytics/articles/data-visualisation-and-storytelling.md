---
title: Data visualisation, storytelling and tools
summary: Pick the right chart for the question, design dashboards people actually use, cover the Excel and pandas essentials interviews check, and present an insight so it leads to a decision.
level: beginner
minutes: 14
---
An analysis only creates value when someone acts on it, and people act on what they understand quickly. After this article you can choose a chart that fits the question, avoid the classic misleading designs, plan a dashboard, use the Excel and pandas operations that interview tasks rely on, and structure a presentation so the main point lands in the first minute.

## Start from the question, not the chart

Every chart answers a question. Name the question first, and the chart type usually follows:

| Question | Best default | Avoid |
|---|---|---|
| How do categories compare? (orders by city) | Bar chart, sorted, horizontal if labels are long | Pie with many slices, 3D bars |
| How does something change over time? (daily orders) | Line chart | Bars for long daily series, unsorted categories |
| What makes up the whole? (revenue by channel) | Stacked bar, or a pie only for 2 to 3 parts | Pie with 8 slices, donut with tiny segments |
| How are values distributed? (order values) | Histogram, box plot | Mean alone, bar of averages hiding spread |
| How do two variables relate? (discount vs order size) | Scatter plot, with a trend line if useful | Two lines on dual axes |
| Where does it happen? (orders by state) | Choropleth map, or a sorted bar if precise comparison matters | Map when geography is irrelevant |
| How does a metric flow through steps? (funnel) | Funnel or horizontal bar of step counts | Pie |

Why bars beat pies for comparison: people judge length along a common baseline accurately, but judge angles and areas poorly. Ask anyone which of two pie slices of 23% and 27% is bigger and they will hesitate; as bars it is instant.

## Honest and readable charts

Small design choices change what a chart says.

- **Bar charts must start at zero.** A bar's length encodes its value. Starting the axis at 90 makes 92 look twice as big as 91. Line charts can use a narrower range, because they show change, not magnitude, but label the axis clearly.
- **Avoid dual y-axes.** Two scales on one chart let the designer make any two lines appear to move together. Use two charts stacked with a shared x-axis instead.
- **No 3D, no decorative effects.** Perspective distorts lengths and angles.
- **Use colour with purpose.** Grey for context, one strong colour for the thing you want noticed. Use a sequential palette (light to dark) for ordered values and a diverging palette (two colours around a midpoint) for above or below a target. About 1 in 12 men has some colour vision deficiency, so do not rely on red versus green alone.
- **Label directly.** Put names at the end of lines instead of a legend the reader has to match by colour.
- **Write a title that states the finding.** "Orders by city" describes; "Pune orders fell 12% after the fee change" informs.
- **Show uncertainty when it matters**: confidence intervals in experiment results, and a note when recent data is incomplete.

> **Common mistake:** Plotting this week's partial data next to complete weeks. A week that is only three days old always looks like a collapse. Mark it as incomplete or leave it out.

## Dashboards that get used

A dashboard is a tool for a recurring decision, not a dump of every chart. Before building one, answer:

1. **Who uses it and for what decision?** A city manager checking daily operations needs different views from a CFO reviewing the quarter.
2. **Which few metrics matter?** Put the north star and 3 to 5 key metrics at the top as large numbers with comparison to a target or the previous period.
3. **What explains a change?** Below the headline numbers, add breakdowns that help diagnose: by city, platform, channel, funnel step.
4. **What details are needed?** Tables or drill-downs go last.

Good habits:

- Keep time ranges and filters consistent across every chart on the page.
- Show the metric definition and the data freshness ("updated at 06:00 IST").
- Prefer fewer charts that are always looked at over many that are ignored.
- Agree on metric definitions once, in the data model, so two dashboards never show two different "revenue" figures.

Common tools are Tableau, Power BI, Looker and Looker Studio, Metabase and Apache Superset. Interviews rarely test a specific tool in depth; they test whether you design for the decision.

## Excel essentials

Many analyst roles, especially in Indian services and finance companies, still begin with an Excel round. The functions that come up most:

```text
=SUMIFS(D:D, B:B, "Pune", C:C, ">="&DATE(2026,11,1))   total of column D where city is Pune and date from 1 Nov
=COUNTIFS(B:B, "Pune", E:E, "Delivered")           count of rows matching both conditions
=AVERAGEIFS(D:D, B:B, "Pune")                      average with a condition
=XLOOKUP(A2, Customers!A:A, Customers!C:C, "Not found")   look up a value; returns a default if missing
=VLOOKUP(A2, Customers!A:C, 3, FALSE)              older lookup; FALSE means exact match
=IF(D2 > 500, "High", "Normal")                    conditional label
=IFERROR(D2 / E2, 0)                               avoid #DIV/0! errors
=TEXT(A2, "yyyy-mm")                               turn a date into a month label for grouping
```

Know these features too:

- **Pivot tables**: the Excel equivalent of `GROUP BY`. Drag city to rows, month to columns, sum of revenue to values. Most interview tasks are a pivot table in disguise.
- **Conditional formatting** to highlight values above a threshold.
- **Remove duplicates**, **filters** and **sort** on a proper table (Ctrl + T), so formulas expand automatically.
- `VLOOKUP` with `TRUE` (approximate match) on unsorted data returns wrong answers silently; always use `FALSE` or `XLOOKUP` for exact matches.

## pandas essentials

In Python, pandas covers the same ground. These operations handle most take-home assignments:

```python
import pandas as pd
import matplotlib.pyplot as plt

df = pd.read_csv("orders.csv", parse_dates=["order_time"])

df.info()                                   # column types and missing values
print(df.describe())                        # numeric summary
print(df["city"].value_counts().head())     # most common categories

df = df.drop_duplicates(subset="order_id")
df = df[df["status"] == "DELIVERED"]
df["month"] = df["order_time"].dt.to_period("M")

by_city = (df.groupby("city")
             .agg(orders=("order_id", "count"),
                  revenue=("amount", "sum"),
                  median_value=("amount", "median"))
             .sort_values("revenue", ascending=False))

customers = pd.read_csv("customers.csv")
df = df.merge(customers[["customer_id", "segment"]], on="customer_id", how="left")

pivot = df.pivot_table(index="month", columns="segment", values="amount", aggfunc="sum", fill_value=0)

daily = df.set_index("order_time").resample("D")["order_id"].count()
weekly_avg = daily.rolling(7).mean()

ax = by_city["revenue"].head(10).sort_values().plot(kind="barh", color="grey")
ax.set_title("Top 10 cities by delivered revenue, Nov 2026")
ax.set_xlabel("Revenue (INR)")
plt.tight_layout()
plt.savefig("top_cities.png", dpi=150)
```

Map them to SQL in your head: `groupby().agg()` is `GROUP BY`, `merge` is `JOIN` (watch the `how=` argument), `pivot_table` is a pivot, and `rolling` is a window function. After every `merge`, check that the row count did not unexpectedly grow, which signals duplicate keys on the right side.

## Storytelling: from analysis to decision

Analysts often present in the order they worked: data, method, charts, and finally the conclusion on slide 12. Decision makers want the reverse. Lead with the answer.

```flow
title: Structure of an insight presentation
Business question -> Key answer: one sentence up front
Key answer -> Evidence: 2 to 3 charts with finding titles
Evidence -> Caveats: what we are less sure of
Caveats -> Recommendation: what to do, owner, timeline
Recommendation -> Decision: leaders choose
note: Method details go in an appendix for those who ask.
```

Useful structures:

- **Answer first (the pyramid principle)**: state the conclusion, then the 2 to 3 reasons, then the supporting data for each.
- **Situation, complication, resolution**: "Repeat orders drive 70% of revenue (situation). Repeat rate for new users fell from 38% to 31% since September (complication). We recommend restoring the second-order coupon in tier-2 cities, where the drop is concentrated (resolution)."

Practical rules:

- **One message per slide**, written as the slide title.
- **Quantify impact** in terms the audience cares about: rupees, users, hours saved. "Fixing the UPI failure on Android recovers about 4,000 orders a day" lands better than "conversion dropped 2.1 points".
- **Be honest about confidence.** Separate what the data shows from what you are inferring, and say what would change your mind.
- **Know your audience.** Engineers want the mechanism; executives want the decision and risk; operations teams want what to do tomorrow.
- **End with a clear ask**: approve the experiment, fix the bug, change the target.

> **Tip:** If you were given only 30 seconds in a lift with the CEO, what would you say? That sentence is your first slide.

## Interview questions

**Q:** When would you use a bar chart versus a line chart?

Bar charts compare values across categories, such as orders by city, and should start at zero. Line charts show how a value changes over continuous time, such as daily active users, where the trend matters more than the absolute level.

**Q:** Why are pie charts often discouraged?

People compare angles and areas much less accurately than lengths on a shared baseline, so differences between similar slices are hard to see, and many slices become unreadable. A sorted bar chart nearly always communicates better; a pie is acceptable for two or three parts of a whole.

**Q:** How would you design a dashboard for a city operations manager?

Start from their daily decisions: staffing delivery partners and fixing delays. Put orders, on-time rate, average delivery time and cancellations at the top against targets, then breakdowns by zone and hour, then a table of problem restaurants. Keep filters consistent and show data freshness.

**Q:** What are common ways a chart can mislead?

A truncated y-axis on a bar chart exaggerates differences, dual axes can imply false relationships, 3D effects distort sizes, cumulative charts hide slowdowns, and partial periods look like drops. Cherry-picked time ranges are another common one.

**Q:** In pandas, how would you compute monthly revenue per segment?

Create a month column from the order date with dt.to_period('M'), then use pivot_table with index month, columns segment, values amount and aggfunc sum, or groupby(['month', 'segment'])['amount'].sum().unstack(). I would first remove duplicates and filter to completed orders.

**Q:** VLOOKUP returns wrong values for some rows. What could be the cause?

Using approximate match (TRUE or omitted) on unsorted data, so it returns the nearest smaller key instead of an exact match. Other causes are extra spaces or numbers stored as text in the key columns, or a column index that shifted after inserting columns. XLOOKUP with an exact match avoids most of these.

**Q:** How do you present findings to senior leadership?

Lead with the conclusion and recommendation in one or two sentences, support it with a few charts whose titles state the finding, quantify the business impact, and be clear about caveats. Methodology goes in the appendix, and I end with a specific decision or action I need from them.

## Further reading

- [Financial Times Visual Vocabulary (chart chooser)](https://github.com/Financial-Times/chart-doctor/blob/main/visual-vocabulary/README.md)
- [From Data to Viz: choosing a chart](https://www.data-to-viz.com/)
- [pandas user guide: 10 minutes to pandas](https://pandas.pydata.org/docs/user_guide/10min.html)
- [Microsoft Support: create a PivotTable](https://support.microsoft.com/en-us/office/create-a-pivottable-to-analyze-worksheet-data-a9a84538-bfe9-40a9-a8e9-f99134456576)
