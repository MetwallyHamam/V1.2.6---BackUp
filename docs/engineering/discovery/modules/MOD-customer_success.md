# Customer Success

**MOD-customer_success** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/customer-success/export · **export_results** · API-ca7adf09147a · [backend/app/modules/customer_success/routes.py:142](../../../../backend/app/modules/customer_success/routes.py#L142)
- GET /api/v1/customer-success/metadata · **metadata** · API-62f7b68e90b2 · [backend/app/modules/customer_success/routes.py:67](../../../../backend/app/modules/customer_success/routes.py#L67)
- GET /api/v1/customer-success/results · **results** · API-278a4f4f3eee · [backend/app/modules/customer_success/routes.py:76](../../../../backend/app/modules/customer_success/routes.py#L76)

## Data ownership and dependencies

- Tables: No mapped table identified.
- Imports from: MOD-clients, MOD-complaints, MOD-iam, MOD-service_checklists, MOD-tickets
- Imported by: MOD-platform

## Source index

- [backend/app/modules/customer_success/__init__.py](../../../../backend/app/modules/customer_success/__init__.py)
- [backend/app/modules/customer_success/routes.py](../../../../backend/app/modules/customer_success/routes.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 3. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: customer_success.export, customer_success.view
- Browser consumers linked by request template: [frontend/src/pages/CustomerSuccessPage.tsx](../../../../frontend/src/pages/CustomerSuccessPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_customer_success_scale.py](../../../../backend/app/tests/test_customer_success_scale.py)
