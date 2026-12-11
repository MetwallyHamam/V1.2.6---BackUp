# Functional gap analysis

Legend: **Reuse** = adequate base; **Enhance** = material base exists; **Missing** = new capability; **Decision** = product policy required.

| ID | Requirement domain | Status | Evidence/current capability | Required outcome | Priority |
|---|---|---|---|---|---|
| GAP-001 | Customer hierarchy | Enhance | Account/organization/client/branch exist | Canonical project delivery scope across accounts, clients, branches and products | P0 |
| GAP-002 | Project request/demand | Missing | Wizard creates projects; no governed request funnel proven | Request, scoring, approval, conversion and duplicate controls | P1 |
| GAP-003 | Portfolio/program | Missing | Portfolio summary/analytics exist | Programs, scenarios, dependencies, objectives and prioritization | P3 |
| GAP-004 | Lifecycle | Enhance | Configured transitions/hold/resume/history exist | Type-specific stage/gate configuration and separation of duties | P0 |
| GAP-005 | Project types/templates | Enhance | Versioned plan templates exist | Type policy, required artifacts, gates and effective versioning | P1 |
| GAP-006 | Wizard/drafts | Reuse/Enhance | Seven-step wizard and per-user versioned draft | Multi-account scope, contractual authorization and validation summaries | P0 |
| GAP-007 | WBS | Enhance | Phases, tasks, dependencies, work packages | Hierarchy, deliverable linkage, constraint and circular-dependency hardening | P1 |
| GAP-008 | Scheduling | Enhance | Milestones, baselines and revisions | Calendars, critical path, forecast and schedule performance | P1 |
| GAP-009 | Commitments | Missing | Assignment/intake dates are partial substitutes | Versioned commitments, partial acceptance and alternative dates | P1 |
| GAP-010 | Customer readiness | Missing | Handover/readiness concepts are late-stage | Scope-level prerequisites, evidence, ownership and delay attribution | P1 |
| GAP-011 | RAID | Enhance | Generic register and blockers exist | Typed risk/issue/assumption/dependency model, scoring and escalation | P2 |
| GAP-012 | Change management | Enhance | Service change workflow and schedule revisions exist | Project change request with impact, baseline effects and approvals | P2 |
| GAP-013 | Resource/capacity | Enhance | Membership-based 40-hour forecast | People/skills/calendars/leave/competing work/Support protection | P1 |
| GAP-014 | Collaboration | Enhance | Requests, response, events and ticket links | Typed SLA, acceptance/rework, escalation, dependencies and dedupe | P1 |
| GAP-015 | Requirements traceability | Missing | No end-to-end requirement chain proven | Requirement → deliverable/task/test/UAT/change/acceptance trace | P2 |
| GAP-016 | Deliverables | Missing | Evidence and delivery submission exist | Deliverable versions, acceptance criteria, review and rejection | P2 |
| GAP-017 | Communications | Missing | Notifications/comments exist | Stakeholders, meetings, MOM, decisions and communication plan | P2 |
| GAP-018 | QA/UAT | Enhance | Mature independent UAT module | Project delivery-scope association and configurable gates | P0 |
| GAP-019 | Deployment | Enhance | Mature plans/issues/rollback | Project scope association, authorization gates and partial deployment | P0 |
| GAP-020 | Hypercare | Enhance | Stabilization begins at Support activation | Configurable scope-level hypercare, ownership and exit criteria | P2 |
| GAP-021 | Support handover | Decision/Enhance | Formal and legacy workflows coexist | Canonical routing and compatibility adapter | P0 |
| GAP-022 | Closure/PIR | Enhance | Stabilization completion closes project | Full closure gates, archive, lessons and benefit review | P2 |
| GAP-023 | Financial/commercial | Missing/Integrate | Contract finance exists outside project core | Budget/cost/revenue/forecast with restricted visibility | P3 |
| GAP-024 | Control center | Enhance | Attention/readiness/delivery exception queues exist | Unified deduplicated exception model and action queue | P2 |
| GAP-025 | Progress/health | Enhance | Weighted task progress and KPI dictionary exist | Independent dimensions, configurable weights, missing-data semantics | P2 |
| GAP-026 | PM assistant | Missing | Local AI/support assistant infrastructure exists | Permission-filtered, cited recommendations; no autonomous approvals | P3 |
| GAP-027 | Navigation/Project 360 | Enhance | Multiple project pages/workspace exist | Role-aware consolidated workspace without menu explosion | P1 |
| GAP-028 | RBAC/approvals | Enhance/Verify | Permission-code backend enforcement | Membership/scope/finance/document rules and effective-grant tests | P0 |
| GAP-029 | Notifications | Enhance | Notification infrastructure exists | Project events, preference, escalation and idempotent dedupe | P2 |
| GAP-030 | KPI dashboards | Enhance | Project/executive/readiness analytics exist | Definition-complete, drillable, permission-scoped dashboards | P2 |

## Cross-cutting conflicts

- Identity: `client_id` is insufficient for multi-account/multi-site delivery.
- Parentage: customer correlation must not substitute for a project delivery-scope foreign key.
- Workflow: stage, gate and approval concepts must be separated; status alone is not authorization.
- Handover: two live families cannot be merged destructively.
- Calculations: nominal estimates must be labelled and must not be presented as committed capacity.
- Permissions: seeded profiles are defaults, not proof of effective runtime access.

## Required verification before Phase 1 migrations

Inspect production-like row counts/null rates, duplicate natural keys, orphan links, active profile grants, customer hierarchy edge cases, existing handover usage, UAT/deployment correlation quality and SQL Server index/query plans.
