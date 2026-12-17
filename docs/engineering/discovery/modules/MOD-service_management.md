# Service Management

**MOD-service_management** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- POST /api/v1/change-request-approvals/{approval_id}/decision · **decide_approval** · API-45294a9a1a0f · [backend/app/modules/service_management/routes.py:1881](../../../../backend/app/modules/service_management/routes.py#L1881)
- GET /api/v1/change-requests · **list_change_requests** · API-17d65292c430 · [backend/app/modules/service_management/routes.py:1605](../../../../backend/app/modules/service_management/routes.py#L1605)
- GET /api/v1/change-requests/export.xlsx · **export_change_requests** · API-094d2d52b7d3 · [backend/app/modules/service_management/routes.py:1720](../../../../backend/app/modules/service_management/routes.py#L1720)
- GET /api/v1/change-requests/filter-options · **change_request_filter_options** · API-30246105b42c · [backend/app/modules/service_management/routes.py:1652](../../../../backend/app/modules/service_management/routes.py#L1652)
- GET /api/v1/change-requests/summary · **change_request_summary** · API-0b3cdaf186c1 · [backend/app/modules/service_management/routes.py:1675](../../../../backend/app/modules/service_management/routes.py#L1675)
- GET /api/v1/major-incident-portfolio · **major_incident_portfolio** · API-24b09047a699 · [backend/app/modules/service_management/routes.py:1093](../../../../backend/app/modules/service_management/routes.py#L1093)
- GET /api/v1/major-incident-portfolio/export.xlsx · **export_major_incident_portfolio** · API-00a0e6059cdd · [backend/app/modules/service_management/routes.py:1137](../../../../backend/app/modules/service_management/routes.py#L1137)
- GET /api/v1/major-incident-portfolio/summary · **major_incident_portfolio_summary** · API-18507207ce5c · [backend/app/modules/service_management/routes.py:1127](../../../../backend/app/modules/service_management/routes.py#L1127)
- GET /api/v1/major-incidents · **list_major_incidents** · API-b4f8dd9c2541 · [backend/app/modules/service_management/routes.py:1088](../../../../backend/app/modules/service_management/routes.py#L1088)
- GET /api/v1/major-incidents/{incident_id} · **get_major_incident** · API-8c29ddc9c275 · [backend/app/modules/service_management/routes.py:1154](../../../../backend/app/modules/service_management/routes.py#L1154)
- PATCH /api/v1/major-incidents/{incident_id} · **update_major_incident** · API-adf8ddb8afed · [backend/app/modules/service_management/routes.py:1159](../../../../backend/app/modules/service_management/routes.py#L1159)
- POST /api/v1/major-incidents/{incident_id}/problem · **link_major_problem** · API-adc7ca2f74ce · [backend/app/modules/service_management/routes.py:1286](../../../../backend/app/modules/service_management/routes.py#L1286)
- POST /api/v1/major-incidents/{incident_id}/problem-commitment · **set_major_problem_commitment** · API-f0706a228ed1 · [backend/app/modules/service_management/routes.py:1298](../../../../backend/app/modules/service_management/routes.py#L1298)
- POST /api/v1/major-incidents/{incident_id}/problem/create · **create_major_problem** · API-8f12c5f3b3f9 · [backend/app/modules/service_management/routes.py:1307](../../../../backend/app/modules/service_management/routes.py#L1307)
- GET /api/v1/major-incidents/{incident_id}/problems · **list_major_problems** · API-020fc1b1ec95 · [backend/app/modules/service_management/routes.py:1233](../../../../backend/app/modules/service_management/routes.py#L1233)
- GET /api/v1/major-incidents/{incident_id}/scopes · **get_major_scopes** · API-998cb228d735 · [backend/app/modules/service_management/routes.py:1221](../../../../backend/app/modules/service_management/routes.py#L1221)
- PUT /api/v1/major-incidents/{incident_id}/scopes · **replace_major_scopes** · API-c17560815e14 · [backend/app/modules/service_management/routes.py:1264](../../../../backend/app/modules/service_management/routes.py#L1264)
- GET /api/v1/major-incidents/{incident_id}/tickets · **list_major_tickets** · API-e1bc4ed0ef7c · [backend/app/modules/service_management/routes.py:1214](../../../../backend/app/modules/service_management/routes.py#L1214)
- POST /api/v1/major-incidents/{incident_id}/tickets · **link_major_ticket** · API-364155526fb8 · [backend/app/modules/service_management/routes.py:1240](../../../../backend/app/modules/service_management/routes.py#L1240)
- DELETE /api/v1/major-incidents/{incident_id}/tickets/{ticket_id} · **unlink_major_ticket** · API-5b470e978dce · [backend/app/modules/service_management/routes.py:1253](../../../../backend/app/modules/service_management/routes.py#L1253)
- POST /api/v1/major-incidents/{incident_id}/transition · **transition_major_incident** · API-b855989fff56 · [backend/app/modules/service_management/routes.py:1170](../../../../backend/app/modules/service_management/routes.py#L1170)
- GET /api/v1/major-incidents/{incident_id}/updates · **list_major_updates** · API-af8895c3f6ab · [backend/app/modules/service_management/routes.py:1207](../../../../backend/app/modules/service_management/routes.py#L1207)
- POST /api/v1/major-incidents/{incident_id}/updates · **publish_major_update** · API-5760e51fba68 · [backend/app/modules/service_management/routes.py:1195](../../../../backend/app/modules/service_management/routes.py#L1195)
- GET /api/v1/problem-portfolio · **problem_portfolio** · API-87b94199f4c0 · [backend/app/modules/service_management/routes.py:662](../../../../backend/app/modules/service_management/routes.py#L662)
- GET /api/v1/problem-portfolio/export.xlsx · **export_problem_portfolio** · API-7a9f626c5afd · [backend/app/modules/service_management/routes.py:753](../../../../backend/app/modules/service_management/routes.py#L753)
- GET /api/v1/problem-portfolio/summary · **problem_portfolio_summary** · API-f9893cda2723 · [backend/app/modules/service_management/routes.py:739](../../../../backend/app/modules/service_management/routes.py#L739)
- GET /api/v1/problems · **list_problems** · API-7a878508e71c · [backend/app/modules/service_management/routes.py:657](../../../../backend/app/modules/service_management/routes.py#L657)
- POST /api/v1/problems · **create_problem** · API-4ad0007900d9 · [backend/app/modules/service_management/routes.py:644](../../../../backend/app/modules/service_management/routes.py#L644)
- GET /api/v1/problems/{problem_id} · **get_problem** · API-781f3b79f4df · [backend/app/modules/service_management/routes.py:798](../../../../backend/app/modules/service_management/routes.py#L798)
- PATCH /api/v1/problems/{problem_id} · **update_problem** · API-85c4db447acc · [backend/app/modules/service_management/routes.py:803](../../../../backend/app/modules/service_management/routes.py#L803)
- GET /api/v1/problems/{problem_id}/attachments · **list_problem_attachments** · API-2d7712b0f303 · [backend/app/modules/service_management/routes.py:1046](../../../../backend/app/modules/service_management/routes.py#L1046)
- POST /api/v1/problems/{problem_id}/attachments · **upload_problem_attachment** · API-bf443d592517 · [backend/app/modules/service_management/routes.py:1053](../../../../backend/app/modules/service_management/routes.py#L1053)
- GET /api/v1/problems/{problem_id}/attachments/{attachment_id}/download · **download_problem_attachment** · API-1291b81fc46e · [backend/app/modules/service_management/routes.py:1060](../../../../backend/app/modules/service_management/routes.py#L1060)
- GET /api/v1/problems/{problem_id}/changes · **list_problem_changes** · API-3cf12d8dd54d · [backend/app/modules/service_management/routes.py:918](../../../../backend/app/modules/service_management/routes.py#L918)
- POST /api/v1/problems/{problem_id}/changes · **link_problem_change** · API-3ceb79887ba4 · [backend/app/modules/service_management/routes.py:882](../../../../backend/app/modules/service_management/routes.py#L882)
- GET /api/v1/problems/{problem_id}/comments · **list_problem_comments** · API-64b7426d97a4 · [backend/app/modules/service_management/routes.py:954](../../../../backend/app/modules/service_management/routes.py#L954)
- POST /api/v1/problems/{problem_id}/comments · **add_problem_comment** · API-1a83e58948f5 · [backend/app/modules/service_management/routes.py:961](../../../../backend/app/modules/service_management/routes.py#L961)
- GET /api/v1/problems/{problem_id}/history · **list_problem_history** · API-fe68a3848eb8 · [backend/app/modules/service_management/routes.py:942](../../../../backend/app/modules/service_management/routes.py#L942)
- GET /api/v1/problems/{problem_id}/knowledge · **list_problem_knowledge** · API-f6896d672159 · [backend/app/modules/service_management/routes.py:930](../../../../backend/app/modules/service_management/routes.py#L930)
- POST /api/v1/problems/{problem_id}/knowledge · **link_problem_knowledge** · API-69d43408c827 · [backend/app/modules/service_management/routes.py:997](../../../../backend/app/modules/service_management/routes.py#L997)
- POST /api/v1/problems/{problem_id}/knowledge/draft · **create_problem_knowledge_draft** · API-e3e34d22093c · [backend/app/modules/service_management/routes.py:1011](../../../../backend/app/modules/service_management/routes.py#L1011)
- GET /api/v1/problems/{problem_id}/root-causes · **list_problem_root_causes** · API-f189cb81475a · [backend/app/modules/service_management/routes.py:906](../../../../backend/app/modules/service_management/routes.py#L906)
- POST /api/v1/problems/{problem_id}/root-causes · **set_problem_root_causes** · API-0f62a6727124 · [backend/app/modules/service_management/routes.py:869](../../../../backend/app/modules/service_management/routes.py#L869)
- GET /api/v1/problems/{problem_id}/tasks · **list_problem_tasks** · API-dc79cd4e82c0 · [backend/app/modules/service_management/routes.py:970](../../../../backend/app/modules/service_management/routes.py#L970)
- POST /api/v1/problems/{problem_id}/tasks · **create_problem_task** · API-ea0947fa63c6 · [backend/app/modules/service_management/routes.py:977](../../../../backend/app/modules/service_management/routes.py#L977)
- PATCH /api/v1/problems/{problem_id}/tasks/{task_id} · **update_problem_task** · API-8a4562df1876 · [backend/app/modules/service_management/routes.py:986](../../../../backend/app/modules/service_management/routes.py#L986)
- GET /api/v1/problems/{problem_id}/tickets · **list_problem_tickets** · API-10a3cb70f774 · [backend/app/modules/service_management/routes.py:894](../../../../backend/app/modules/service_management/routes.py#L894)
- POST /api/v1/problems/{problem_id}/tickets · **link_problem_ticket** · API-f11c93410174 · [backend/app/modules/service_management/routes.py:842](../../../../backend/app/modules/service_management/routes.py#L842)
- DELETE /api/v1/problems/{problem_id}/tickets/{ticket_id} · **unlink_problem_ticket** · API-86f67243c585 · [backend/app/modules/service_management/routes.py:857](../../../../backend/app/modules/service_management/routes.py#L857)
- POST /api/v1/problems/{problem_id}/transition · **transition_problem** · API-fcd6c00439bd · [backend/app/modules/service_management/routes.py:818](../../../../backend/app/modules/service_management/routes.py#L818)
- GET /api/v1/service-management/dashboard-cards · **service_management_dashboard_cards** · API-aa853c8943b4 · [backend/app/modules/service_management/routes.py:511](../../../../backend/app/modules/service_management/routes.py#L511)
- GET /api/v1/tickets/{ticket_id}/change-request · **get_change** · API-c9126cb861d0 · [backend/app/modules/service_management/routes.py:1736](../../../../backend/app/modules/service_management/routes.py#L1736)
- PUT /api/v1/tickets/{ticket_id}/change-request · **put_change** · API-0d7a15f492d9 · [backend/app/modules/service_management/routes.py:1756](../../../../backend/app/modules/service_management/routes.py#L1756)
- GET /api/v1/tickets/{ticket_id}/change-request/approval-candidates · **list_change_approval_candidates** · API-7d663864db95 · [backend/app/modules/service_management/routes.py:1868](../../../../backend/app/modules/service_management/routes.py#L1868)
- GET /api/v1/tickets/{ticket_id}/change-request/approvals · **list_change_approvals** · API-b24b3bf279e0 · [backend/app/modules/service_management/routes.py:1855](../../../../backend/app/modules/service_management/routes.py#L1855)
- POST /api/v1/tickets/{ticket_id}/change-request/approvals · **request_approval** · API-915206b7df32 · [backend/app/modules/service_management/routes.py:1835](../../../../backend/app/modules/service_management/routes.py#L1835)
- GET /api/v1/tickets/{ticket_id}/change-request/guided · **guided_change_actions** · API-2885c434349c · [backend/app/modules/service_management/routes.py:1401](../../../../backend/app/modules/service_management/routes.py#L1401)
- POST /api/v1/tickets/{ticket_id}/change-request/guided · **move_guided_change** · API-d8a23fe36ddf · [backend/app/modules/service_management/routes.py:1509](../../../../backend/app/modules/service_management/routes.py#L1509)
- GET /api/v1/tickets/{ticket_id}/change-request/guided/engineers · **guided_department_engineers** · API-7ebabcdc3819 · [backend/app/modules/service_management/routes.py:1420](../../../../backend/app/modules/service_management/routes.py#L1420)
- GET /api/v1/tickets/{ticket_id}/change-request/history · **get_change_history** · API-5a5487f9c328 · [backend/app/modules/service_management/routes.py:1743](../../../../backend/app/modules/service_management/routes.py#L1743)
- POST /api/v1/tickets/{ticket_id}/change-request/transition · **transition_change** · API-5d4417c30880 · [backend/app/modules/service_management/routes.py:1772](../../../../backend/app/modules/service_management/routes.py#L1772)
- POST /api/v1/tickets/{ticket_id}/major-incident · **declare_major_incident** · API-510350841e08 · [backend/app/modules/service_management/routes.py:1068](../../../../backend/app/modules/service_management/routes.py#L1068)
- GET /api/v1/tickets/{ticket_id}/problems · **list_ticket_problems** · API-5ee3ae16a7be · [backend/app/modules/service_management/routes.py:769](../../../../backend/app/modules/service_management/routes.py#L769)

## Data ownership and dependencies

- Tables: DB-problems, DB-problem_ticket_links, DB-problem_root_causes, DB-problem_change_links, DB-problem_status_history, DB-problem_comments, DB-problem_tasks, DB-problem_knowledge_links, DB-problem_attachments, DB-major_incidents, DB-major_incident_ticket_links, DB-major_incident_problem_links, DB-major_incident_updates, DB-major_incident_client_scopes, DB-major_incident_product_scopes, DB-major_incident_module_scopes, DB-major_incident_service_scopes, DB-major_incident_environment_scopes, DB-change_request_details, DB-change_request_approvals, DB-change_request_status_history
- Imports from: MOD-clients, MOD-iam, MOD-knowledge_base, MOD-notifications, MOD-ticket_flags, MOD-tickets, MOD-uat
- Imported by: MOD-client_portal, MOD-clients, MOD-platform, MOD-reports, MOD-tickets, MOD-uat

## Source index

- [backend/app/modules/service_management/__init__.py](../../../../backend/app/modules/service_management/__init__.py)
- [backend/app/modules/service_management/attachments.py](../../../../backend/app/modules/service_management/attachments.py)
- [backend/app/modules/service_management/change_work.py](../../../../backend/app/modules/service_management/change_work.py)
- [backend/app/modules/service_management/lifecycle.py](../../../../backend/app/modules/service_management/lifecycle.py)
- [backend/app/modules/service_management/models.py](../../../../backend/app/modules/service_management/models.py)
- [backend/app/modules/service_management/routes.py](../../../../backend/app/modules/service_management/routes.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 63. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: change_request.approve, change_request.assess, change_request.view, major_incident.command, major_incident.declare, major_incident.link_ticket, major_incident.publish_update, major_incident.view, problem.create, problem.edit, problem.identify_root_cause, problem.link_ticket, problem.publish_known_error, problem.view
- Browser consumers linked by request template: [frontend/src/components/ChangeRequestApprovalsPanel.tsx](../../../../frontend/src/components/ChangeRequestApprovalsPanel.tsx), [frontend/src/components/ChangeRequestHistoryPanel.tsx](../../../../frontend/src/components/ChangeRequestHistoryPanel.tsx), [frontend/src/components/ChangeRequestInitializePanel.tsx](../../../../frontend/src/components/ChangeRequestInitializePanel.tsx), [frontend/src/components/ChangeRequestPanel.tsx](../../../../frontend/src/components/ChangeRequestPanel.tsx), [frontend/src/components/MajorIncidentPanel.tsx](../../../../frontend/src/components/MajorIncidentPanel.tsx), [frontend/src/components/ProblemPanel.tsx](../../../../frontend/src/components/ProblemPanel.tsx), [frontend/src/components/ServiceManagementCards.tsx](../../../../frontend/src/components/ServiceManagementCards.tsx), [frontend/src/pages/ChangeRequestWorkspacePage.tsx](../../../../frontend/src/pages/ChangeRequestWorkspacePage.tsx), [frontend/src/pages/ChangeRequestsPage.tsx](../../../../frontend/src/pages/ChangeRequestsPage.tsx), [frontend/src/pages/MajorIncidentWorkspacePage.tsx](../../../../frontend/src/pages/MajorIncidentWorkspacePage.tsx), [frontend/src/pages/MajorIncidentsPage.tsx](../../../../frontend/src/pages/MajorIncidentsPage.tsx), [frontend/src/pages/ProblemWorkspacePage.tsx](../../../../frontend/src/pages/ProblemWorkspacePage.tsx), [frontend/src/pages/ProblemsPage.tsx](../../../../frontend/src/pages/ProblemsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_service_management_api.py](../../../../backend/app/tests/test_service_management_api.py), [backend/app/tests/test_service_management_lifecycle.py](../../../../backend/app/tests/test_service_management_lifecycle.py), [frontend/src/test/ServiceManagementPortfolios.test.tsx](../../../../frontend/src/test/ServiceManagementPortfolios.test.tsx), [frontend/src/test/ServiceManagementWorkspaces.test.tsx](../../../../frontend/src/test/ServiceManagementWorkspaces.test.tsx)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-change_request_approvals | 10 | MOD-service_management | [backend/app/modules/service_management/models.py:306](../../../../backend/app/modules/service_management/models.py#L306) |
| DB-change_request_details | 36 | MOD-client_portal, MOD-clients, MOD-reports, MOD-service_management, MOD-tickets | [backend/app/modules/service_management/models.py:266](../../../../backend/app/modules/service_management/models.py#L266) |
| DB-change_request_status_history | 7 | MOD-service_management, MOD-tickets | [backend/app/modules/service_management/models.py:321](../../../../backend/app/modules/service_management/models.py#L321) |
| DB-major_incident_client_scopes | 2 | MOD-service_management | [backend/app/modules/service_management/models.py:216](../../../../backend/app/modules/service_management/models.py#L216) |
| DB-major_incident_environment_scopes | 2 | MOD-service_management | [backend/app/modules/service_management/models.py:256](../../../../backend/app/modules/service_management/models.py#L256) |
| DB-major_incident_module_scopes | 2 | MOD-service_management | [backend/app/modules/service_management/models.py:236](../../../../backend/app/modules/service_management/models.py#L236) |
| DB-major_incident_problem_links | 4 | MOD-service_management | [backend/app/modules/service_management/models.py:193](../../../../backend/app/modules/service_management/models.py#L193) |
| DB-major_incident_product_scopes | 2 | MOD-service_management | [backend/app/modules/service_management/models.py:226](../../../../backend/app/modules/service_management/models.py#L226) |
| DB-major_incident_service_scopes | 2 | MOD-service_management | [backend/app/modules/service_management/models.py:246](../../../../backend/app/modules/service_management/models.py#L246) |
| DB-major_incident_ticket_links | 6 | MOD-client_portal, MOD-service_management | [backend/app/modules/service_management/models.py:182](../../../../backend/app/modules/service_management/models.py#L182) |
| DB-major_incident_updates | 7 | MOD-client_portal, MOD-service_management | [backend/app/modules/service_management/models.py:205](../../../../backend/app/modules/service_management/models.py#L205) |
| DB-major_incidents | 25 | MOD-client_portal, MOD-service_management | [backend/app/modules/service_management/models.py:151](../../../../backend/app/modules/service_management/models.py#L151) |
| DB-problem_attachments | 10 | MOD-service_management | [backend/app/modules/service_management/models.py:135](../../../../backend/app/modules/service_management/models.py#L135) |
| DB-problem_change_links | 6 | MOD-service_management | [backend/app/modules/service_management/models.py:68](../../../../backend/app/modules/service_management/models.py#L68) |
| DB-problem_comments | 6 | MOD-service_management | [backend/app/modules/service_management/models.py:90](../../../../backend/app/modules/service_management/models.py#L90) |
| DB-problem_knowledge_links | 5 | MOD-client_portal, MOD-service_management | [backend/app/modules/service_management/models.py:122](../../../../backend/app/modules/service_management/models.py#L122) |
| DB-problem_root_causes | 2 | MOD-service_management | [backend/app/modules/service_management/models.py:62](../../../../backend/app/modules/service_management/models.py#L62) |
| DB-problem_status_history | 7 | MOD-service_management | [backend/app/modules/service_management/models.py:79](../../../../backend/app/modules/service_management/models.py#L79) |
| DB-problem_tasks | 12 | MOD-service_management | [backend/app/modules/service_management/models.py:102](../../../../backend/app/modules/service_management/models.py#L102) |
| DB-problem_ticket_links | 6 | MOD-client_portal, MOD-reports, MOD-service_management, MOD-uat | [backend/app/modules/service_management/models.py:51](../../../../backend/app/modules/service_management/models.py#L51) |
| DB-problems | 24 | MOD-client_portal, MOD-reports, MOD-service_management, MOD-uat | [backend/app/modules/service_management/models.py:22](../../../../backend/app/modules/service_management/models.py#L22) |
