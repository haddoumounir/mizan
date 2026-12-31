# 3. Postgres keeps companies apart, not our queries

**Problem.** Many companies share the same tables. One forgotten `where organization_id = …` would show a company the sales of another.

**Decision.** Every request for company data starts by giving up its rights: the transaction switches to a role that owns nothing and only sees the rows of the open company (row-level security). A query that forgets its filter returns too little, never too much.

**What else we looked at**

- Filter in every query. It works until someone forgets.
- A database for each company. The strongest wall, but migrations and costs grow with every customer.

**What it costs, and how we know it works.** `isolation.test.ts` signs in as one company and tries to read and write the rows of another, for every table. It also fails when a new table has no lock. Postgres adds the check to each query, and the published speeds include it.
