# Technical debt register

The JSON register is the machine-readable source for these entries. Confirmed describes the source evidence and can accompany an implemented control or a predicted operational effect.

## MIH-001

**Staffless weekly shift rules disappear from preview**

| Field | Evidence or decision |
|---|---|
| Affected module | shifts |
| Category | Business logic |
| Priority | P2 |
| Implementation status | Partial |
| Evidence confidence | Confirmed |
| Code reference | row.user_ids.length > 0 |
| Current implementation | Planner copies roster rows and expands staffed rules only. |
| Identified problem | A configured shift can silently vanish before preview. |
| Root cause | Filtering happens when the planner builds its request. |
| Business impact | Schedulers can miss an expected shift. |
| Technical impact | Server preview cannot report omitted rows. |
| Recommended improvement | Show skipped rules and reasons before submitting the plan. |
| Alternative approaches | Allow explicit unstaffed coverage only if operations approves that workflow. |
| Dependencies | Roster templates, Shift generator |
| Estimated implementation effort | 1–2 days |
| Refactoring risk | Low |
| Required regression tests | Staffed and unstaffed rules, Saturday, overnight shifts, date-range boundaries. |
| Acceptance criteria | Preview accounts for each selected rule as included or explicitly skipped. |
| Rollback strategy | Restore previous frontend bundle. |
| Proposed implementation stage | 1 |
| Decision | IMPROVE |

