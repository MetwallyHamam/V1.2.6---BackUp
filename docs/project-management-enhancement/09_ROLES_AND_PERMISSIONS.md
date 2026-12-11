# Roles and permissions

## Policy

Reuse existing IAM. Authorize by permission code plus contextual policy; never branch on profile display name. Seeded roles are defaults and require effective-grant verification before new codes are introduced.

## Context dimensions

Department, project membership, customer/account access, delivery scope, assignment ownership, approval authority, financial visibility, document classification and portal identity.

## Proposed permission families

| Family | Examples (final names subject to registry review) |
|---|---|
| Demand | request view/create/submit/review/approve/convert |
| Project | view/manage assigned/manage all/transition/close |
| Plan | WBS edit/baseline approve/schedule revise |
| Commitment | propose/accept/approve override |
| Capacity | view/team manage/allocation approve |
| Governance | RAID/change/decision/meeting/document operations |
| Quality/release | UAT gate/release approve/deploy/rollback |
| Transition | hypercare manage/handover review/accept/activate |
| Financial | summary view/detail view/manage/approve |
| Analytics | portfolio/health/KPI dictionary/export |

## Separation of duties defaults

Requester should not approve own demand; change author should not be sole approver; deployment executor should not be sole release approver; handover preparer should not self-accept for Support; financial approver must be distinct where thresholds require it.

## Verification matrix

Tests must use distinct identities for Top Management, PM/Coordinator, Implementation manager/engineer, QA, Support reviewer/acceptor, Finance, customer portal, vendor and administrator. Include deny overrides, expired grants, cross-customer access, non-member project access and protected financial/document fields.
