# Speed

One company with a million sales over three years, 2,000 products and 70 stores, next to another
company with 200,000. A company can import that much in ten files.

| Page                        | Half are faster than | 95% are faster than |
| --------------------------- | -------------------- | ------------------- |
| Overview, 12 months         | 193 ms               | 439 ms              |
| Overview, 30 days           | 61 ms                | 92 ms               |
| Profit change, 12 months    | 82 ms                | 252 ms              |
| Explore, profit by month    | 106 ms               | 452 ms              |
| Explore, revenue by product | 67 ms                | 310 ms              |

A file with 100,000 sales is checked and stored in 9 seconds.

**How it was measured.** On 30 December 2026, on a laptop (Intel Core Ultra 9 275HX, WSL 2, Postgres
18 in Docker). Each row is 40 requests to the API, one after another: ten without a filter, and ten
each for a country, a store and a category. A few requests before that warm up the cache. It includes
signing in and row-level security, but not the network or drawing the page. The live site runs on a
much smaller database and is slower.

Run it yourself. It needs Postgres from `docker compose up --detach postgres`, and uses the database
of the automated tests:

```bash
pnpm --filter api speed
```
