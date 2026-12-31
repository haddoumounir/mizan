# Case study: why did profit change, and what now?

_All sales here are made up. The shop is the demo company that "Try Mizan" opens._

## The question

A retailer with stores in four countries and an online shop earned €544,000 in gross profit in the
last twelve months, 32% more than the year before. Good news raises the same question as bad news:
**what caused it, and what should we do next?** Most teams answer with a spreadsheet, a week of work
and three versions of the same number.

## What Mizan showed

**1. Where it came from.** The change splits into price, unit cost, volume and mix, and the parts
always add up to the total. The largest part was volume: the shop simply sold more. Prices came
second, because France had stopped its large discounts, and lower purchase costs third.

**2. What is likely next.** €166,000 in the next 13 weeks, 37% more than the same weeks last year. The
page also says how far to trust it: this kind of forecast missed by 18% on past weeks, against 26% for
just repeating last year, and its range was too narrow in December.

**3. What a decision is worth.** Would a 3% higher price pay off? At a 49% margin it does unless
customers buy 5.8% fewer units. That break-even point needs no guess about customers. For the rest,
the person says how strongly customers react and sees three cases.

**4. A decision people can check.** The recommendation, its numbers and its assumptions go to a manager
for approval, and out as a page or as slides. A year later it still shows the numbers it was approved
on.

**5. Whether it worked.** Someone enters the day the new price started. From then on the page shows what
was expected next to what the sales say happened.

## What makes it trustworthy

| Promise                             | How it is kept                                                                        |
| ----------------------------------- | ------------------------------------------------------------------------------------- |
| The same number everywhere          | One definition, used by the charts, the simulator, the forecast and the AI            |
| The AI does not invent numbers      | Every number in an answer must come from a query that you can open                    |
| Nobody sees another company's sales | The database itself refuses, and tests try to break in                                |
| Fast enough to explore              | 95% of queries on a million sales take less than half a second ([measured](speed.md)) |

## What it cannot do

- It does not know how customers react to a price. Past sales cannot show it, so the page asks.
- It knows gross profit only: no rent, wages or stock. Closing a store asks for those costs.
- The forecast repeats the past. It does not see a new competitor coming.
- How often the AI analyst is right has not been measured with a real model yet.

The nine choices behind this, with what we decided against, are in [decisions](decisions).