[frontend/src/pages/WeeklyPlannerDialog.tsx:31](../../frontend/src/pages/WeeklyPlannerDialog.tsx#L31)

## MIH-002

**Client ticket exports materialize the complete report**

| Field | Evidence or decision |
|---|---|
| Affected module | reports |
| Category | Performance |
| Priority | P1 |
| Implementation status | Needs Improvement |
| Evidence confidence | Confirmed |
| Code reference | data = report_data(db, actor, client_id, date_from, date_to, include_sub_clients, branch_id) |
| Current implementation | Preview uses a bounded page. Export materializes report data and builds XLSX, PDF or DOCX before responding. |
| Identified problem | Large exports have unbounded row materialization in this path. |
| Root cause | The export path omits the preview limit and uses synchronous rendering. |
| Business impact | Large customer reports could be slow or fail with concurrent use. |
| Technical impact | Memory, request-thread occupancy and query cost grow with scope. Magnitude requires measurement. |
| Recommended improvement | Measure representative extracts and cap or queue large exports while retaining permissions and audit events. |
| Alternative approaches | Use incremental generation where the format supports it. |
| Dependencies | SQL Server, Client hierarchy, Report export auditing |
| Estimated implementation effort | 3–7 days after measurement |
| Refactoring risk | Medium |
| Required regression tests | Scoped branches and hierarchy, all formats, Arabic, large datasets, audit event. |
| Acceptance criteria | Export remains complete within its advertised limits and meets agreed resource budgets. |
| Rollback strategy | Revert the export strategy and retain documented operational limits. |
| Proposed implementation stage | 2 |
| Decision | IMPROVE |

[backend/app/modules/reports/client_ticket_activity.py:218](../../backend/app/modules/reports/client_ticket_activity.py#L218)

## MIH-003

**SQL Server behavioral coverage is narrower than the primary suite**

| Field | Evidence or decision |
|---|---|
| Affected module | platform |
| Category | Testing |
| Priority | P1 |
| Implementation status | Partial |
| Evidence confidence | Confirmed |
| Code reference | poolclass=StaticPool |
| Current implementation | Core fixtures use SQLite metadata creation. CI separately runs SQL Server migration and smoke stages. |
| Identified problem | Concurrency, collations and dialect-specific query behavior are incompletely represented by the default suite. |
| Root cause | The main test fixture favors fast in-process tests. |
| Business impact | SQLite success alone cannot establish production compatibility. |
| Technical impact | Migration and query defects can escape representative workflows. |
| Recommended improvement | Expand existing SQL Server smoke with critical workflow and lock tests. |
| Alternative approaches | Run a targeted release gate against disposable production-shaped fixtures. |
| Dependencies | CI, Alembic, SQL Server integration harness |
| Estimated implementation effort | 4–8 days |
| Refactoring risk | Low |
| Required regression tests | Cursor pagination, permission scope, claim concurrency, migration from previous head, schedulers. |
| Acceptance criteria | Required dialect regressions pass in the SQL Server CI lane. |
| Rollback strategy | Revert added gate independently of product source. |
| Proposed implementation stage | 1 |
| Decision | IMPROVE |

[backend/app/tests/conftest.py:19](../../backend/app/tests/conftest.py#L19)

## MIH-004

**Ticket router combines distinct workflow responsibilities**

| Field | Evidence or decision |
|---|---|
| Affected module | tickets |
| Category | Architecture |
| Priority | P1 |
| Implementation status | Needs Improvement |
| Evidence confidence | Confirmed |
| Code reference | async def |
| Current implementation | The same router module contains list, assignment, transitions, attachments and sharing handlers. |
| Identified problem | Cross-workflow ownership and review boundaries are difficult to isolate. |
| Root cause | Feature handlers accumulated within the existing route module. |
| Business impact | Changes to common ticket workflows are harder to validate safely. |
| Technical impact | Large imported surface increases coupling and regression risk. |
| Recommended improvement | Extract workflow slices behind unchanged router registrations and calibrated contract tests. |
| Alternative approaches | Keep one route module while first extracting application services. |
| Dependencies | IAM, SLA, Notifications, Client scope |
| Estimated implementation effort | 1–3 weeks incrementally |
| Refactoring risk | High |
| Required regression tests | Route table, OpenAPI, roles, transactions, web and Support Assistant ticket flows. |
| Acceptance criteria | Route methods, response schemas, permissions and side effects remain equivalent. |
| Rollback strategy | Revert one extraction slice at a time. |
| Proposed implementation stage | 3 |
| Decision | REFACTOR |

[backend/app/modules/tickets/routes.py:3780](../../backend/app/modules/tickets/routes.py#L3780)

## MIH-005

**Browser session renewal depends on script-readable storage**

| Field | Evidence or decision |
|---|---|
| Affected module | iam |
| Category | Security |
| Priority | P1 |
| Implementation status | Needs Improvement |
| Evidence confidence | Confirmed |
| Code reference | window.localStorage |
| Current implementation | Access state uses session storage and refresh state can persist in local storage. |
| Identified problem | Browser scripts in the application origin can read renewal state. |
| Root cause | Session persistence is implemented in client-side storage. |
| Business impact | A browser-side compromise can affect session confidentiality. |
| Technical impact | Session design and client content controls need coordinated review. |
| Recommended improvement | Evaluate an HTTP-only renewal mechanism with explicit CSRF, logout and revocation design. |
| Alternative approaches | Keep current session interface while improving origin isolation and content controls pending migration. |
| Dependencies | IAM, IIS, Main SPA, Support Assistant |
| Estimated implementation effort | 1–2 weeks |
| Refactoring risk | High |
| Required regression tests | Sign-in, refresh rotation, logout, cross-tab behavior, installed app, session expiry. |
| Acceptance criteria | Renewal and revocation meet an approved threat model across supported clients. |
| Rollback strategy | Use independently reversible session rollout with compatibility window. |
| Proposed implementation stage | 2 |
| Decision | IMPROVE |

[frontend/src/api/client.ts:165](../../frontend/src/api/client.ts#L165)

## MIH-006

**Schedulers are tied to the web process lifecycle**

| Field | Evidence or decision |
|---|---|
| Affected module | maintenance |
| Category | Operations |
| Priority | P1 |
| Implementation status | Needs Improvement |
| Evidence confidence | Confirmed |
| Code reference | asyncio.create_task(run_scheduler |
| Current implementation | FastAPI lifespan starts escalation and maintenance tasks. SQL Server locking exists in both scheduling paths. |
| Identified problem | Availability and recovery depend on IIS worker lifecycle and operational visibility. |
| Root cause | Scheduler ownership is embedded in HTTP startup. |
| Business impact | Recycles or outages can delay reminders and maintenance. |
| Technical impact | Locking reduces duplicate ownership but does not by itself demonstrate outage recovery. |
| Recommended improvement | Measure scheduling delay and run a recycle/recovery rehearsal using existing locks before changing topology. |
| Alternative approaches | Retain in-process scheduling with an operational delay alert if recovery meets the SLA. |
| Dependencies | IIS, SQL Server, Escalations, Maintenance |
| Estimated implementation effort | 2–5 days for rehearsal |
| Refactoring risk | Medium |
| Required regression tests | App pool recycle, two-worker overlap, restart during run, deduplication. |
| Acceptance criteria | Jobs catch up inside agreed bounds and each action is emitted once. |
| Rollback strategy | Keep existing scheduler topology and revert added instrumentation if needed. |
| Proposed implementation stage | 1 |
| Decision | INVESTIGATE |

[backend/app/main.py:151](../../backend/app/main.py#L151)

## MIH-007

**Ticket assignment defaults have more than one owner**

| Field | Evidence or decision |
|---|---|
| Affected module | tickets |
| Category | Business logic |
| Priority | P2 |
| Implementation status | Needs Improvement |
| Evidence confidence | Confirmed |
| Code reference | const supportTeam = |
| Current implementation | The form derives Support and preselects a configured engineer. Ticket service can independently apply an assignee when both inputs are empty. |
| Identified problem | Behavior varies by request channel and by which assignment inputs are supplied. |
| Root cause | Defaulting occurs in both presentation and persistence paths. |
| Business impact | Users may see different initial ownership for equivalent requests. |
| Technical impact | Rule parity depends on multiple implementations. |
| Recommended improvement | Define one backend assignment policy and expose its display result to entry points. |
| Alternative approaches | Keep separate defaults only where the business defines distinct channel policies. |
| Dependencies | System settings, Support teams, Ticket creation |
| Estimated implementation effort | 3–5 days |
| Refactoring risk | Medium |
| Required regression tests | Employee roles, imports, portal, Support Assistant, explicit team, overrides, mandatory field. |
| Acceptance criteria | Each supported entry point resolves approved defaults and honors explicit assignment. |
| Rollback strategy | Retain previous policy behind a reversible application switch. |
| Proposed implementation stage | 2 |
| Decision | CONSOLIDATE |

[frontend/src/pages/CreateTicketPage.tsx:493](../../frontend/src/pages/CreateTicketPage.tsx#L493)

## MIH-008

**Ticket form rules span client and server validation**

| Field | Evidence or decision |
|---|---|
| Affected module | configuration |
| Category | Backend |
| Priority | P2 |
| Implementation status | Implemented |
| Evidence confidence | Confirmed |
| Code reference | def validate_required_ticket_fields |
| Current implementation | Server evaluates configured visibility and requirement and checks the actor's field permission. React also marks and validates fields. |
| Identified problem | The two presentations can drift as field definitions change. |
| Root cause | Metadata and form rendering have separate responsibilities. |
| Business impact | Field requirements may appear late if a client overlooks guidance. |
| Technical impact | Server-side enforcement remains authoritative for the covered employee path. |
| Recommended improvement | Keep API validation and add a metadata-driven UI/API contract matrix. |
| Alternative approaches | Centralize adapters per form section if real divergence is demonstrated. |
| Dependencies | Ticket creation, IAM, Localization |
| Estimated implementation effort | 2–4 days |
| Refactoring risk | Low |
| Required regression tests | Assigned engineer default, missing selection, no assignment permission, settings read/write. |
| Acceptance criteria | HTTP validation and UI guidance agree for the same role and configuration. |
| Rollback strategy | Revert UI and contract harness separately. |
| Proposed implementation stage | 1 |
| Decision | KEEP |

[backend/app/modules/configuration/ticket_form.py:89](../../backend/app/modules/configuration/ticket_form.py#L89)

## MIH-009

**Discovery totals have drifted from the current tree**

| Field | Evidence or decision |
|---|---|
| Affected module | platform |
| Category | Documentation |
| Priority | P2 |
| Implementation status | Needs Improvement |
| Evidence confidence | Confirmed |
| Code reference | 317 |
| Current implementation | The snapshot lists 317 migration declarations. Current extraction finds 324 revisions. |
| Identified problem | Planning documents can point to stale module surfaces. |
| Root cause | Generated discovery is stored as a point-in-time snapshot. |
| Business impact | Impact analysis may omit newer work. |
| Technical impact | Inventory conventions also differ, including local route decorators versus mounted routes. |
| Recommended improvement | Label every inventory with scope, generation date and counting method. |
| Alternative approaches | Generate inventories as a CI artifact. |
| Dependencies | Discovery generator, Release notes |
| Estimated implementation effort | 1–2 days |
| Refactoring risk | Low |
| Required regression tests | Reconcile head and module/route counts with the same definition. |
| Acceptance criteria | Reports carry generation metadata and differences are explainable. |
| Rollback strategy | Keep earlier snapshots available as historical records. |
| Proposed implementation stage | 1 |
| Decision | IMPROVE |

[docs/engineering/discovery/summary_counts.json:8](../../docs/engineering/discovery/summary_counts.json#L8)

## MIH-010

**Backup verification and restore rehearsal serve different guarantees**

| Field | Evidence or decision |
|---|---|
| Affected module | configuration |
| Category | Operations |
| Priority | P1 |
| Implementation status | Not Verified |
| Evidence confidence | Requires Runtime Verification |
| Code reference | RESTORE VERIFYONLY |
| Current implementation | Application backup uses COPY_ONLY and checksum verification. |
| Identified problem | Repository backup verification alone cannot establish recovery time, data completeness or attachment consistency. |
| Root cause | Restore performance and environment dependencies require execution evidence. |
| Business impact | Recovery objectives remain unconfirmed by this audit. |
| Technical impact | A verified backup is one input to recovery. |
| Recommended improvement | Rehearse approved isolated recovery with attachment restoration and version pairing. |
| Alternative approaches | Use existing documented rehearsals if their dates, scope and results apply. |
| Dependencies | SQL Server, IIS, File storage, Recovery runbook |
| Estimated implementation effort | 2–4 days |
| Refactoring risk | Medium |
| Required regression tests | Restore to isolated SQL Server, attachment parity, expected schema/runtime, operational timing. |
| Acceptance criteria | Approved RPO and RTO are measured with evidence and named owners. |
| Rollback strategy | Dispose of the isolated environment under a separately approved procedure. |
| Proposed implementation stage | 1 |
| Decision | INVESTIGATE |

[backend/app/modules/configuration/service.py:176](../../backend/app/modules/configuration/service.py#L176)

## MIH-011

**Migration head is statically identifiable**

| Field | Evidence or decision |
|---|---|
| Affected module | platform |
| Category | Database |
| Priority | P2 |
| Implementation status | Implemented |
| Evidence confidence | Confirmed |
| Code reference | 0324_shift_type_icons |
| Current implementation | AST extraction finds a single head across 324 revision declarations. |
| Identified problem | Metadata inventory alone does not prove replay or live schema parity. |
| Root cause | DDL and production compatibility require an engine and deployment artifacts. |
| Business impact | An incompatible pair can interrupt release or rollback. |
| Technical impact | Revision graph evidence is available for a repeatable release check. |
| Recommended improvement | Keep the compatibility gate and confirm previous-head upgrade on SQL Server. |
| Alternative approaches | Use metadata snapshots as a comparative drift report. |
| Dependencies | Alembic, DB compatibility checks, IIS rollback |
| Estimated implementation effort | 1–2 days |
| Refactoring risk | Low |
| Required regression tests | Blank install, prior-head upgrade, temporary server rollback rehearsal. |
| Acceptance criteria | Head and expected schema agree across build, migration and app health checks. |
| Rollback strategy | Follow release-specific schema/runtime pairing. |
| Proposed implementation stage | 1 |
| Decision | KEEP |

[backend/alembic/versions/0324_shift_type_icons.py:7](../../backend/alembic/versions/0324_shift_type_icons.py#L7)

## MIH-012

**Home planner requests full calendar-window datasets**

| Field | Evidence or decision |
|---|---|
| Affected module | home |
| Category | Performance |
| Priority | P2 |
| Implementation status | Needs Improvement |
| Evidence confidence | Probable |
| Code reference | home-planner-shifts |
| Current implementation | Planner requests shift rows for a date range and operations for the same window, then filters by day. |
| Identified problem | Expanded ranges may make list work and payloads grow with staffing density. |
| Root cause | Calendar processing is partly done in the client. |
| Business impact | Busy monthly views may become less responsive. |
| Technical impact | No runtime latency or payload samples were collected. |
| Recommended improvement | Measure range payload and rendering before introducing API changes. Group rows by day once if warranted. |
| Alternative approaches | Retain current behavior for normal ranges and cap custom ranges if evidence supports it. |
| Dependencies | Shift calendar, Internal operations, React Query |
| Estimated implementation effort | 1–3 days after measurement |
| Refactoring risk | Low |
| Required regression tests | Day/week/month, overnight shift behavior, empty range and timezone boundaries. |
| Acceptance criteria | Agreed payload and rendering budgets are met without removing visible shifts. |
| Rollback strategy | Restore previous calendar derivation. |
| Proposed implementation stage | 2 |
| Decision | INVESTIGATE |

[frontend/src/components/HomeOperations.tsx:161](../../frontend/src/components/HomeOperations.tsx#L161)

## MIH-013

**Primary API already sets protective response headers**

| Field | Evidence or decision |
|---|---|
| Affected module | platform |
| Category | Security |
| Priority | P2 |
| Implementation status | Implemented |
| Evidence confidence | Confirmed |
| Code reference | frame-ancestors |
| Current implementation | Middleware supplies API CSP, no-store and content-type protections. |
| Identified problem | Effective policy on frontend documents, error pages and service worker scope needs separate verification. |
| Root cause | Frontend IIS and application response headers come from separate layers. |
| Business impact | Protection may vary by response path. |
| Technical impact | Source inspection cannot verify production proxy behavior. |
| Recommended improvement | Keep existing headers and validate a representative response matrix in approved staging. |
| Alternative approaches | Apply consolidated headers only after verifying portal, public links and assistant behavior. |
| Dependencies | IIS, SPA, PWA, Public routes |
| Estimated implementation effort | 1–2 days |
| Refactoring risk | Low |
| Required regression tests | Entry HTML, API errors, public links, manifests and cache behavior. |
| Acceptance criteria | Actual response headers agree with approved policy for every response class. |
| Rollback strategy | Restore last known IIS header policy. |
| Proposed implementation stage | 1 |
| Decision | KEEP |

[backend/app/main.py:276](../../backend/app/main.py#L276)
