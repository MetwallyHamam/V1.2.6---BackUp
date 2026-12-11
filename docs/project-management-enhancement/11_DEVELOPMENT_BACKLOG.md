# Prioritized development backlog

Status values reflect Phase 0 only: Existing/Enhance or Missing. Complexity: S/M/L/XL.

## E-01 — Canonical delivery scope (P0, XL)

- Business objective: BR-001/002; enable internal and true multi-customer/site/product projects.
- Current: **Enhance**; branch/product/module scopes exist but no canonical combined scope.
- Required: scope aggregate, identity rules, reconciliation and access policy.
- Modules: CRM, contracts, projects, IAM. DB: additive scope table/FKs/indexes. API: scope CRUD/options. UI: wizard/scope switcher.
- Dependencies: D-001/D-002. Risks: ambiguous historical mapping and access leakage.
- Acceptance: scenarios 1–3, 7, 38–40; deterministic records migrate, ambiguous ones are reported.

## E-02 — Authorization and customer readiness gates (P0, L)

- Objective: BR-001/007; prevent execution without required commercial/customer readiness.
- Current: **Missing/Integrate**; contracts and late handover readiness exist separately.
- Required: versioned prerequisites, evidence, blocking/waiver and delay attribution.
- Modules: contracts, projects, documents, audit. DB: readiness/gate evaluation. API/UI: checklist and gate explanation.
- Dependencies: E-01, D-003. Risks: policy ambiguity. Acceptance: scenarios 6, 20–22.

## E-03 — Demand and resilient initiation (P1, L)

- Objective: BR-003. Current: **Enhance**; draft wizard exists, governed request funnel does not.
- Required: request scoring/approval/conversion, duplicate/idempotency protection, draft compatibility.
- Modules: projects, approvals, notifications. DB: requests/decisions. API/UI: Request Center and conversion.
- Dependencies: E-01/E-04. Risks: duplicate project creation. Acceptance: scenarios 4–5.

## E-04 — Project type/lifecycle/approval configuration (P0, XL)

- Objective: BR-003. Current: **Enhance**; transitions and templates exist.
- Required: versioned types, stages, transitions, gates, approval thresholds and SoD.
- Modules: projects, IAM, audit. DB: effective version tables. API/UI: configuration and capabilities.
- Dependencies: D-003/D-004. Risks: over-configuration. Acceptance: unauthorized transitions fail and existing projects retain behavior.

## E-05 — WBS, scheduling and baseline hardening (P1, L)

- Objective: BR-004. Current: **Enhance**.
- Required: task hierarchy, constraints, circular-graph validation, calendars, critical path and forecast.
- Modules: projects. DB: hierarchy/constraint/calendar links. API/UI: WBS/Gantt/Kanban.
- Dependencies: E-04/E-07. Risks: performance and date semantics. Acceptance: scenarios 8–11.

## E-06 — Commitment management (P1, L)

- Objective: BR-004. Current: **Missing/partial intake dates**.
- Required: versioned scope/date/effort commitments, partial acceptance, alternatives and variance.
- Modules: projects, implementation, notifications. DB/API/UI: commitments and decisions.
- Dependencies: E-01/E-05/E-07, D-005. Risks: conflicting authority. Acceptance: scenarios 12–15, 36.

## E-07 — Resource and capacity planning (P1, XL)

- Objective: BR-005. Current: **Enhance**; nominal members × 40h forecast.
- Required: skills, calendars, leave, shifts, competing work, tentative/confirmed allocation and Support protection.
- Modules: workforce, operations, projects. DB: calendar/allocation. API/UI: planner/capacity.
- Dependencies: D-006. Risks: false precision and query cost. Acceptance: scenarios 15–17.

## E-08 — Customer readiness (P1, L)

- Objective: BR-007. Current: **Missing as pre-execution scope workflow**.
- Required: templates, evidence, owner, due date, block/waive, customer-delay measurement.
- Modules: projects, portal, documents. Dependencies: E-01/E-02.
- Risks: portal exposure. Acceptance: scenarios 20–22, 38.

## E-09 — Cross-department collaboration lifecycle (P1, M)

