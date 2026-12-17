# Reports

**MOD-reports** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/reports-center · **report_catalog** · API-27f8dd39c73d · [backend/app/modules/reports/dynamic_routes.py:341](../../../../backend/app/modules/reports/dynamic_routes.py#L341)
- GET /api/v1/reports-center/definitions · **report_definitions** · API-395cbca474f7 · [backend/app/modules/reports/dynamic_routes.py:353](../../../../backend/app/modules/reports/dynamic_routes.py#L353)
- POST /api/v1/reports-center/definitions · **create_report_definition** · API-bfa315bd9056 · [backend/app/modules/reports/dynamic_routes.py:361](../../../../backend/app/modules/reports/dynamic_routes.py#L361)
- PATCH /api/v1/reports-center/definitions/{report_id} · **update_report_definition** · API-4355b86e0ff6 · [backend/app/modules/reports/dynamic_routes.py:377](../../../../backend/app/modules/reports/dynamic_routes.py#L377)
- GET /api/v1/reports-center/filter-options/{source} · **report_filter_options** · API-60a4b4f5249f · [backend/app/modules/reports/dynamic_routes.py:119](../../../../backend/app/modules/reports/dynamic_routes.py#L119)
- POST /api/v1/reports-center/{code}/export.xlsx · **export_report** · API-f26c7593a40b · [backend/app/modules/reports/dynamic_routes.py:408](../../../../backend/app/modules/reports/dynamic_routes.py#L408)
- POST /api/v1/reports-center/{code}/run · **run_report** · API-0ad8ae13dc22 · [backend/app/modules/reports/dynamic_routes.py:395](../../../../backend/app/modules/reports/dynamic_routes.py#L395)
- GET /api/v1/reports/agent-kpis.xlsx · **export_agent_kpis** · API-145f2fc99298 · [backend/app/modules/reports/routes.py:108](../../../../backend/app/modules/reports/routes.py#L108)
- GET /api/v1/reports/client-profile · **preview_client_profile** · API-378cbda05b44 · [backend/app/modules/reports/client_profile.py:1096](../../../../backend/app/modules/reports/client_profile.py#L1096)
- GET /api/v1/reports/client-profile.docx · **export_client_profile** · API-f1feeb48796f · [backend/app/modules/reports/client_profile.py:1107](../../../../backend/app/modules/reports/client_profile.py#L1107)
- GET /api/v1/reports/operations · **operational_report** · API-5f456ecbe9f2 · [backend/app/modules/reports/operational.py:364](../../../../backend/app/modules/reports/operational.py#L364)
- GET /api/v1/reports/operations/achievements · **department_achievements** · API-e3d7ddb2d2a0 · [backend/app/modules/reports/operational.py:431](../../../../backend/app/modules/reports/operational.py#L431)
- GET /api/v1/reports/operations/achievements/evidence · **department_achievement_evidence** · API-2e32fbca669a · [backend/app/modules/reports/operational.py:472](../../../../backend/app/modules/reports/operational.py#L472)
- GET /api/v1/reports/operations/dashboard-inventory · **dashboard_inventory** · API-46f8350f0b4d · [backend/app/modules/reports/operational.py:376](../../../../backend/app/modules/reports/operational.py#L376)
- GET /api/v1/reports/operations/department-structure · **department_structure** · API-a9c1230a74ec · [backend/app/modules/reports/operational.py:389](../../../../backend/app/modules/reports/operational.py#L389)
- GET /api/v1/reports/operations/export.csv · **operational_export** · API-d6ecc844fb0e · [backend/app/modules/reports/operational.py:510](../../../../backend/app/modules/reports/operational.py#L510)
- POST /api/v1/reports/organization-profile · **preview** · API-2b40c611d1aa · [backend/app/modules/reports/organization_profile.py:408](../../../../backend/app/modules/reports/organization_profile.py#L408)
- GET /api/v1/reports/organization-profile/clients · **organization_clients** · API-357f138d5323 · [backend/app/modules/reports/organization_profile.py:87](../../../../backend/app/modules/reports/organization_profile.py#L87)
- POST /api/v1/reports/organization-profile/export · **export** · API-b84de63911cf · [backend/app/modules/reports/organization_profile.py:414](../../../../backend/app/modules/reports/organization_profile.py#L414)
- GET /api/v1/reports/organization-profile/organizations · **organizations** · API-029a768396e1 · [backend/app/modules/reports/organization_profile.py:69](../../../../backend/app/modules/reports/organization_profile.py#L69)
- GET /api/v1/reports/tickets.csv · **export_tickets** · API-aaf683758b72 · [backend/app/modules/reports/routes.py:279](../../../../backend/app/modules/reports/routes.py#L279)
- GET /api/v1/reports/tickets.xlsx/progress · **export_tickets** · API-785391f0a5fb · [backend/app/modules/reports/routes.py:280](../../../../backend/app/modules/reports/routes.py#L280)

## Data ownership and dependencies

- Tables: DB-dynamic_report_definitions
- Imports from: MOD-client_portal, MOD-clients, MOD-contracts, MOD-dashboards, MOD-iam, MOD-internal_operations, MOD-project_handovers, MOD-service_checklists, MOD-service_management, MOD-shifts, MOD-sla, MOD-tickets, MOD-uat, MOD-visits
- Imported by: MOD-clients, MOD-platform

## Source index

- [backend/app/modules/reports/__init__.py](../../../../backend/app/modules/reports/__init__.py)
- [backend/app/modules/reports/client_profile.py](../../../../backend/app/modules/reports/client_profile.py)
- [backend/app/modules/reports/dynamic_routes.py](../../../../backend/app/modules/reports/dynamic_routes.py)
- [backend/app/modules/reports/models.py](../../../../backend/app/modules/reports/models.py)
- [backend/app/modules/reports/operational.py](../../../../backend/app/modules/reports/operational.py)
- [backend/app/modules/reports/organization_profile.py](../../../../backend/app/modules/reports/organization_profile.py)
- [backend/app/modules/reports/routes.py](../../../../backend/app/modules/reports/routes.py)
- [backend/app/modules/reports/spreadsheet.py](../../../../backend/app/modules/reports/spreadsheet.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 22. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: client.profile.view, dashboard.manage_widgets, dashboard.manager, report.export, report.view
- Browser consumers linked by request template: [frontend/src/pages/ClientEvidencePage.tsx](../../../../frontend/src/pages/ClientEvidencePage.tsx), [frontend/src/pages/ClientProfilePage.tsx](../../../../frontend/src/pages/ClientProfilePage.tsx), [frontend/src/pages/DashboardPage.tsx](../../../../frontend/src/pages/DashboardPage.tsx), [frontend/src/pages/EditClientPage.tsx](../../../../frontend/src/pages/EditClientPage.tsx), [frontend/src/pages/OperationalReportsPage.tsx](../../../../frontend/src/pages/OperationalReportsPage.tsx), [frontend/src/pages/ReportsCenterPage.tsx](../../../../frontend/src/pages/ReportsCenterPage.tsx), [frontend/src/pages/TicketsPage.tsx](../../../../frontend/src/pages/TicketsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_client_profile_report.py](../../../../backend/app/tests/test_client_profile_report.py), [backend/app/tests/test_dynamic_reports_center.py](../../../../backend/app/tests/test_dynamic_reports_center.py), [backend/app/tests/test_operational_reports.py](../../../../backend/app/tests/test_operational_reports.py), [backend/app/tests/test_organization_profile_report.py](../../../../backend/app/tests/test_organization_profile_report.py), [backend/app/tests/test_ticket_reports.py](../../../../backend/app/tests/test_ticket_reports.py), [backend/app/tests/test_uat_reporting.py](../../../../backend/app/tests/test_uat_reporting.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-dynamic_report_definitions | 14 | No other model import resolved | [backend/app/modules/reports/models.py:11](../../../../backend/app/modules/reports/models.py#L11) |
