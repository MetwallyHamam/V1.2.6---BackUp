# Workflow and state transitions

## Design rule

Lifecycle stage, record status, approval decision and gate result are different concepts. Commands must not overload one field to represent all four.

## Proposed project lifecycle

`DRAFT → REQUESTED → APPROVED → PLANNING → BASELINED → IMPLEMENTATION → QUALITY → READY_FOR_DEPLOYMENT → DEPLOYED → HYPERCARE → HANDOVER → CLOSED`

Side states: `ON_HOLD`, `CANCELLED`, and `REJECTED`; resume returns to the recorded prior stage. Project types may omit stages only through an approved lifecycle version.

## Command invariant pattern

Every transition validates: current version/status, actor permission, project and customer scope, separation of duties, required approvals, blocking gate results and idempotency key. It updates state and writes transition/audit/notification data atomically.

## Critical gates

| Gate | Minimum default evidence | Override policy |
|---|---|---|
| Contract authorization | Active authorization for each required customer scope | Named commercial authority only |
| Baseline approval | Approved plan/schedule/commitment versions | No implicit override |
| Implementation acceptance | Accepted scope, dates and accountable team | Partial by delivery scope |
| Customer readiness | All blocking prerequisites satisfied/waived | Reasoned approval authority |
| UAT | Required tests/sign-offs and defect threshold | Configured exception authority |
| Deployment | UAT, rollback, approvals, resource window | No frontend-only override |
| Support handover | Documentation, ownership, training/readiness | Conditional with residual items |
| Closure | Delivered scopes transitioned, finance/docs/lessons complete | Sponsor/PMO per policy |

## Collaboration lifecycle

`DRAFT → SUBMITTED → ACCEPTED/REJECTED → IN_PROGRESS → COMPLETED → ACCEPTED_BY_REQUESTER` with `REWORK_REQUESTED → IN_PROGRESS`, cancellation and escalation. Completion is not requester acceptance.

## Deliverable lifecycle

`DRAFT → SUBMITTED → IN_REVIEW → ACCEPTED/REJECTED`; rejection creates a new version or rework cycle without erasing prior evidence.

## Compatibility

Existing statuses remain readable. A mapping layer translates them to the new stage model until records are reconciled. Unknown or ambiguous states are reported, never auto-advanced.
