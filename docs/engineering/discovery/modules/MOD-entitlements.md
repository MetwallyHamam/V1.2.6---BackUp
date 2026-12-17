# Entitlements

**MOD-entitlements** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/entitlement-approvals · **list_approvals** · API-c2f87306feb1 · [backend/app/modules/entitlements/routes.py:93](../../../../backend/app/modules/entitlements/routes.py#L93)
- POST /api/v1/entitlement-approvals · **create_approval** · API-8615b29c6da0 · [backend/app/modules/entitlements/routes.py:49](../../../../backend/app/modules/entitlements/routes.py#L49)
- POST /api/v1/entitlement-approvals/expire-overdue · **expire_overdue_approvals** · API-4f984a9c6c15 · [backend/app/modules/entitlements/routes.py:197](../../../../backend/app/modules/entitlements/routes.py#L197)
- GET /api/v1/entitlement-approvals/groups · **list_groups** · API-207709c83f63 · [backend/app/modules/entitlements/routes.py:257](../../../../backend/app/modules/entitlements/routes.py#L257)
- POST /api/v1/entitlement-approvals/groups · **create_group** · API-fdf58319ecb8 · [backend/app/modules/entitlements/routes.py:270](../../../../backend/app/modules/entitlements/routes.py#L270)
- POST /api/v1/entitlement-approvals/{approval_id}/consume · **consume_approval** · API-ebca5cc565a4 · [backend/app/modules/entitlements/routes.py:168](../../../../backend/app/modules/entitlements/routes.py#L168)
- POST /api/v1/entitlement-approvals/{approval_id}/decision · **decide_approval** · API-7907db270e9d · [backend/app/modules/entitlements/routes.py:107](../../../../backend/app/modules/entitlements/routes.py#L107)
- POST /api/v1/entitlement-approvals/{approval_id}/reminder · **remind_approvers** · API-70e3980624d5 · [backend/app/modules/entitlements/routes.py:211](../../../../backend/app/modules/entitlements/routes.py#L211)
- POST /api/v1/entitlement-approvals/{approval_id}/revoke · **revoke_approval** · API-7a7fdbae205d · [backend/app/modules/entitlements/routes.py:184](../../../../backend/app/modules/entitlements/routes.py#L184)

## Data ownership and dependencies

- Tables: DB-approval_groups, DB-approval_group_members, DB-entitlement_approvals, DB-entitlement_approval_history
- Imports from: MOD-configuration, MOD-iam, MOD-notifications, MOD-tickets
- Imported by: MOD-contracts, MOD-home, MOD-outlook_email, MOD-platform, MOD-tickets

## Source index

- [backend/app/modules/entitlements/__init__.py](../../../../backend/app/modules/entitlements/__init__.py)
- [backend/app/modules/entitlements/approval_service.py](../../../../backend/app/modules/entitlements/approval_service.py)
- [backend/app/modules/entitlements/decision_service.py](../../../../backend/app/modules/entitlements/decision_service.py)
- [backend/app/modules/entitlements/models.py](../../../../backend/app/modules/entitlements/models.py)
- [backend/app/modules/entitlements/routes.py](../../../../backend/app/modules/entitlements/routes.py)
- [backend/app/modules/entitlements/schemas.py](../../../../backend/app/modules/entitlements/schemas.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 9. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: entitlement_approval.decide, entitlement_approval.manage, entitlement_approval.request, entitlement_approval.view
- Browser consumers linked by request template: [frontend/src/components/HomeOperations.tsx](../../../../frontend/src/components/HomeOperations.tsx), [frontend/src/pages/ContractTemplatesPage.tsx](../../../../frontend/src/pages/ContractTemplatesPage.tsx), [frontend/src/pages/TicketsPage.tsx](../../../../frontend/src/pages/TicketsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_contract_entitlements.py](../../../../backend/app/tests/test_contract_entitlements.py), [backend/app/tests/test_entitlement_approvals.py](../../../../backend/app/tests/test_entitlement_approvals.py), [backend/app/tests/test_entitlement_decisions.py](../../../../backend/app/tests/test_entitlement_decisions.py), [backend/app/tests/test_visit_entitlements.py](../../../../backend/app/tests/test_visit_entitlements.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-approval_group_members | 4 | MOD-entitlements, MOD-tickets | [backend/app/modules/entitlements/models.py:32](../../../../backend/app/modules/entitlements/models.py#L32) |
| DB-approval_groups | 6 | MOD-contracts, MOD-entitlements | [backend/app/modules/entitlements/models.py:21](../../../../backend/app/modules/entitlements/models.py#L21) |
| DB-entitlement_approval_history | 7 | MOD-entitlements, MOD-tickets | [backend/app/modules/entitlements/models.py:82](../../../../backend/app/modules/entitlements/models.py#L82) |
| DB-entitlement_approvals | 30 | MOD-entitlements, MOD-home, MOD-tickets | [backend/app/modules/entitlements/models.py:42](../../../../backend/app/modules/entitlements/models.py#L42) |
