# 1. One definition of every number

**Problem.** A chart, a report and an AI answer that each calculate profit on their own will one day disagree, and nobody will know which one is right.

**Decision.** Revenue, gross profit and units are written once, as SQL, in `apps/api/src/metrics.ts`. Every page, the simulator, the forecast and the AI analyst read them from there. The Explore page and the analyst even fill in the same form, `MetricQuery`: one with menus, the other with tool calls.

**What else we looked at**

- Let the AI write SQL. More flexible, but its idea of profit could differ from ours, and every answer would need a review.
- Database views. They fix the definition, but filters and periods would still be written again in each place.

**What it costs, and how we know it works.** A new number has to be added in code before anyone can ask for it. The test for closing a store recalculates profit from the raw rows, so a mistake in the shared definition is found too.
