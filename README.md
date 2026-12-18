# ServicePulse

A morning operations review for eight services, October 1–30, 2026.

## Run

From this folder with Node.js 22 or newer, run `node server.js` and open http://127.0.0.1:3000. No packages, credentials or build step are needed. `npm start` also works. Run `npm test` for the data checks. For a Node web host set HOST to 0.0.0.0 and use the platform's PORT.

## Where to look first

Open **View service** on the search alert. Its error rate went from 0.84% on Oct 17–23 to 2.70% on Oct 24–30. On Oct 30, 9,911 of 276,439 requests failed and p95 reached 1,389 ms. Check search deployments and downstream latency around Oct 21. These observations alone cannot establish a cause.

The alert picks the largest increase of at least 0.5 percentage points across consecutive seven-day windows ending on the selected end date. Short ranges use two equal windows of up to seven days, ignoring the earliest extra day. Comparisons require both windows to be complete with traffic in each. The threshold is a triage choice, not a contractual target. The ranking shows absolute errors to help judge impact.

## Data and decisions

GET /api/usage serves cleaned rows, services, dates and notes. The server reads the supplied file once at startup. A small browser module filters this snapshot locally. Search narrows the table only. Date filters include both endpoints.

- usage.js expects the supplied daily schema with one region per service. It retains 239 of 241 rows. The identical payments-api row on Oct 12 counts once.
- On Oct 19, Payments-API conflicts with an existing payments-api row in the same region. Keep the canonical lowercase row and exclude the ambiguous 588,035 requests. That day web-gateway is absent. The excluded row could be mislabeled, but only the source owner can confirm. Totals are partial.
- Two null latency readings remain unknown. Peak daily p95 is the maximum observed daily p95. A combined percentile would require underlying distributions.
- The Oct 9 search cost of −$130.28 could be a credit. Exclude it pending confirmation and retain traffic. Recorded cost sums integer cents across 238 entries.
- public/metrics.js divides summed errors by summed requests. No traffic gives an undefined rate. The chart leaves gaps for missing observations and shows coverage beneath the plot.

## Verification

Cloudflare Workers serves the public folder and routes /api/usage to worker.js. Both runtimes use the same cleaning function. To redeploy from an authorized Cloudflare account run `npx wrangler deploy` from the repository root.

usage.test.js checks collisions, totals, partial fields, weighted rates, zero traffic and window comparisons. To check the UI, select web-gateway on Oct 19 alone for the empty state, reset, then search for a region. The table should narrow while the summary stays unchanged.

With more time I would add a source reconciliation view showing how disputed records affect each total.
