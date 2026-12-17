# Dashboards

**MOD-dashboards** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/agent-activities · **list_agent_activities** · API-c57f7e3ce66b · [backend/app/modules/dashboards/routes.py:3119](../../../../backend/app/modules/dashboards/routes.py#L3119)
- POST /api/v1/agent-activities · **create_agent_activity** · API-7c39ceee3ec8 · [backend/app/modules/dashboards/routes.py:3137](../../../../backend/app/modules/dashboards/routes.py#L3137)
- GET /api/v1/dashboards/admin/assignment-impact · **dashboard_assignment_impact** · API-8e134aa45832 · [backend/app/modules/dashboards/routes.py:1136](../../../../backend/app/modules/dashboards/routes.py#L1136)
- GET /api/v1/dashboards/admin/assignments · **list_dashboard_assignments** · API-cfc49de369fe · [backend/app/modules/dashboards/routes.py:1129](../../../../backend/app/modules/dashboards/routes.py#L1129)
- POST /api/v1/dashboards/admin/assignments · **create_dashboard_assignment** · API-d6c4b4dbb738 · [backend/app/modules/dashboards/routes.py:1266](../../../../backend/app/modules/dashboards/routes.py#L1266)
- PATCH /api/v1/dashboards/admin/assignments/{assignment_id} · **update_dashboard_assignment** · API-411719abd719 · [backend/app/modules/dashboards/routes.py:1310](../../../../backend/app/modules/dashboards/routes.py#L1310)
- GET /api/v1/dashboards/admin/preview · **preview_effective_dashboard** · API-2d417b14c750 · [backend/app/modules/dashboards/routes.py:1632](../../../../backend/app/modules/dashboards/routes.py#L1632)
- PUT /api/v1/dashboards/admin/profile-access/{profile_id} · **replace_profile_dashboard_access** · API-42a16f88dc32 · [backend/app/modules/dashboards/routes.py:1466](../../../../backend/app/modules/dashboards/routes.py#L1466)
- GET /api/v1/dashboards/admin/scenario-preview · **preview_dashboard_scenario** · API-fd44b8c81806 · [backend/app/modules/dashboards/routes.py:1653](../../../../backend/app/modules/dashboards/routes.py#L1653)
- GET /api/v1/dashboards/admin/templates · **list_dashboard_templates** · API-385b5f971b61 · [backend/app/modules/dashboards/routes.py:976](../../../../backend/app/modules/dashboards/routes.py#L976)
- POST /api/v1/dashboards/admin/templates · **create_dashboard_template** · API-934a3c112f51 · [backend/app/modules/dashboards/routes.py:988](../../../../backend/app/modules/dashboards/routes.py#L988)
- PATCH /api/v1/dashboards/admin/templates/{dashboard_id} · **update_dashboard_template** · API-3ad00112d502 · [backend/app/modules/dashboards/routes.py:1028](../../../../backend/app/modules/dashboards/routes.py#L1028)
- POST /api/v1/dashboards/admin/templates/{dashboard_id}/clone · **clone_dashboard_template** · API-5472f462e4f8 · [backend/app/modules/dashboards/routes.py:1064](../../../../backend/app/modules/dashboards/routes.py#L1064)
- GET /api/v1/dashboards/available · **available_dashboards** · API-db3c6dacbe5f · [backend/app/modules/dashboards/routes.py:1428](../../../../backend/app/modules/dashboards/routes.py#L1428)
- DELETE /api/v1/dashboards/config · **reset_my_dashboard_config** · API-72b7a8e52cd9 · [backend/app/modules/dashboards/routes.py:1811](../../../../backend/app/modules/dashboards/routes.py#L1811)
- GET /api/v1/dashboards/config · **effective_dashboard_config** · API-5ed407a2e4de · [backend/app/modules/dashboards/routes.py:1538](../../../../backend/app/modules/dashboards/routes.py#L1538)
- PUT /api/v1/dashboards/config · **save_my_dashboard_config** · API-164ea2b08b4b · [backend/app/modules/dashboards/routes.py:1730](../../../../backend/app/modules/dashboards/routes.py#L1730)
- GET /api/v1/dashboards/default · **default_dashboard** · API-484fe48f7991 · [backend/app/modules/dashboards/routes.py:1452](../../../../backend/app/modules/dashboards/routes.py#L1452)
- GET /api/v1/dashboards/filter-metadata · **dashboard_filter_metadata** · API-b08c268c753f · [backend/app/modules/dashboards/routes.py:512](../../../../backend/app/modules/dashboards/routes.py#L512)
- GET /api/v1/dashboards/online-engineers · **list_online_engineers** · API-2f33fcdb6776 · [backend/app/modules/dashboards/routes.py:1844](../../../../backend/app/modules/dashboards/routes.py#L1844)
- GET /api/v1/dashboards/summary · **summary** · API-78252b29d379 · [backend/app/modules/dashboards/routes.py:1985](../../../../backend/app/modules/dashboards/routes.py#L1985)
- GET /api/v1/dashboards/top-support-agents · **top_support_agents** · API-c34657db2f28 · [backend/app/modules/dashboards/routes.py:1909](../../../../backend/app/modules/dashboards/routes.py#L1909)
- GET /api/v1/dashboards/widget-catalog · **widget_catalog** · API-a04d54b798ed · [backend/app/modules/dashboards/routes.py:1353](../../../../backend/app/modules/dashboards/routes.py#L1353)
- GET /api/v1/management-dashboards/analytics · **analytics** · API-d773e25f283e · [backend/app/modules/dashboards/management.py:144](../../../../backend/app/modules/dashboards/management.py#L144)
- GET /api/v1/management-dashboards/export · **export_analytics** · API-1872870c7257 · [backend/app/modules/dashboards/management.py:930](../../../../backend/app/modules/dashboards/management.py#L930)
- GET /api/v1/management-dashboards/export.docx · **export_analysis_docx** · API-13360216ffe9 · [backend/app/modules/dashboards/management.py:897](../../../../backend/app/modules/dashboards/management.py#L897)
- GET /api/v1/management-dashboards/metadata · **metadata** · API-253e13988dba · [backend/app/modules/dashboards/management.py:125](../../../../backend/app/modules/dashboards/management.py#L125)
- GET /api/v1/saved-views · **saved_views** · API-2207c467adab · [backend/app/modules/dashboards/routes.py:3221](../../../../backend/app/modules/dashboards/routes.py#L3221)
- POST /api/v1/saved-views · **create_view** · API-868bb70d0b5a · [backend/app/modules/dashboards/routes.py:3328](../../../../backend/app/modules/dashboards/routes.py#L3328)
- POST /api/v1/saved-views/department-defaults · **create_department_default_views** · API-335208dfe2a0 · [backend/app/modules/dashboards/routes.py:3255](../../../../backend/app/modules/dashboards/routes.py#L3255)
- DELETE /api/v1/saved-views/{view_id} · **delete_view** · API-127cb0c24180 · [backend/app/modules/dashboards/routes.py:3531](../../../../backend/app/modules/dashboards/routes.py#L3531)
- PUT /api/v1/saved-views/{view_id} · **update_view** · API-94f36a9c8033 · [backend/app/modules/dashboards/routes.py:3425](../../../../backend/app/modules/dashboards/routes.py#L3425)
- PATCH /api/v1/saved-views/{view_id}/default · **set_default_view** · API-d62819268d5f · [backend/app/modules/dashboards/routes.py:3498](../../../../backend/app/modules/dashboards/routes.py#L3498)
- GET /api/v1/ticket-grid-preference · **ticket_grid_preference** · API-cccb9f1de9e4 · [backend/app/modules/dashboards/routes.py:3176](../../../../backend/app/modules/dashboards/routes.py#L3176)
- PUT /api/v1/ticket-grid-preference · **update_ticket_grid_preference** · API-af721cc0b90a · [backend/app/modules/dashboards/routes.py:3197](../../../../backend/app/modules/dashboards/routes.py#L3197)

## Data ownership and dependencies

- Tables: DB-saved_views, DB-ticket_grid_preferences, DB-agent_activities, DB-dashboards, DB-dashboard_profile_access, DB-dashboard_tabs, DB-widget_definitions, DB-dashboard_tab_widgets, DB-dashboard_assignments, DB-dashboard_widgets, DB-dashboard_user_preferences
- Imports from: MOD-clients, MOD-complaints, MOD-contracts, MOD-escalations, MOD-finance, MOD-iam, MOD-internal_operations, MOD-knowledge_base, MOD-kpis, MOD-onboarding, MOD-project_handovers, MOD-shifts, MOD-sla, MOD-tickets
- Imported by: MOD-iam, MOD-kpis, MOD-platform, MOD-reports

## Source index

- [backend/app/modules/dashboards/__init__.py](../../../../backend/app/modules/dashboards/__init__.py)
- [backend/app/modules/dashboards/management.py](../../../../backend/app/modules/dashboards/management.py)
- [backend/app/modules/dashboards/models.py](../../../../backend/app/modules/dashboards/models.py)
- [backend/app/modules/dashboards/routes.py](../../../../backend/app/modules/dashboards/routes.py)
- [backend/app/modules/dashboards/schemas.py](../../../../backend/app/modules/dashboards/schemas.py)
- [backend/app/modules/dashboards/service.py](../../../../backend/app/modules/dashboards/service.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 35. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: dashboard.manage_widgets
- Browser consumers linked by request template: [frontend/src/pages/DashboardAdminPage.tsx](../../../../frontend/src/pages/DashboardAdminPage.tsx), [frontend/src/pages/DashboardCustomizer.tsx](../../../../frontend/src/pages/DashboardCustomizer.tsx), [frontend/src/pages/DashboardPage.tsx](../../../../frontend/src/pages/DashboardPage.tsx), [frontend/src/pages/HomePage.tsx](../../../../frontend/src/pages/HomePage.tsx), [frontend/src/pages/ManagementDashboardsPage.tsx](../../../../frontend/src/pages/ManagementDashboardsPage.tsx), [frontend/src/pages/SavedViewsPage.tsx](../../../../frontend/src/pages/SavedViewsPage.tsx), [frontend/src/pages/TicketsPage.tsx](../../../../frontend/src/pages/TicketsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_dashboards.py](../../../../backend/app/tests/test_dashboards.py), [backend/app/tests/test_management_dashboards.py](../../../../backend/app/tests/test_management_dashboards.py), [backend/app/tests/test_migration_0169_dashboard_destinations.py](../../../../backend/app/tests/test_migration_0169_dashboard_destinations.py), [frontend/src/test/DashboardCardDrilldowns.test.ts](../../../../frontend/src/test/DashboardCardDrilldowns.test.ts), [frontend/src/test/DashboardDateRange.test.ts](../../../../frontend/src/test/DashboardDateRange.test.ts), [frontend/src/test/DashboardRequestTimeout.test.ts](../../../../frontend/src/test/DashboardRequestTimeout.test.ts), [frontend/src/test/ProjectEffortDashboard.test.tsx](../../../../frontend/src/test/ProjectEffortDashboard.test.tsx)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-agent_activities | 10 | MOD-dashboards, MOD-kpis, MOD-reports | [backend/app/modules/dashboards/models.py:58](../../../../backend/app/modules/dashboards/models.py#L58) |
| DB-dashboard_assignments | 14 | MOD-dashboards, MOD-iam | [backend/app/modules/dashboards/models.py:155](../../../../backend/app/modules/dashboards/models.py#L155) |
| DB-dashboard_profile_access | 8 | MOD-dashboards | [backend/app/modules/dashboards/models.py:93](../../../../backend/app/modules/dashboards/models.py#L93) |
| DB-dashboard_tab_widgets | 10 | MOD-dashboards | [backend/app/modules/dashboards/models.py:140](../../../../backend/app/modules/dashboards/models.py#L140) |
| DB-dashboard_tabs | 7 | MOD-dashboards | [backend/app/modules/dashboards/models.py:109](../../../../backend/app/modules/dashboards/models.py#L109) |
| DB-dashboard_user_preferences | 8 | MOD-dashboards | [backend/app/modules/dashboards/models.py:193](../../../../backend/app/modules/dashboards/models.py#L193) |
| DB-dashboard_widgets | 11 | MOD-dashboards | [backend/app/modules/dashboards/models.py:177](../../../../backend/app/modules/dashboards/models.py#L177) |
| DB-dashboards | 13 | MOD-dashboards, MOD-iam | [backend/app/modules/dashboards/models.py:73](../../../../backend/app/modules/dashboards/models.py#L73) |
| DB-saved_views | 14 | MOD-dashboards, MOD-iam | [backend/app/modules/dashboards/models.py:21](../../../../backend/app/modules/dashboards/models.py#L21) |
| DB-ticket_grid_preferences | 12 | MOD-dashboards | [backend/app/modules/dashboards/models.py:40](../../../../backend/app/modules/dashboards/models.py#L40) |
| DB-widget_definitions | 15 | MOD-dashboards | [backend/app/modules/dashboards/models.py:121](../../../../backend/app/modules/dashboards/models.py#L121) |
