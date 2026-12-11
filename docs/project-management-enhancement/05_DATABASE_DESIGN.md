# Database design proposal

No schema change is authorized by this document.

## Reuse unchanged

Projects, templates/versions, wizard drafts, project branch/product/module scope, departments, teams, phases, milestones, tasks, task dependencies, work logs, blockers, evidence, reviews, collaboration records, UAT, deployment, notifications, audit and both existing handover families remain in place.

## Proposed additive entities

| Entity | Purpose | Key constraints/indexes |
|---|---|---|
| `project_delivery_scopes` | Canonical internal/customer delivery unit | Unique `(project_id, scope_key)`; indexes on customer/site/product/status |
| `project_type_versions` | Effective-dated type and required policy | Unique code/version; immutable published version |
| `project_lifecycle_versions` | Stage/transition/gate policy | Unique lifecycle/version |
| `project_gate_evaluations` | Evidence-backed gate result | Index scope/gate/latest; immutable result history |
| `project_commitments` | Versioned date/scope/effort promise | Unique logical commitment/version; decision index |
| `project_readiness_items` | Prerequisite/owner/evidence/blocking status | Unique scope/template item |
| `project_calendar_assignments` | Working-calendar association | Effective-date overlap checks |
| `project_resource_allocations` | Person/role/skill/time-phased demand | Index person/date/status and project/date |
| `project_requirements` | Versioned requirement | Unique project requirement number |
| `project_trace_links` | Typed source/target trace | Unique source/type/target; self-link prohibited |
| `project_deliverables` | Versioned output and acceptance state | Unique project deliverable number |
| `project_deliverable_reviews` | Acceptance/rejection audit | Index deliverable/decision/date |
| `project_raid_items` | Typed RAID record | Unique project sequence; indexes type/severity/status/owner |
| `project_change_requests` | Project-level controlled change | Unique project change number; version column |
| `project_stakeholders` | Role/contact/influence/visibility | Scope-aware uniqueness |
| `project_meetings`, `project_actions`, `project_decisions` | Communication governance | Due/owner/status indexes |
| `project_health_snapshots` | Explainable calculated result | Unique project/as-of/config-version |
| `project_attention_items` | Deduplicated exception instance | Unique unresolved `dedupe_key` |

## Additive foreign keys

Add nullable `project_delivery_scope_id` first to UAT cycles, deployment plans, formal handover, relevant tasks/milestones/requirements/deliverables. Backfill only when mapping is deterministic. Unresolved rows remain null and enter reconciliation; constraints tighten only after acceptance.

## Concurrency and audit

Add integer `row_version` or equivalent optimistic token to commitment, allocation, change, deliverable review and gate command aggregates. Preserve existing audit mechanism and record actor, before/after or event payload, correlation ID and reason.

## SQL Server compatibility

Use named constraints, bounded indexed strings, filtered unique indexes only with a tested SQLite fallback, UTC-aware application normalization, and explicit downgrade/data-retention notes. Validate generated SQL and query plans on SQL Server 2022.
