# Phase 0 current-state assessment

Status: **Architecture approval required**  
Assessment date: 2026-11-27  
Evidence level: static repository inspection; no production-runtime claim is made.

## Executive conclusion

Support Hub is an established modular monolith, not a greenfield product. The safe strategy is to extend the existing FastAPI/SQLAlchemy/Alembic backend and React/MUI frontend, retaining the permission-code RBAC, audit, notification, customer, project, UAT, deployment, ticketing and handover foundations. Application code and schemas must not change until this Phase 0 pack is approved.

## Verified technical baseline

| Area | Current implementation | Assessment |
|---|---|---|
| Backend | Python 3.12+, FastAPI, SQLAlchemy 2, Pydantic, modular routes/services | Reuse |
| Database | SQL Server production; SQLite regression; 297 linear Alembic revisions through `0297_project_wizard_drafts` | Extend additively |
| Frontend | React 19, TypeScript, MUI 7, React Query, React Hook Form/Zod, i18n/RTL | Reuse design system |
| IAM | Permission-code RBAC with profile grants and allow/deny overrides; backend enforcement | Extend catalog only after effective-permission review |
| Customer model | Account/organization/client/branch and installation/coverage concepts | Enhance project association; do not duplicate |
| Project foundation | Wizard draft, templates/versions, projects, branch/product/module scope, departments/teams, phases, milestones, tasks, dependencies, baselines and revisions | Strong reusable core |
| Delivery | Intake, task execution, work logs, blockers, evidence, review and submission | Enhance commitments/capacity/gates |
| Governance | Project register and service-management change workflow | Reconcile into project RAID/change architecture |
| Collaboration | Project/task-scoped department requests, events, ticket history | Add acceptance/rework/escalation and typed policy |
| QA/UAT | Rich cycles, tests, attempts, defects, evidence, sign-off and portal | Link to project delivery scope |
| Deployment | Plans, products, steps, issues, evidence, rollback/finalization/sharing | Link and gate by project scope/UAT policy |
| Transition | Formal project Support handover plus legacy client-centered handover | Coexistence decision required |
| Analytics | KPI dictionary, projections, drill-down, executive portfolio and readiness queue | Extend with transparent health/versioned definitions |

## Existing source evidence

- Project domain: `backend/app/modules/projects/` and migrations 0287–0297.
- UAT/deployment: `backend/app/modules/uat/`.
- Legacy handover: `backend/app/modules/project_handovers/`.
- Service change/problem/major incident: `backend/app/modules/service_management/`.
- Frontend project surfaces: `ProjectManagementPage`, `ProjectWorkspacePage`, `ProjectSchedulePage`, `ProjectWorkPackagesPage`, `ProjectExecutionPage`, `ImplementationIntakePage`, `ProjectAnalyticsPage` and related components.
- Automated coverage includes seven backend `test_project*` files and nine frontend `Project*.test.*` files, in addition to UAT, deployment, IAM and service tests.

## Verified workflow today

Draft/resumable wizard → saved project → publish/intake → Implementation response → task execution/review → delivery submission → separately correlated UAT → optionally linked deployment → formal handover → Support activation/stabilization → closure.

The dashed joins are the principal architectural weakness: UAT and deployment do not use a project delivery-scope record as their authoritative parent.

## Material limitations

1. Multi-customer delivery is not represented by a canonical project-to-account/client/site/product scope aggregate.
2. UAT and deployment can be correlated by customer context but are not reliably project/scope children.
3. Nominal capacity uses membership count × 40 hours and ignores calendars, leave, Support coverage and competing work.
4. Collaboration completion cannot be rejected/reworked through a complete requester acceptance loop.
5. Formal and legacy handover models overlap.
6. Project request/demand, program, portfolio prioritization, financial control, traceability and formal deliverable acceptance are incomplete.
7. Health/progress requires configurable, explainable, missing-data-aware calculation and critical-gate overrides.
8. Runtime behavior, production data shape, effective user grants and migration performance remain unverified.

## Constraints and guardrails

- Preserve identifiers, history and existing API contracts.
- Prefer additive nullable columns/tables, backfill, dual-read/dual-write only where needed, then enforce constraints.
- Never infer a customer/account mapping silently.
- Backend authorization and transaction boundaries are mandatory.
- Existing ticket/SLA/Support behavior is a regression gate.
- No destructive migration or production deployment is authorized.

## Phase 0 exit recommendation

Approve the target architecture and backlog subject to the decisions in `15_DECISION_REGISTER.md`. Begin Phase 1 with an inventory/runtime verification spike and canonical delivery-scope foundation; do not begin portfolio, finance or assistant work first.
