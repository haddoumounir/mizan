# 7. A forecast has to beat a simple guess, and shows how wrong it was

**Problem.** A line into the future looks convincing whether it is any good or not.

**Decision.** Five simple methods are tried on past weeks as if those had not happened yet. The best one is only used when it beats the simplest guess, the same weeks last year. The page shows the average miss of both, and how many past weeks really fell inside the band. To keep that honest, each test may only learn from weeks that were over by then, the choice of the method included.

**What else we looked at**

- A larger model such as ARIMA or gradient boosting. With two years of weekly numbers there are only two of each season to learn from, and nobody could explain the result.
- Show the forecast without its error. Easier to sell, and wrong.

**What it costs, and how we know it works.** On made-up shops with steady growth, about 80% of new weeks fall inside the band, as intended. When growth that lasted a year suddenly stops, most weeks fall outside: the past cannot show that. In the demo shop the band held only 42% of the tested weeks at the end of December, and the page says so.
