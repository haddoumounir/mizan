# 6. Fast on a million sales without prepared totals

**Problem.** The plan was a table with monthly totals, because adding up a million rows for every page sounded slow.

**Decision.** We measured first. With an index on company and date, and with Postgres told to join in bulk, 95% of the page queries on a million sales answer in less than half a second. So there are no prepared totals: any day, store or product can be chosen, and no total can be out of date.

**What else we looked at**

- Monthly totals. Faster, but useless for a week or a 30-day period, and one more copy of the truth to keep right.
- A separate analytics database. Worth it at a hundred times this size.

**What it costs, and how we know it works.** One setting did most of the work. Postgres expected a filter on a country to match a single row and compared every sale with every product, which took over half a minute. `joinInBulk` in `metrics.ts` turns that plan off. The numbers are in [speed.md](../speed.md).
