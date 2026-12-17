# Runtime verification plan

Use a DBA-approved or infrastructure-approved staging environment with a safe read-only identity for evidence collection. Use synthetic fixtures for negative access tests, restart tests and representative workload tests. No production connections, probes or load tests were executed in this assessment.

1. Record versioned runtime, IIS worker counts, installed driver, database compatibility and effective non-secret settings.
2. Collect sanitized route latencies, SQL aggregate/wait metrics, browser waterfalls and worker CPU/memory.
3. Validate scope, availability during slow backups and recovery after simulated IIS recycling.
4. Rehearse database restore, storage switch and deploy rollback in isolation with approved test data.
5. Use results to accept, revise or defer each recommendation. [Diagnostics](diagnostics/README.md).
