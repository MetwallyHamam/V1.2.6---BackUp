# Refactoring decision register

| Component or concern | Decision | Reason | Preservation condition |
|---|---|---|---|
| Staffless weekly shift rules disappear from preview | IMPROVE | Show skipped rules and reasons before submitting the plan. | Preview accounts for each selected rule as included or explicitly skipped. |
| Client ticket exports materialize the complete report | IMPROVE | Measure representative extracts and cap or queue large exports while retaining permissions and audit events. | Export remains complete within its advertised limits and meets agreed resource budgets. |
| SQL Server behavioral coverage is narrower than the primary suite | IMPROVE | Expand existing SQL Server smoke with critical workflow and lock tests. | Required dialect regressions pass in the SQL Server CI lane. |
| Ticket router combines distinct workflow responsibilities | REFACTOR | Extract workflow slices behind unchanged router registrations and calibrated contract tests. | Route methods, response schemas, permissions and side effects remain equivalent. |
| Browser session renewal depends on script-readable storage | IMPROVE | Evaluate an HTTP-only renewal mechanism with explicit CSRF, logout and revocation design. | Renewal and revocation meet an approved threat model across supported clients. |
| Schedulers are tied to the web process lifecycle | INVESTIGATE | Measure scheduling delay and run a recycle/recovery rehearsal using existing locks before changing topology. | Jobs catch up inside agreed bounds and each action is emitted once. |
| Ticket assignment defaults have more than one owner | CONSOLIDATE | Define one backend assignment policy and expose its display result to entry points. | Each supported entry point resolves approved defaults and honors explicit assignment. |
| Ticket form rules span client and server validation | KEEP | Keep API validation and add a metadata-driven UI/API contract matrix. | HTTP validation and UI guidance agree for the same role and configuration. |
| Discovery totals have drifted from the current tree | IMPROVE | Label every inventory with scope, generation date and counting method. | Reports carry generation metadata and differences are explainable. |
| Backup verification and restore rehearsal serve different guarantees | INVESTIGATE | Rehearse approved isolated recovery with attachment restoration and version pairing. | Approved RPO and RTO are measured with evidence and named owners. |
| Migration head is statically identifiable | KEEP | Keep the compatibility gate and confirm previous-head upgrade on SQL Server. | Head and expected schema agree across build, migration and app health checks. |
| Home planner requests full calendar-window datasets | INVESTIGATE | Measure range payload and rendering before introducing API changes. Group rows by day once if warranted. | Agreed payload and rendering budgets are met without removing visible shifts. |
| Primary API already sets protective response headers | KEEP | Keep existing headers and validate a representative response matrix in approved staging. | Actual response headers agree with approved policy for every response class. |

Evidence is insufficient for a replacement or removal decision. Investigate legacy IIS variants and integration surfaces with release-owner input, declared support dates and consumer telemetry.
