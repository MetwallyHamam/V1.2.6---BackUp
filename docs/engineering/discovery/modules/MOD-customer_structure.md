# Customer Structure

**MOD-customer_structure** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/accounts · **list_accounts** · API-a73a38cd9dc8 · [backend/app/modules/customer_structure/routes.py:138](../../../../backend/app/modules/customer_structure/routes.py#L138)
- POST /api/v1/accounts · **create_account** · API-7595966d42f6 · [backend/app/modules/customer_structure/routes.py:165](../../../../backend/app/modules/customer_structure/routes.py#L165)
- PATCH /api/v1/accounts/{account_id} · **update_account** · API-dd47dd7f1c0a · [backend/app/modules/customer_structure/routes.py:181](../../../../backend/app/modules/customer_structure/routes.py#L181)
- GET /api/v1/customer-structure/{scope_type}/{scope_id}/department-policy · **get_department_policy** · API-c335fa9a8815 · [backend/app/modules/customer_structure/routes.py:345](../../../../backend/app/modules/customer_structure/routes.py#L345)
- PUT /api/v1/customer-structure/{scope_type}/{scope_id}/department-policy · **replace_department_policy** · API-3b40a7148e3f · [backend/app/modules/customer_structure/routes.py:377](../../../../backend/app/modules/customer_structure/routes.py#L377)
- POST /api/v1/customer-structure/{scope_type}/{scope_id}/department-policy/impact-preview · **preview_department_policy_impact** · API-8f20081c9abf · [backend/app/modules/customer_structure/routes.py:430](../../../../backend/app/modules/customer_structure/routes.py#L430)
- GET /api/v1/organizations · **list_organizations** · API-757dac396901 · [backend/app/modules/customer_structure/routes.py:206](../../../../backend/app/modules/customer_structure/routes.py#L206)
- POST /api/v1/organizations · **create_organization** · API-2def1abb0a8f · [backend/app/modules/customer_structure/routes.py:239](../../../../backend/app/modules/customer_structure/routes.py#L239)
- PATCH /api/v1/organizations/{organization_id} · **update_organization** · API-ea04ee37c8ba · [backend/app/modules/customer_structure/routes.py:265](../../../../backend/app/modules/customer_structure/routes.py#L265)
- POST /api/v1/organizations/{organization_id}/clients/bulk-assign · **bulk_assign_clients_to_organization** · API-ec91d6f6faaf · [backend/app/modules/customer_structure/routes.py:293](../../../../backend/app/modules/customer_structure/routes.py#L293)

## Data ownership and dependencies

- Tables: No mapped table identified.
- Imports from: MOD-clients, MOD-iam
- Imported by: MOD-platform, MOD-projects

## Source index

- [backend/app/modules/customer_structure/__init__.py](../../../../backend/app/modules/customer_structure/__init__.py)
- [backend/app/modules/customer_structure/policies.py](../../../../backend/app/modules/customer_structure/policies.py)
- [backend/app/modules/customer_structure/routes.py](../../../../backend/app/modules/customer_structure/routes.py)
- [backend/app/modules/customer_structure/schemas.py](../../../../backend/app/modules/customer_structure/schemas.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 10. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: client.manage, client.view, customer_structure.policy.manage, customer_structure.policy.view
- Browser consumers linked by request template: [frontend/src/components/ProjectCreationWizard.tsx](../../../../frontend/src/components/ProjectCreationWizard.tsx), [frontend/src/pages/ClientsPage.tsx](../../../../frontend/src/pages/ClientsPage.tsx), [frontend/src/pages/CustomerStructurePage.tsx](../../../../frontend/src/pages/CustomerStructurePage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_customer_structure.py](../../../../backend/app/tests/test_customer_structure.py), [frontend/src/test/CustomerStructurePage.test.ts](../../../../frontend/src/test/CustomerStructurePage.test.ts)
