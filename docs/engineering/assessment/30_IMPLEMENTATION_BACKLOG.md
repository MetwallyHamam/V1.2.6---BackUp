# Implementation backlog

[Machine-readable recommendations](recommendations.json) and [backlog CSV](implementation_backlog.csv).

## ENG-01

**P1 · S · 2–4 person-days**

Baseline ticket, dashboard, portal hours and maintenance paths using correlation IDs, IIS logs and SQL metrics. Record release and counts.

- **Gate** — Approved staging and access to sanitized telemetry
- **Acceptance** — Collect P50/P95/P99, error rate, SQL reads and request counts over one representative peak and one quieter window. Establish the workload and approved budgets.
- **Verification** — Correlate synthetic requests end-to-end; capture at least two representative runs of the same workload.
- **Rollback** — Remove targeted instrumentation or revert dashboard settings.
- **Source** — [backend/app/main.py:183](../../../backend/app/main.py#L183) [backend/app/api/health.py:9](../../../backend/app/api/health.py#L9) [backend/app/modules/maintenance/routes.py:54](../../../backend/app/modules/maintenance/routes.py#L54)

## ENG-02

**P1 · M · 4–7 person-days**

Build a scoped role/resource matrix for portal, attachments, tokenized share and admin write endpoints. Repair only confirmed enforcement gaps.

- **Gate** — Approved staging with synthetic employee, client and branch accounts
- **Acceptance** — All selected same-scope requests work. Cross-client, cross-branch and unauthorized admin cases are denied with no data disclosure or mutation.
- **Verification** — Negative and positive API contract tests with synthetic fixtures. Verify token expiration and revocation in the target workflows.
- **Rollback** — Revert isolated change only if safe. Keep affected route restricted if an exposure is confirmed.
- **Source** — [backend/app/modules/iam/service.py:43](../../../backend/app/modules/iam/service.py#L43) [backend/app/modules/iam/service.py:175](../../../backend/app/modules/iam/service.py#L175) [backend/app/api/dependencies.py:47](../../../backend/app/api/dependencies.py#L47)

## ENG-03

**P1 · M · 4–8 person-days**

Use one durable run-ownership rule for scheduled and manual maintenance. Evolve the manual flow toward returning a run ID and reading persisted status. Preserve backup verification and retention warnings.

- **Gate** — ENG-01 and replay manual plus scheduled overlap and IIS recycle
- **Acceptance** — Concurrency produces one active execution for a conflicting job. Retry does not create a duplicate. Browser receives acknowledgement within 2 s in staging. Recycle leaves terminal or recoverable state.
- **Verification** — Exercise concurrent manual/scheduled requests, forced recycle, timeout, lock release and run-history behavior.
- **Rollback** — Disable the new dispatch path at rollout, resolve in-flight runs, and restore the previous compatible API path.
- **Source** — [backend/app/modules/maintenance/scheduler.py:21](../../../backend/app/modules/maintenance/scheduler.py#L21) [backend/app/modules/maintenance/service.py:116](../../../backend/app/modules/maintenance/service.py#L116)

## ENG-04

**P1 · S · 2–4 person-days**

Keep web.config admin-controlled. Separate folder checks from admin cutover. Verify identical file copies, applied app-pool access and old/new upload and download.

- **Gate** — Authorize storage preflight and synthetic file checks
- **Acceptance** — Cutover succeeds using least privilege. Old and new files resolve. Failed preflight makes no configuration change.
- **Verification** — Test denied config write, missing or inaccessible target, new upload, existing download and rollback.
- **Rollback** — Restore previous path and keep its file tree intact until post-cutover checks pass.
- **Source** — [backend/app/modules/configuration/service.py:49](../../../backend/app/modules/configuration/service.py#L49) [backend/app/modules/configuration/service.py:70](../../../backend/app/modules/configuration/service.py#L70)

## ENG-05

**P1 · M · 3–6 person-days**

Extend CI and release rehearsal with predecessor upgrade and isolated restore of a verified backup. Preserve compatibility gate and vendor driver choice.

- **Gate** — Approved isolated SQL Server restore target
- **Acceptance** — Fresh and predecessor upgrades reach the declared revision; smoke checks pass. A verified restore drill measures actual RTO/RPO against approved targets.
- **Verification** — Run a designated backup restore and two upgrade paths with synthetic or approved sanitized data. Review irreversible migrations and observe timed steps.
- **Rollback** — Repoint app to prior compatible package or follow rehearsed restore for incompatible schema changes.
- **Source** — [backend/app/db/compatibility.py:8](../../../backend/app/db/compatibility.py#L8) [.github/workflows/ci.yml:70](../../../.github/workflows/ci.yml#L70)

## ENG-06

**P1 · M · 3–6 person-days**

Identify effective isolation, trace critical readers and compare committed reads with current settings. Apply the narrowest supported isolation change only if staging proves correctness and acceptable contention.

- **Gate** — ENG-01 plus isolated SQL Server with representative write load
- **Acceptance** — No uncommitted or inconsistent totals appear in critical checks, and validated reader/writer latency stays within agreed budgets.
- **Verification** — Exercise overlapping transactions in staging, compare logical reads and waits, and reconcile staff/portal totals.
- **Rollback** — Revert the scoped isolation option or revert the changed query. Avoid a cross-database toggle without release approval.
- **Source** — [backend/app/core/config.py:20](../../../backend/app/core/config.py#L20) [backend/app/db/session.py:29](../../../backend/app/db/session.py#L29)

## ENG-07

**P2 · M · 3–6 person-days**

Optimize the slowest measured query using projection, predicate shape, pagination or one verified index. Analyze joins, selectivity, sort and existing indexes before creating any DDL.

- **Gate** — ENG-01 and actual execution plans for the affected endpoints
- **Acceptance** — One nominated query shows lower reads or latency on unchanged fixture results. Write and storage impact meet an explicit DBA budget.
- **Verification** — Compare actual plans and I/O before/after across large, small and skewed client fixtures. Record candidate index key, includes and overlap for approved DDL only.
- **Rollback** — Revert query shape or remove the approved new index using the reviewed rollback.
- **Source** — [backend/alembic/versions/0317_checklist_execution_draft.py:7](../../../backend/alembic/versions/0317_checklist_execution_draft.py#L7) [backend/app/modules/tickets/routes.py:975](../../../backend/app/modules/tickets/routes.py#L975)

## ENG-08

**P2 · M · 3–5 person-days**

Apply shared query invalidation and cancellation only where duplicate requests or waterfalls are observed. Profile heavy grid rendering and measure WebSocket fallback independently.

- **Gate** — ENG-01 browser baseline
- **Acceptance** — Same filtered records/actions and authorization. Route request count, payload, render timings and freshness meet agreed baseline budgets.
- **Verification** — Compare cold and warm navigation, slow network, Arabic/English and scope changes. Run existing frontend regression checks.
- **Rollback** — Revert the scoped UI changes or restore original query settings.
- **Source** — [frontend/src/App.tsx:31](../../../frontend/src/App.tsx#L31) [backend/app/modules/tickets/routes.py:1434](../../../backend/app/modules/tickets/routes.py#L1434)

## ENG-09

**P2 · M · 3–6 person-days**

Add regression tests for approved effort, pause/resume, operation completion, stale writes and staff/portal reporting. Standardize dialog feedback on touched actions.

- **Gate** — ENG-02 role matrix and supported workflow fixtures
- **Acceptance** — Golden cases preserve state transitions and accountable SLA results. A completed client meeting contributes exactly its configured effort once.
- **Verification** — Add test fixtures for calendar boundaries, assignee counts, denied actions, cancellation, duplicate submissions and audit history.
- **Rollback** — Revert workflow code independently and preserve fixture tests documenting the expected behavior.
- **Source** — [backend/app/modules/internal_operations/lifecycle.py:17](../../../backend/app/modules/internal_operations/lifecycle.py#L17) [backend/app/modules/clients/working_hours.py:53](../../../backend/app/modules/clients/working_hours.py#L53) [backend/app/modules/sla/service.py:199](../../../backend/app/modules/sla/service.py#L199)

## ENG-10

**P3 · S · 2–4 person-days**

Measure sidecar load/failure isolation, cap concurrency where justified and review outbound data boundaries.

- **Gate** — AI enabled and business owner approves tests
- **Acceptance** — Normal staff and portal actions remain usable during synthetic provider unavailability. Clear timeout and sanitized failure handling are recorded.
- **Verification** — Stage provider throttling and failure with synthetic payloads. Measure CPU, memory and latency with and without AI workload.
- **Rollback** — Disable the AI feature or revert scoped sidecar settings if isolation regresses.
- **Source** — [supporthub_local_ai_python/app/main.py:45](../../../supporthub_local_ai_python/app/main.py#L45) [supporthub_local_ai_python/app/main.py:65](../../../supporthub_local_ai_python/app/main.py#L65)
