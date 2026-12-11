# Test and acceptance plan

## Test layers

- Unit: policies, scoring, graph validation, calendars, health and gate evaluators.
- API/service: transaction, idempotency, optimistic concurrency, validation and authorization.
- Migration: clean install, representative upgrade, ambiguous-data reconciliation and downgrade/roll-forward procedure on SQL Server.
- Frontend: forms, loading/empty/error states, permissions, responsive layout, keyboard/focus, RTL and API integration.
- End-to-end: role-separated journeys with internal, multi-account and partial-scope projects.
- Regression: tickets, SLA, contracts, portal, UAT, deployment, Support handover and existing project workflows.
- Non-functional: query plans, pagination/export bounds, concurrency, OWASP-oriented security and accessibility.

## Acceptance trace groups

| Test IDs | Prompt scenarios | Primary requirements |
|---|---|---|
| AT-001–005 | 1–5 | FR-001/003/004 |
| AT-006–010 | 6–10 | FR-002/005 |
| AT-011–015 | 11–15 | FR-005–007 |
| AT-016–020 | 16–20 | FR-007–009 |
| AT-021–025 | 21–25 | FR-008–011 |
| AT-026–030 | 26–30 | FR-012–014 |
| AT-031–035 | 31–35 | FR-014–016 |
| AT-036–040 | 36–40 | FR-016–020 and regression |

Each AT ID inherits the same-numbered mandatory scenario from the source brief. Before implementation, expand it into Given/When/Then data, identities, expected audit/notification records and rollback/reset steps.

## Release gates

All changed-module tests pass; full backend/frontend regression passes; SQL Server migration rehearsal passes; no unresolved critical security/accessibility defect; permission matrix passes with distinct users; performance budgets are met; docs and rollback are reviewed; product owner signs mapped acceptance evidence.

## Phase 0 validation

Documentation consistency checks only. Application tests are intentionally not run because no runtime code changed and Phase 0 does not claim runtime verification.
