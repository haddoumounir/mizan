# 5. An import is published in one step

**Problem.** A file of 100,000 rows arrives in a hundred parts. If the connection drops halfway, half a month of sales looks like a terrible month.

**Decision.** Checked rows wait in a table of their own. Only when the last part has arrived are they moved to the sales, in one transaction. Rows with a problem are kept with their reason and can be downloaded.

**What else we looked at**

- One large upload. Hosts limit the size of a request, on Vercel to 4.5 MB.
- A job queue. It would add a service to run and watch, for work that takes nine seconds.

**What it costs, and how we know it works.** The browser has to stay open during the upload. If it closes, nothing is published and the person starts again.
