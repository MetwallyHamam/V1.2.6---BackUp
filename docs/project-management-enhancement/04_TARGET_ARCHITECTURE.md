# Target architecture

## Architecture decision

Retain the modular monolith. Add bounded project-management capabilities inside the existing application and database; do not introduce distributed services until measurable scale or isolation requirements justify them.

## Logical domains

```text
IAM/RBAC ──────────────────────────────────────────────────────────┐
Customer & Contract ─→ Project Demand ─→ Project Core ─→ WBS/Schedule
                               │              │            │
                               │      Delivery Scope       ├→ Capacity
                               │              │            ├→ Collaboration
                               │              ├→ Governance/Traceability
                               │              ├→ UAT ─→ Deployment
                               │              └→ Hypercare ─→ Support Handover
                               └──────── Analytics/Attention/Notifications
Audit, documents and integration policies span every domain. ─────┘
```

## Canonical aggregate boundaries

- `Project`: identity, type, lifecycle, ownership and commercial classification.
- `ProjectDeliveryScope`: the stable unit connecting account/organization/client/branch/product/module/environment. Internal scopes allow customer references to be null by explicit type policy.
- `ProjectPlanVersion`: WBS/schedule/baseline snapshot and approval metadata.
- `ProjectCommitment`: versioned promise for scope, dates, effort and accountable parties.
- `ProjectGateEvaluation`: immutable evaluation result plus evidence; a gate is not a status.
- `ProjectResourceAllocation`: person/role/skill/calendar demand across time.
- `ProjectRequirement` and `ProjectDeliverable`: traceable planning and acceptance aggregates.
- Existing UAT, deployment, notifications, audit and formal handover remain their own modules and gain delivery-scope links.

## Transaction and integration rules

1. Workflow commands run in one database transaction, validate optimistic version, permission, scope, gate and invariant, then append audit/outbox records.
2. Cross-module changes use application services, not frontend orchestration.
3. Existing notification tables are reused; an outbox/idempotency key is added only if current infrastructure cannot guarantee retry safety.
4. APIs remain under `/api/v1`; new resources are additive. Existing response shapes are preserved or versioned.
5. Read models may denormalize for dashboards, but source-of-truth records remain normalized and drillable.
6. SQL Server is authoritative; SQLite remains fast-test convenience and cannot certify SQL Server migrations.

## Security model

Authorization combines permission code, department scope, project membership, delivery scope/customer access, assignment ownership, approval authority and protected-field policy. Default deny is enforced in backend dependencies/services. Frontend hiding is usability only.

## UI architecture

Use a single Project 360 shell with overview and grouped tabs: Plan, Delivery, Governance, Quality & Release, Transition, Financials, Activity. Show contextual actions from server-provided capabilities. Reuse MUI tokens, query/error conventions, responsive patterns, Arabic/English and RTL support. Avoid a separate global route for every sub-capability.

## Non-functional targets

- Paginated/filterable list endpoints and indexed scope/status/date/owner queries.
- Optimistic concurrency on high-contention commands.
- No N+1 loading on Project 360.
- Accessible keyboard/focus behavior and WCAG-oriented contrast/labels.
- Full audit for governance commands and sensitive financial reads where policy requires.
- Export jobs or bounded streaming for large exports.

## Architecture gates

ADR approval is required for delivery-scope identity, lifecycle/gate ownership, UAT/deployment release policy, capacity calendar, handover coexistence and financial visibility before their schemas are finalized.