- Objective: BR-006. Current: **Enhance**.
- Required: typed requests, commitments, requester acceptance/rework, escalation, dedupe and task dependencies.
- Modules: projects, tickets, notifications. DB: extend request/event history. API/UI: inbox and project panel.
- Dependencies: E-06. Risks: status migration. Acceptance: scenarios 17–19.

## E-10 — RAID, meetings, decisions and change control (P2, XL)

- Objective: BR-009. Current: **Enhance/fragmented**.
- Required: typed RAID, scoring, MOM/actions/decisions, project change impact/approval/baseline application.
- Modules: projects, service management, documents. Dependencies: E-04/E-05.
- Risks: duplication with service change. Acceptance: scenarios 23, 34.

## E-11 — Requirements, deliverables and traceability (P2, XL)

- Objective: BR-009. Current: **Missing except evidence/tasks/tests**.
- Required: versioned requirements/deliverables, acceptance criteria/review and trace graph/report.
- Modules: projects, UAT, documents. Dependencies: E-01/E-05.
- Risks: uncontrolled generic links. Acceptance: scenarios 24–25.

## E-12 — Project-linked UAT and deployment (P0, XL)

- Objective: BR-007. Current: **Enhance**; mature modules, weak project parentage and optional UAT deployment.
- Required: scope FKs, configurable release gate, partial delivery, rollback/validation evidence.
- Modules: projects, UAT, deployment, tickets. DB: nullable links then backfill. API/UI: integrated quality/release tabs.
- Dependencies: E-01/E-04, D-007. Risks: blocking existing release workflows. Acceptance: scenarios 26–29.

## E-13 — Hypercare and Support transition (P0/P2, XL)

- Objective: BR-008. Current: **Enhance/Decision**; stabilization and two handovers exist.
- Required: explicit scope hypercare, ownership, metrics, conditional handover and compatibility routing.
- Modules: projects, project_handovers, Support, SLA. Dependencies: E-01/E-12, D-008.
- Risks: historical and onboarding dependencies. Acceptance: scenarios 30–33.

## E-14 — Closure and PIR (P2, M)

- Objective: BR-008/009. Current: **Enhance**.
- Required: configurable closure gates, residual transfer, archive, lessons and benefits review.
- Dependencies: E-10–E-13. Risks: premature closure. Acceptance: scenario 34.

## E-15 — Control center, progress and health (P2, XL)

- Objective: BR-010. Current: **Enhance**; KPI/readiness/exception bases exist.
- Required: deduplicated attention items, independent progress, versioned weights/thresholds, missing data and critical overrides.
- Modules: projects analytics, notifications. DB: configurations/snapshots/attention. API/UI: explainable drill-down.
- Dependencies: E-01/E-04/E-06–E-14. Risks: misleading metrics. Acceptance: scenarios 35–36.

## E-16 — Portfolio, programs and project financials (P3, XL)

- Objective: BR-010/013. Current: **Missing/partial analytics and contract finance**.
- Required: program/objective/dependency/scenario and budget/cost/revenue/forecast controls.
- Modules: projects, analytics, finance. Dependencies: E-15, D-009. Risks: financial exposure and data quality.
- Acceptance: scenarios 37–38 and auditable KPI definitions.

## E-17 — Project Manager Assistant (P3, L)

- Objective: BR-014. Current: **Missing; reusable local-AI platform**.
- Required: permission-filtered retrieval, source attribution, confidence and human-confirmed actions.
- Dependencies: stable APIs/E-15. Risks: hallucination/data leakage. Acceptance: recommendations are labelled and cannot mutate governance records.

## E-18 — Project 360 and navigation (P1, L)

- Objective: unified role-aware UX. Current: **Enhance**; multiple pages/workspaces exist.
- Required: shell/tabs, scope switcher, responsive/accessibility states and server capabilities.
- Dependencies: incremental with E-01 onward. Risks: oversized page/bundle. Acceptance: all related data reachable without unrelated-module search.

## E-19 — Notification and automation hardening (P2, M)

- Objective: reliable low-noise events. Current: **Enhance**.
- Required: project event catalog, idempotency/dedupe, preferences, reminders and escalation.
- Dependencies: domain epics. Risks: flooding/retry duplication. Acceptance: repeated detection yields one unresolved alert.

Every epic must add mapped test IDs, migration rehearsal evidence, API/frontend references and progress status before completion.
