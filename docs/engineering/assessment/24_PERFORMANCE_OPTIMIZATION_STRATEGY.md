# Performance optimization strategy


Collect a reproducible staging baseline with approved synthetic volumes, representative staff and portal scopes, and cold/warm browsers. Suggested initial budgets are review targets, not current measurements or promises.

| Measure | Candidate acceptance gate |
| --- | --- |
| Ticket list and portal summaries | Record P50/P95/P99 and response bytes. As a staging starting point agree a P95 target of 1 s for typical list requests, then revise using measurements by workload. |
| Dashboards and reports | Separate interactive requests from long exports. Track duration, logical reads and memory. Agree per-report thresholds after row-volume sampling. |
| Database | For each tuned query require stable results and compare reads, CPU, plan and blocking. Test typical and skewed tenants. |
| Browser | Capture LCP, INP, CLS, transfer size, request count, cache hits and cold/warm performance. Suggested initial browser targets are LCP at most 2.5 s, INP at most 200 ms, CLS at most 0.1 at the 75th percentile on agreed representative pages and devices. |
| Pool and workers | Measure active connections, pool wait/timeouts, CPU and memory by worker. A representative staged run should not exhaust connections. |
| Maintenance | Track enquiry-to-acknowledgement, queue age, runtime, retries and resulting status. Require correct idempotency before optimizing runtime. |

Runtime instrumentation and criteria are provisional until staging baselines are reviewed.
