# 8. An approved decision keeps its numbers

**Problem.** A price rise is approved because it adds €20,000. Next month new sales arrive, the same page says €12,000, and nobody can tell what was approved.

**Decision.** A saved scenario stores its sales, assumptions and results. The decision points to it, so it always shows the numbers it was made on. Every step is added to a history with the text as it was, and approving names the version the person was looking at.

**What else we looked at**

- Calculate again each time. Always current, but the evidence for the decision is gone.
- Trust the code not to change old rows. One mistake would be enough.

**What it costs, and how we know it works.** Postgres itself refuses to change a saved scenario or the history, because the role of the API has no right to. Correcting a mistake means making a new scenario.
