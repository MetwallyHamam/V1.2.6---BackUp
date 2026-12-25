# Architecture and delivery plan

## Current design

| Boundary | Current implementation | Direction |
| --- | --- | --- |
| Runtime | FastAPI modular monolith with SQLAlchemy, SQL Server, Alembic and IIS | Keep the deployment model. Improve transaction ownership and module boundaries in place. |
| Frontend | React, MUI, React Router, TanStack Query and English/Arabic catalogs | Keep routing and components. Separate page shells from forms, query orchestration, and workflow actions where those responsibilities diverge. |
| Support workflows | Embedded workspace, installed Assistant, Call Center variants, shared ticket and pre-ticket services | Define shared action and navigation contracts while preserving permission-specific tabs and routes. |
| Settings | Account settings, system configuration, server-side workspace preferences, plus some browser settings | Document the owner, lifespan, policy, and conflict rule for each setting. |
| Delivery | CI test/build jobs, SQL Server smoke tests, Windows IIS deployment | Publish a verified artifact with an expected baseline, rollback entries and route/bundle smoke checks. Add signed-in browser scenarios. |

Architecture evidence lives in the [repository README](../../../README.md), [API composition root](../../../backend/app/main.py#L378), [frontend routes](../../../frontend/src/App.tsx#L451), [IIS frontend configuration](../../../frontend/public/web.config), and [CI workflow](../../../.github/workflows/ci.yml).

## Delivery sequence

| Order | Work | Suggested lead | Completion evidence |
| --- | --- | --- | --- |
| 1 | SR-01 atomic conversion and SR-02 attachment recovery | Ticketing backend and intake frontend | SQL Server concurrency/failure checks. Browser proof of partial attachment success and retry. |
| 2 | SR-03 Client Workspace totals, SR-04/05 preference writes and repair, SR-06 policy definition | Reporting, workspace owners and product | Correct totals on a large fixture. Concurrent preference tests. Documented policy and representative permission profiles. |
| 3 | SR-07 scoped profile updates, SR-08 installed cache recovery, SR-10 delivery checks | Account UI and platform | Account changes preserve unrelated defaults. Browser smoke passes against a hosted test build. Publish can verify its current baseline and revert. |
| 4 | SR-09 polling measurements and SR-11 bilingual usability | Support Assistant and UX | Measured request/latency comparison and manual English/Arabic checks on the agreed viewport matrix. |
| Ongoing | SR-12 extraction at the points being changed | Feature maintainers | Small reviews that retain route, permission, and audit behavior. |

## Architecture decisions to record

1. **Ticket transaction owner.** Put conversion and related state updates behind one application operation with a transaction owned by its caller. Use the existing ticket service and outbox behavior where possible. Decide on SQL Server concurrency protection before implementation.
2. **Ticket form completion.** Give the shared create form an explicit result containing the ticket identity and attachment outcomes. The modal and full route can decide how to render that result while sharing recovery behavior.
3. **Preference contract.** Decide which settings belong to the account, the workspace, or the device. An explicit URL tab takes precedence over a permitted default, followed by the first available tab. Define what overrides policy controls and how simultaneous saves converge.
4. **Reporting contract.** Separate totals from list pagination and define the time basis for each metric. Coordinate versioning for previously published snapshots with the Client Workspace owner.
5. **Release provenance.** Identify the source revision, build configuration, artifact checksums, and expected installed version in each publish record. Retain previous hashed assets during the rollback window so old app sessions can still resolve their imports.

## Next review areas

| Area | Review question |
| --- | --- |
| Contracts, SLA, and escalations | Can the team trace agreement changes, SLA clocks, pause reasons, and breach decisions across a ticket lifecycle and its reports? |
| Notifications, scheduled jobs, and maintenance | Can operators detect failures, recover after an IIS recycle, and track one final outcome for each job? |
| Delivery, projects, work assignments, and handover | Where do users re-enter data? Which record owns status, assignment, and due-date changes across handovers? |
| Portal, roles, and shared documents | Do permission-aware navigation and account transitions keep role expectations consistent for internal staff and clients? |
| Imports, integrations, and finance | Which workflows need bounded batches, operational reconciliation, and explicit retry or cancellation feedback? |

## Boundaries for the first cycle

Target the defect before moving code. Preserve existing URLs, scoped reads, mutation permission checks, production database compatibility and external links unless a named finding calls for a contract change. Use focused fixtures for operational concurrency and a separate test account for role-based UX verification. When an item spans a new migration, add SQL Server upgrade and rollback evidence to its release record.
