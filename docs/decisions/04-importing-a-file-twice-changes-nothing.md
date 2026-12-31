# 4. Importing the same file twice changes nothing

**Problem.** People upload the same export again, or a new export that overlaps with the last one. Counting those sales twice makes every number wrong without a sign of it.

**Decision.** A sale is identified by company, order number and line. Importing it again updates the row, and the result says how many rows were new, changed or already there.

**What else we looked at**

- Refuse a file with the same name or content. It misses files that only overlap.
- Delete everything and load again. It loses sales that are not in the new file.

**What it costs, and how we know it works.** In a file without line numbers, the product takes their place. Such an order can hold a product only once, and a second row with it is rejected with a reason, not added up in silence.
