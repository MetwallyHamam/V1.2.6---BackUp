# Client Portal

**MOD-client_portal** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/portal/announcements · **announcements** · API-12e8ec5b6f36 · [backend/app/modules/client_portal/routes.py:1644](../../../../backend/app/modules/client_portal/routes.py#L1644)
- GET /api/v1/portal/callers · **list_portal_callers** · API-4021214b3e2b · [backend/app/modules/client_portal/routes.py:412](../../../../backend/app/modules/client_portal/routes.py#L412)
- POST /api/v1/portal/callers · **create_portal_caller** · API-565332f9a3e3 · [backend/app/modules/client_portal/routes.py:428](../../../../backend/app/modules/client_portal/routes.py#L428)
- GET /api/v1/portal/catalog · **get_portal_catalog** · API-a17a677e6797 · [backend/app/modules/client_portal/routes.py:482](../../../../backend/app/modules/client_portal/routes.py#L482)
- GET /api/v1/portal/change-requests · **list_portal_change_requests** · API-d7df53cabc22 · [backend/app/modules/client_portal/routes.py:1054](../../../../backend/app/modules/client_portal/routes.py#L1054)
- GET /api/v1/portal/client-profile · **get_portal_client_profile** · API-c18ffcc3c001 · [backend/app/modules/client_portal/routes.py:196](../../../../backend/app/modules/client_portal/routes.py#L196)
- GET /api/v1/portal/client-profile/working-hours · **get_portal_working_hours** · API-0602e904cc01 · [backend/app/modules/client_portal/routes.py:178](../../../../backend/app/modules/client_portal/routes.py#L178)
- GET /api/v1/portal/contract-insights · **portal_contract_insights** · API-e48d4c718317 · [backend/app/modules/client_portal/routes.py:611](../../../../backend/app/modules/client_portal/routes.py#L611)
- GET /api/v1/portal/contract-report.xlsx · **export_portal_contract_report** · API-1eb6148eeab9 · [backend/app/modules/client_portal/routes.py:923](../../../../backend/app/modules/client_portal/routes.py#L923)
- GET /api/v1/portal/contracts/{contract_id} · **portal_contract** · API-e4d02255cc4e · [backend/app/modules/client_portal/routes.py:103](../../../../backend/app/modules/client_portal/routes.py#L103)
- GET /api/v1/portal/tickets · **list_portal_tickets** · API-54af20407879 · [backend/app/modules/client_portal/routes.py:1090](../../../../backend/app/modules/client_portal/routes.py#L1090)
- POST /api/v1/portal/tickets · **create_portal_ticket** · API-598bb4523abd · [backend/app/modules/client_portal/routes.py:1284](../../../../backend/app/modules/client_portal/routes.py#L1284)
- GET /api/v1/portal/tickets/export.xlsx · **export_portal_tickets** · API-52d4ec96a8bf · [backend/app/modules/client_portal/routes.py:1171](../../../../backend/app/modules/client_portal/routes.py#L1171)
- GET /api/v1/portal/tickets/{ticket_id} · **get_portal_ticket** · API-f0944fa9d222 · [backend/app/modules/client_portal/routes.py:1357](../../../../backend/app/modules/client_portal/routes.py#L1357)
- GET /api/v1/portal/tickets/{ticket_id}/comments · **list_portal_comments** · API-346e4cf81641 · [backend/app/modules/client_portal/routes.py:1451](../../../../backend/app/modules/client_portal/routes.py#L1451)
- POST /api/v1/portal/tickets/{ticket_id}/comments · **create_portal_comment** · API-b6fa5598f239 · [backend/app/modules/client_portal/routes.py:1474](../../../../backend/app/modules/client_portal/routes.py#L1474)
- POST /api/v1/portal/tickets/{ticket_id}/confirm · **confirm_resolution** · API-7652e747e2a8 · [backend/app/modules/client_portal/routes.py:1521](../../../../backend/app/modules/client_portal/routes.py#L1521)
- POST /api/v1/portal/tickets/{ticket_id}/reopen · **reopen_ticket** · API-2064165e3c99 · [backend/app/modules/client_portal/routes.py:1567](../../../../backend/app/modules/client_portal/routes.py#L1567)
- GET /api/v1/portal/tickets/{ticket_id}/satisfaction · **portal_ticket_satisfaction** · API-71e54e5bb433 · [backend/app/modules/client_portal/routes.py:1611](../../../../backend/app/modules/client_portal/routes.py#L1611)
- POST /api/v1/portal/tickets/{ticket_id}/satisfaction · **submit_portal_ticket_satisfaction** · API-3339ca8c760b · [backend/app/modules/client_portal/routes.py:1630](../../../../backend/app/modules/client_portal/routes.py#L1630)
- GET /api/v1/portal/tickets/{ticket_id}/service-advisories · **get_portal_ticket_service_advisories** · API-9ad5bccb9177 · [backend/app/modules/client_portal/routes.py:1376](../../../../backend/app/modules/client_portal/routes.py#L1376)
- GET /api/v1/portal/training-materials · **portal_training_materials** · API-56654562bc90 · [backend/app/modules/client_portal/routes.py:117](../../../../backend/app/modules/client_portal/routes.py#L117)

## Data ownership and dependencies

- Tables: No mapped table identified.
- Imports from: MOD-clients, MOD-contracts, MOD-iam, MOD-knowledge_base, MOD-onboarding, MOD-service_management, MOD-sla, MOD-tickets, MOD-uat
- Imported by: MOD-platform, MOD-reports

## Source index

- [backend/app/modules/client_portal/__init__.py](../../../../backend/app/modules/client_portal/__init__.py)
- [backend/app/modules/client_portal/routes.py](../../../../backend/app/modules/client_portal/routes.py)
- [backend/app/modules/client_portal/schemas.py](../../../../backend/app/modules/client_portal/schemas.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 22. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: portal.caller.manage, portal.client_profile.view, portal.training.view, ticket.comment.public, ticket.create, ticket.reopen
- Browser consumers linked by request template: [frontend/src/pages/CreateChangeRequestPage.tsx](../../../../frontend/src/pages/CreateChangeRequestPage.tsx), [frontend/src/pages/EditClientPage.tsx](../../../../frontend/src/pages/EditClientPage.tsx), [frontend/src/pages/PortalClientProfilePage.tsx](../../../../frontend/src/pages/PortalClientProfilePage.tsx), [frontend/src/pages/PortalCreateTicketPage.tsx](../../../../frontend/src/pages/PortalCreateTicketPage.tsx), [frontend/src/pages/PortalDashboardPage.tsx](../../../../frontend/src/pages/PortalDashboardPage.tsx), [frontend/src/pages/PortalTicketDetailPage.tsx](../../../../frontend/src/pages/PortalTicketDetailPage.tsx), [frontend/src/pages/PortalTicketsPage.tsx](../../../../frontend/src/pages/PortalTicketsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_client_portal.py](../../../../backend/app/tests/test_client_portal.py)
