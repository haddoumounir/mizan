# 2. The AI may only use numbers it was given

**Problem.** Language models write wrong numbers that look right. In a tool for decisions that is worse than no answer.

**Decision.** The analyst cannot see the sales. It asks for numbers with a tool, gets text such as `€148,037`, and writes a sentence. Before anyone reads the answer, every number in it is looked up in the tool results. One that is missing sends the answer back once, and after that the person is told it failed. Each answer keeps its queries, which open as charts on the page.

**What else we looked at**

- Trust the model and show a warning. People do not read warnings.
- Let a second model check the first. It costs more, and it can be wrong in the same way.

**What it costs, and how we know it works.** The check compares digits. It does not catch a number written as a word, or a right number in a wrong sentence. 50 questions with known answers, ten of which must be refused, are in `apps/api/src/evals`. They need an OpenRouter key and have not been scored on a real model yet, so there is no accuracy to publish.
