# Iam

**MOD-iam** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/access-requests · **list_requests** · API-11a794dc87e6 · [backend/app/modules/iam/access_requests.py:148](../../../../backend/app/modules/iam/access_requests.py#L148)
- POST /api/v1/access-requests · **create_request** · API-2fe8d2427a8f · [backend/app/modules/iam/access_requests.py:126](../../../../backend/app/modules/iam/access_requests.py#L126)
- POST /api/v1/access-requests/direct-profile-grant · **direct_profile_grant** · API-1f53a25fd77a · [backend/app/modules/iam/access_requests.py:167](../../../../backend/app/modules/iam/access_requests.py#L167)
- GET /api/v1/access-requests/effective-permissions · **refreshed_permissions** · API-9da27b8f0d53 · [backend/app/modules/iam/access_requests.py:260](../../../../backend/app/modules/iam/access_requests.py#L260)
- GET /api/v1/access-requests/grant-impact · **grant_impact** · API-0cd452929e19 · [backend/app/modules/iam/access_requests.py:159](../../../../backend/app/modules/iam/access_requests.py#L159)
- POST /api/v1/access-requests/step-up · **step_up** · API-53648a0839c0 · [backend/app/modules/iam/access_requests.py:198](../../../../backend/app/modules/iam/access_requests.py#L198)
- POST /api/v1/access-requests/{request_id}/approve · **approve** · API-38d1703bdd1f · [backend/app/modules/iam/access_requests.py:221](../../../../backend/app/modules/iam/access_requests.py#L221)
- POST /api/v1/access-requests/{request_id}/cancel · **cancel** · API-2693f0de697e · [backend/app/modules/iam/access_requests.py:252](../../../../backend/app/modules/iam/access_requests.py#L252)
- POST /api/v1/access-requests/{request_id}/deny · **deny** · API-88dc7ff4ffaa · [backend/app/modules/iam/access_requests.py:243](../../../../backend/app/modules/iam/access_requests.py#L243)
- POST /api/v1/auth/change-password · **change_password_endpoint** · API-209eec38f71b · [backend/app/modules/iam/routes.py:843](../../../../backend/app/modules/iam/routes.py#L843)
- POST /api/v1/auth/forgot-password · **forgot_password** · API-0d01372b510f · [backend/app/modules/iam/routes.py:496](../../../../backend/app/modules/iam/routes.py#L496)
- POST /api/v1/auth/login · **login_endpoint** · API-6ea4b9815c47 · [backend/app/modules/iam/routes.py:484](../../../../backend/app/modules/iam/routes.py#L484)
- POST /api/v1/auth/logout · **logout_endpoint** · API-d9de003f7a42 · [backend/app/modules/iam/routes.py:620](../../../../backend/app/modules/iam/routes.py#L620)
- GET /api/v1/auth/me · **me_endpoint** · API-2de1c6ecf30e · [backend/app/modules/iam/routes.py:661](../../../../backend/app/modules/iam/routes.py#L661)
- PUT /api/v1/auth/me/language · **update_language_preference** · API-55f551a83e7a · [backend/app/modules/iam/routes.py:751](../../../../backend/app/modules/iam/routes.py#L751)
- POST /api/v1/auth/me/profile-picture · **upload_my_profile_picture** · API-241f75250269 · [backend/app/modules/iam/routes.py:762](../../../../backend/app/modules/iam/routes.py#L762)
- PUT /api/v1/auth/me/profile-preferences · **update_profile_preferences** · API-1eebb375202c · [backend/app/modules/iam/routes.py:717](../../../../backend/app/modules/iam/routes.py#L717)
- PUT /api/v1/auth/me/resolve-preference · **update_resolve_preference** · API-8c26214185b9 · [backend/app/modules/iam/routes.py:829](../../../../backend/app/modules/iam/routes.py#L829)
- POST /api/v1/auth/presence · **presence_heartbeat** · API-8b415d7f422c · [backend/app/modules/iam/routes.py:702](../../../../backend/app/modules/iam/routes.py#L702)
- POST /api/v1/auth/refresh · **refresh_endpoint** · API-c2f47c59b943 · [backend/app/modules/iam/routes.py:610](../../../../backend/app/modules/iam/routes.py#L610)
- POST /api/v1/auth/reset-password · **reset_password** · API-43b1cf407c5b · [backend/app/modules/iam/routes.py:564](../../../../backend/app/modules/iam/routes.py#L564)
- GET /api/v1/departments · **list_departments** · API-cecddfcee545 · [backend/app/modules/iam/routes.py:109](../../../../backend/app/modules/iam/routes.py#L109)
- POST /api/v1/departments · **create_department** · API-adea5cf5da60 · [backend/app/modules/iam/routes.py:121](../../../../backend/app/modules/iam/routes.py#L121)
- POST /api/v1/departments/organization/drafts/publish · **publish_department_organization_draft** · API-f1742838974d · [backend/app/modules/iam/routes.py:308](../../../../backend/app/modules/iam/routes.py#L308)
- GET /api/v1/departments/organization/tree · **department_organization_tree** · API-6c89354bcdff · [backend/app/modules/iam/routes.py:232](../../../../backend/app/modules/iam/routes.py#L232)
- GET /api/v1/departments/organization/vacancies · **department_vacancies** · API-dc0b80fe0040 · [backend/app/modules/iam/routes.py:245](../../../../backend/app/modules/iam/routes.py#L245)
- PATCH /api/v1/departments/{department_id} · **update_department** · API-d63ece2df2c8 · [backend/app/modules/iam/routes.py:170](../../../../backend/app/modules/iam/routes.py#L170)
- GET /api/v1/departments/{department_id}/organization-history · **department_organization_history** · API-b4059ecd7783 · [backend/app/modules/iam/routes.py:259](../../../../backend/app/modules/iam/routes.py#L259)
- POST /api/v1/departments/{department_id}/organization-history · **create_department_organization_assignment** · API-f84fa5b193d2 · [backend/app/modules/iam/routes.py:273](../../../../backend/app/modules/iam/routes.py#L273)
- GET /api/v1/permissions · **list_permissions** · API-006f7d382fa4 · [backend/app/modules/iam/routes.py:1494](../../../../backend/app/modules/iam/routes.py#L1494)
- GET /api/v1/profiles · **list_profiles** · API-752ec57ad096 · [backend/app/modules/iam/routes.py:1238](../../../../backend/app/modules/iam/routes.py#L1238)
- POST /api/v1/profiles · **create_profile** · API-b3ec87578019 · [backend/app/modules/iam/routes.py:1282](../../../../backend/app/modules/iam/routes.py#L1282)
- GET /api/v1/profiles/{profile_id} · **get_profile** · API-5d879475437e · [backend/app/modules/iam/routes.py:1321](../../../../backend/app/modules/iam/routes.py#L1321)
- PATCH /api/v1/profiles/{profile_id} · **update_profile** · API-037be859da88 · [backend/app/modules/iam/routes.py:1333](../../../../backend/app/modules/iam/routes.py#L1333)
- POST /api/v1/profiles/{profile_id}/clone · **clone_profile** · API-07fb304da263 · [backend/app/modules/iam/routes.py:1388](../../../../backend/app/modules/iam/routes.py#L1388)
- GET /api/v1/profiles/{profile_id}/permissions · **profile_permissions** · API-e436d42e3b89 · [backend/app/modules/iam/routes.py:1426](../../../../backend/app/modules/iam/routes.py#L1426)
- PUT /api/v1/profiles/{profile_id}/permissions · **update_profile_permissions** · API-938e2faac7df · [backend/app/modules/iam/routes.py:1444](../../../../backend/app/modules/iam/routes.py#L1444)
- GET /api/v1/users · **list_users** · API-ae0a068eed09 · [backend/app/modules/iam/routes.py:853](../../../../backend/app/modules/iam/routes.py#L853)
- POST /api/v1/users · **create_user_endpoint** · API-8163e3003e87 · [backend/app/modules/iam/routes.py:882](../../../../backend/app/modules/iam/routes.py#L882)
- GET /api/v1/users/organization-chart · **organization_chart** · API-1a0d3265b4e2 · [backend/app/modules/iam/routes.py:381](../../../../backend/app/modules/iam/routes.py#L381)
- POST /api/v1/users/organization-chart · **create_organization_chart_node** · API-a979793e7d13 · [backend/app/modules/iam/routes.py:408](../../../../backend/app/modules/iam/routes.py#L408)
- DELETE /api/v1/users/organization-chart/{node_id} · **delete_organization_chart_node** · API-436e35859e57 · [backend/app/modules/iam/routes.py:430](../../../../backend/app/modules/iam/routes.py#L430)
- PATCH /api/v1/users/organization-chart/{node_id} · **update_organization_chart_node** · API-90568e60f213 · [backend/app/modules/iam/routes.py:418](../../../../backend/app/modules/iam/routes.py#L418)
- GET /api/v1/users/{user_id} · **get_user** · API-5dadf2305926 · [backend/app/modules/iam/routes.py:891](../../../../backend/app/modules/iam/routes.py#L891)
- PATCH /api/v1/users/{user_id} · **update_user** · API-51cb69e628c6 · [backend/app/modules/iam/routes.py:903](../../../../backend/app/modules/iam/routes.py#L903)
- POST /api/v1/users/{user_id}/department-memberships · **create_user_department_membership** · API-18c93013688d · [backend/app/modules/iam/routes.py:456](../../../../backend/app/modules/iam/routes.py#L456)
- GET /api/v1/users/{user_id}/effective-permissions · **get_effective** · API-588f8981ec50 · [backend/app/modules/iam/routes.py:1226](../../../../backend/app/modules/iam/routes.py#L1226)
- GET /api/v1/users/{user_id}/organization-history · **user_organization_history** · API-74c1b44f0835 · [backend/app/modules/iam/routes.py:440](../../../../backend/app/modules/iam/routes.py#L440)
- GET /api/v1/users/{user_id}/permission-access · **user_permission_access** · API-147b2554fcd4 · [backend/app/modules/iam/routes.py:1067](../../../../backend/app/modules/iam/routes.py#L1067)
- GET /api/v1/users/{user_id}/profile-picture · **get_profile_picture** · API-96e04f58fecd · [backend/app/modules/iam/routes.py:785](../../../../backend/app/modules/iam/routes.py#L785)
- POST /api/v1/users/{user_id}/profile-picture · **upload_user_profile_picture** · API-984b48d936fc · [backend/app/modules/iam/routes.py:800](../../../../backend/app/modules/iam/routes.py#L800)
- GET /api/v1/users/{user_id}/profiles · **user_profiles** · API-63b0c7cd3522 · [backend/app/modules/iam/routes.py:1040](../../../../backend/app/modules/iam/routes.py#L1040)
- POST /api/v1/users/{user_id}/profiles · **assign_profile** · API-0d1456d8750e · [backend/app/modules/iam/routes.py:1133](../../../../backend/app/modules/iam/routes.py#L1133)
- DELETE /api/v1/users/{user_id}/profiles/{profile_id} · **remove_profile** · API-5035eb3980c4 · [backend/app/modules/iam/routes.py:1193](../../../../backend/app/modules/iam/routes.py#L1193)
- POST /api/v1/users/{user_id}/reporting-lines · **create_user_reporting_line** · API-47a0128db214 · [backend/app/modules/iam/routes.py:470](../../../../backend/app/modules/iam/routes.py#L470)
- POST /api/v1/users/{user_id}/reset-password · **reset_user_password** · API-f8ab88b5d281 · [backend/app/modules/iam/routes.py:999](../../../../backend/app/modules/iam/routes.py#L999)

## Data ownership and dependencies

- Tables: DB-departments, DB-users, DB-department_memberships, DB-department_hierarchy_assignments, DB-user_reporting_lines, DB-organization_chart_nodes, DB-password_reset_tokens, DB-profiles, DB-permissions, DB-profile_permissions, DB-user_profiles, DB-user_permission_overrides, DB-access_requests, DB-access_request_decisions, DB-permission_step_up_challenges, DB-user_client_scopes, DB-user_branch_scopes, DB-refresh_tokens, DB-authentication_events, DB-audit_logs
- Imports from: MOD-clients, MOD-configuration, MOD-contracts, MOD-dashboards, MOD-escalations, MOD-notifications, MOD-outlook_email, MOD-shifts, MOD-ticket_flags, MOD-tickets, MOD-uat, MOD-visits
- Imported by: MOD-audit, MOD-client_portal, MOD-clients, MOD-complaints, MOD-configuration, MOD-contracts, MOD-customer_structure, MOD-customer_success, MOD-dashboards, MOD-entitlements, MOD-escalations, MOD-finance, MOD-home, MOD-imports, MOD-integrations, MOD-internal_operations, MOD-knowledge_base, MOD-kpis, MOD-local_ai, MOD-maintenance, MOD-news, MOD-notifications, MOD-onboarding, MOD-outlook_email, MOD-platform, MOD-pre_tickets, MOD-project_handovers, MOD-projects, MOD-reports, MOD-service_checklists, MOD-service_management, MOD-shifts, MOD-sla, MOD-ticket_flags, MOD-ticket_reports, MOD-tickets, MOD-uat, MOD-visits, MOD-work_assignments

## Source index

- [backend/app/modules/iam/access_requests.py](../../../../backend/app/modules/iam/access_requests.py)
- [backend/app/modules/iam/admin_cli.py](../../../../backend/app/modules/iam/admin_cli.py)
- [backend/app/modules/iam/models.py](../../../../backend/app/modules/iam/models.py)
- [backend/app/modules/iam/organization.py](../../../../backend/app/modules/iam/organization.py)
- [backend/app/modules/iam/permission_lifecycle.py](../../../../backend/app/modules/iam/permission_lifecycle.py)
- [backend/app/modules/iam/routes.py](../../../../backend/app/modules/iam/routes.py)
- [backend/app/modules/iam/schemas.py](../../../../backend/app/modules/iam/schemas.py)
- [backend/app/modules/iam/security.py](../../../../backend/app/modules/iam/security.py)
- [backend/app/modules/iam/seed.py](../../../../backend/app/modules/iam/seed.py)
- [backend/app/modules/iam/service.py](../../../../backend/app/modules/iam/service.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 56. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: permission.grant.in_context, profile.manage, user.manage
- Browser consumers linked by request template: [frontend/src/auth/AuthContext.tsx](../../../../frontend/src/auth/AuthContext.tsx), [frontend/src/components/AccessRequired.tsx](../../../../frontend/src/components/AccessRequired.tsx), [frontend/src/components/FinancialAnalyticsDashboard.tsx](../../../../frontend/src/components/FinancialAnalyticsDashboard.tsx), [frontend/src/layouts/AppLayout.tsx](../../../../frontend/src/layouts/AppLayout.tsx), [frontend/src/pages/AccessRequestsPage.tsx](../../../../frontend/src/pages/AccessRequestsPage.tsx), [frontend/src/pages/AssignmentRotationsPanel.tsx](../../../../frontend/src/pages/AssignmentRotationsPanel.tsx), [frontend/src/pages/ClientsPage.tsx](../../../../frontend/src/pages/ClientsPage.tsx), [frontend/src/pages/CreateUserPage.tsx](../../../../frontend/src/pages/CreateUserPage.tsx), [frontend/src/pages/CrmCatalogsPage.tsx](../../../../frontend/src/pages/CrmCatalogsPage.tsx), [frontend/src/pages/CustomerStructurePage.tsx](../../../../frontend/src/pages/CustomerStructurePage.tsx), [frontend/src/pages/DashboardAdminPage.tsx](../../../../frontend/src/pages/DashboardAdminPage.tsx), [frontend/src/pages/EditClientPage.tsx](../../../../frontend/src/pages/EditClientPage.tsx), [frontend/src/pages/EditUserPage.tsx](../../../../frontend/src/pages/EditUserPage.tsx), [frontend/src/pages/OperationTemplatesPanel.tsx](../../../../frontend/src/pages/OperationTemplatesPanel.tsx), [frontend/src/pages/OrganizationHierarchyPage.tsx](../../../../frontend/src/pages/OrganizationHierarchyPage.tsx), [frontend/src/pages/ProfilesPage.tsx](../../../../frontend/src/pages/ProfilesPage.tsx), [frontend/src/pages/ResetPasswordPage.tsx](../../../../frontend/src/pages/ResetPasswordPage.tsx), [frontend/src/pages/ScheduleRecipesPanel.tsx](../../../../frontend/src/pages/ScheduleRecipesPanel.tsx), [frontend/src/pages/SchedulingWorkloadPage.tsx](../../../../frontend/src/pages/SchedulingWorkloadPage.tsx), [frontend/src/pages/ShiftMastersPanel.tsx](../../../../frontend/src/pages/ShiftMastersPanel.tsx), [frontend/src/pages/ShiftRosterTemplatesPanel.tsx](../../../../frontend/src/pages/ShiftRosterTemplatesPanel.tsx), [frontend/src/pages/TicketDetailPage.tsx](../../../../frontend/src/pages/TicketDetailPage.tsx), [frontend/src/pages/TicketNotificationSettings.tsx](../../../../frontend/src/pages/TicketNotificationSettings.tsx), [frontend/src/pages/UsersPage.tsx](../../../../frontend/src/pages/UsersPage.tsx)
- Selected workflow traces: WF-LOGIN
- Test filename matches for review: No direct name match. This is not a coverage result.

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-access_request_decisions | 7 | MOD-iam | [backend/app/modules/iam/models.py:324](../../../../backend/app/modules/iam/models.py#L324) |
| DB-access_requests | 11 | MOD-iam | [backend/app/modules/iam/models.py:302](../../../../backend/app/modules/iam/models.py#L302) |
| DB-audit_logs | 10 | MOD-audit, MOD-client_portal, MOD-clients, MOD-complaints, MOD-configuration, MOD-contracts, MOD-customer_structure, MOD-dashboards, MOD-entitlements, MOD-finance, MOD-iam, MOD-integrations, MOD-internal_operations, MOD-knowledge_base, MOD-kpis, MOD-maintenance, MOD-news, MOD-notifications, MOD-onboarding, MOD-outlook_email, MOD-pre_tickets, MOD-project_handovers, MOD-projects, MOD-reports, MOD-service_checklists, MOD-service_management, MOD-shifts, MOD-ticket_flags, MOD-ticket_reports, MOD-tickets, MOD-uat, MOD-visits, MOD-work_assignments | [backend/app/modules/iam/models.py:391](../../../../backend/app/modules/iam/models.py#L391) |
| DB-authentication_events | 7 | MOD-iam, MOD-integrations | [backend/app/modules/iam/models.py:379](../../../../backend/app/modules/iam/models.py#L379) |
| DB-department_hierarchy_assignments | 8 | MOD-iam, MOD-tickets | [backend/app/modules/iam/models.py:137](../../../../backend/app/modules/iam/models.py#L137) |
| DB-department_memberships | 8 | MOD-dashboards, MOD-iam, MOD-projects, MOD-reports | [backend/app/modules/iam/models.py:120](../../../../backend/app/modules/iam/models.py#L120) |
| DB-departments | 13 | MOD-clients, MOD-contracts, MOD-customer_structure, MOD-dashboards, MOD-finance, MOD-iam, MOD-imports, MOD-internal_operations, MOD-kpis, MOD-project_handovers, MOD-projects, MOD-reports, MOD-service_management, MOD-shifts, MOD-tickets, MOD-uat, MOD-visits, MOD-work_assignments | [backend/app/modules/iam/models.py:37](../../../../backend/app/modules/iam/models.py#L37) |
| DB-organization_chart_nodes | 14 | MOD-iam | [backend/app/modules/iam/models.py:170](../../../../backend/app/modules/iam/models.py#L170) |
| DB-password_reset_tokens | 7 | MOD-iam | [backend/app/modules/iam/models.py:193](../../../../backend/app/modules/iam/models.py#L193) |
| DB-permission_step_up_challenges | 6 | MOD-iam | [backend/app/modules/iam/models.py:336](../../../../backend/app/modules/iam/models.py#L336) |
| DB-permissions | 6 | MOD-dashboards, MOD-iam | [backend/app/modules/iam/models.py:233](../../../../backend/app/modules/iam/models.py#L233) |
| DB-profile_permissions | 3 | MOD-dashboards, MOD-iam | [backend/app/modules/iam/models.py:244](../../../../backend/app/modules/iam/models.py#L244) |
| DB-profiles | 11 | MOD-configuration, MOD-dashboards, MOD-entitlements, MOD-escalations, MOD-iam, MOD-imports, MOD-internal_operations, MOD-kpis, MOD-tickets, MOD-uat | [backend/app/modules/iam/models.py:209](../../../../backend/app/modules/iam/models.py#L209) |
| DB-refresh_tokens | 8 | MOD-iam | [backend/app/modules/iam/models.py:365](../../../../backend/app/modules/iam/models.py#L365) |
| DB-user_branch_scopes | 2 | MOD-iam | [backend/app/modules/iam/models.py:357](../../../../backend/app/modules/iam/models.py#L357) |
| DB-user_client_scopes | 3 | MOD-dashboards, MOD-iam, MOD-imports, MOD-integrations, MOD-service_management, MOD-uat | [backend/app/modules/iam/models.py:348](../../../../backend/app/modules/iam/models.py#L348) |
| DB-user_permission_overrides | 11 | MOD-iam | [backend/app/modules/iam/models.py:279](../../../../backend/app/modules/iam/models.py#L279) |
| DB-user_profiles | 9 | MOD-dashboards, MOD-entitlements, MOD-escalations, MOD-iam, MOD-imports, MOD-internal_operations, MOD-kpis, MOD-notifications, MOD-tickets, MOD-uat | [backend/app/modules/iam/models.py:258](../../../../backend/app/modules/iam/models.py#L258) |
| DB-user_reporting_lines | 7 | MOD-dashboards, MOD-iam | [backend/app/modules/iam/models.py:154](../../../../backend/app/modules/iam/models.py#L154) |
| DB-users | 35 | MOD-audit, MOD-client_portal, MOD-clients, MOD-complaints, MOD-configuration, MOD-contracts, MOD-customer_structure, MOD-customer_success, MOD-dashboards, MOD-entitlements, MOD-escalations, MOD-finance, MOD-home, MOD-iam, MOD-imports, MOD-integrations, MOD-internal_operations, MOD-knowledge_base, MOD-kpis, MOD-local_ai, MOD-maintenance, MOD-news, MOD-notifications, MOD-onboarding, MOD-outlook_email, MOD-platform, MOD-pre_tickets, MOD-project_handovers, MOD-projects, MOD-reports, MOD-service_checklists, MOD-service_management, MOD-shifts, MOD-sla, MOD-ticket_flags, MOD-ticket_reports, MOD-tickets, MOD-uat, MOD-visits, MOD-work_assignments | [backend/app/modules/iam/models.py:57](../../../../backend/app/modules/iam/models.py#L57) |
