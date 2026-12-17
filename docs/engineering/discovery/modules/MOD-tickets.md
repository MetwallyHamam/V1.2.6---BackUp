# Tickets

**MOD-tickets** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/public/satisfaction · **read_survey** · API-e46b5b85b034 · [backend/app/modules/tickets/satisfaction.py:348](../../../../backend/app/modules/tickets/satisfaction.py#L348)
- POST /api/v1/public/satisfaction · **submit_survey** · API-56b542567f6e · [backend/app/modules/tickets/satisfaction.py:365](../../../../backend/app/modules/tickets/satisfaction.py#L365)
- GET /api/v1/public/ticket-updates · **read_live_update** · API-e897a6e594f2 · [backend/app/modules/tickets/live_update.py:213](../../../../backend/app/modules/tickets/live_update.py#L213)
- POST /api/v1/public/ticket-updates/satisfaction · **submit_live_satisfaction** · API-7db91f031487 · [backend/app/modules/tickets/live_update.py:341](../../../../backend/app/modules/tickets/live_update.py#L341)
- GET /api/v1/resolution-outcomes · **list_resolution_outcomes** · API-c073409cba98 · [backend/app/modules/tickets/routes.py:586](../../../../backend/app/modules/tickets/routes.py#L586)
- POST /api/v1/resolution-outcomes · **create_resolution_outcome** · API-64215b7c2d9f · [backend/app/modules/tickets/routes.py:598](../../../../backend/app/modules/tickets/routes.py#L598)
- GET /api/v1/root-causes · **list_root_causes** · API-8dc60acafa37 · [backend/app/modules/tickets/routes.py:512](../../../../backend/app/modules/tickets/routes.py#L512)
- POST /api/v1/root-causes · **create_root_cause** · API-ba0fea38ecee · [backend/app/modules/tickets/routes.py:524](../../../../backend/app/modules/tickets/routes.py#L524)
- DELETE /api/v1/root-causes/{root_cause_id} · **delete_root_cause** · API-b70ea1305552 · [backend/app/modules/tickets/routes.py:565](../../../../backend/app/modules/tickets/routes.py#L565)
- PATCH /api/v1/root-causes/{root_cause_id} · **update_root_cause** · API-c40d7d6eeb93 · [backend/app/modules/tickets/routes.py:548](../../../../backend/app/modules/tickets/routes.py#L548)
- GET /api/v1/ticket-assignees · **list_ticket_assignees** · API-13fbf4b22bd8 · [backend/app/modules/tickets/routes.py:4729](../../../../backend/app/modules/tickets/routes.py#L4729)
- GET /api/v1/ticket-contract-catalog · **ticket_contract_catalog** · API-e31ad39dbd33 · [backend/app/modules/tickets/routes.py:632](../../../../backend/app/modules/tickets/routes.py#L632)
- GET /api/v1/ticket-statuses · **list_ticket_statuses** · API-1021d6b111a1 · [backend/app/modules/tickets/routes.py:4692](../../../../backend/app/modules/tickets/routes.py#L4692)
- PATCH /api/v1/ticket-statuses/{status_id} · **update_ticket_status** · API-91a28cef9bc0 · [backend/app/modules/tickets/routes.py:4700](../../../../backend/app/modules/tickets/routes.py#L4700)
- GET /api/v1/ticket-types · **list_ticket_types** · API-33ce2d4f3c3d · [backend/app/modules/tickets/routes.py:4617](../../../../backend/app/modules/tickets/routes.py#L4617)
- POST /api/v1/ticket-types · **create_ticket_type** · API-062e46dbc967 · [backend/app/modules/tickets/routes.py:4629](../../../../backend/app/modules/tickets/routes.py#L4629)
- PATCH /api/v1/ticket-types/{type_id} · **update_ticket_type** · API-3680c60778d9 · [backend/app/modules/tickets/routes.py:4663](../../../../backend/app/modules/tickets/routes.py#L4663)
- GET /api/v1/tickets · **list_tickets** · API-feea5b646d00 · [backend/app/modules/tickets/routes.py:974](../../../../backend/app/modules/tickets/routes.py#L974)
- POST /api/v1/tickets · **create_ticket_endpoint** · API-f712d8abbdb5 · [backend/app/modules/tickets/routes.py:1403](../../../../backend/app/modules/tickets/routes.py#L1403)
- POST /api/v1/tickets/advanced-search · **advanced_ticket_search** · API-4fbed820acec · [backend/app/modules/tickets/routes.py:1416](../../../../backend/app/modules/tickets/routes.py#L1416)
- POST /api/v1/tickets/bulk-assignment · **bulk_assign_tickets** · API-48c9b5fc14bf · [backend/app/modules/tickets/routes.py:1438](../../../../backend/app/modules/tickets/routes.py#L1438)
- POST /api/v1/tickets/bulk-delete · **bulk_delete_tickets** · API-7fd90fd7acc7 · [backend/app/modules/tickets/routes.py:1753](../../../../backend/app/modules/tickets/routes.py#L1753)
- POST /api/v1/tickets/bulk-status · **bulk_change_ticket_status** · API-398dbd78e098 · [backend/app/modules/tickets/routes.py:1569](../../../../backend/app/modules/tickets/routes.py#L1569)
- GET /api/v1/tickets/deletion-requests · **deletion_requests** · API-edc988ab53e4 · [backend/app/modules/tickets/routes.py:1656](../../../../backend/app/modules/tickets/routes.py#L1656)
- POST /api/v1/tickets/deletion-requests/{deletion_request_id}/decision · **decide_deletion_request** · API-6ff7cf83f27a · [backend/app/modules/tickets/routes.py:1680](../../../../backend/app/modules/tickets/routes.py#L1680)
- GET /api/v1/tickets/feedback-metrics · **feedback_metrics** · API-898931cc6a1b · [backend/app/modules/tickets/routes.py:459](../../../../backend/app/modules/tickets/routes.py#L459)
- GET /api/v1/tickets/filter-options · **ticket_filter_options** · API-a0eeaf518959 · [backend/app/modules/tickets/routes.py:1379](../../../../backend/app/modules/tickets/routes.py#L1379)
- GET /api/v1/tickets/my-workspace · **get_personal_workspace** · API-e77ad4d735f9 · [backend/app/modules/tickets/routes.py:304](../../../../backend/app/modules/tickets/routes.py#L304)
- PUT /api/v1/tickets/my-workspace · **update_personal_workspace** · API-bc303c1745ed · [backend/app/modules/tickets/routes.py:376](../../../../backend/app/modules/tickets/routes.py#L376)
- POST /api/v1/tickets/my-workspace/recent · **record_personal_workspace_visit** · API-771492d8a049 · [backend/app/modules/tickets/routes.py:398](../../../../backend/app/modules/tickets/routes.py#L398)
- GET /api/v1/tickets/my-workspace/tickets · **list_personal_workspace_tickets** · API-85bc45d349ca · [backend/app/modules/tickets/routes.py:322](../../../../backend/app/modules/tickets/routes.py#L322)
- GET /api/v1/tickets/similar · **similar_tickets** · API-91afc9276984 · [backend/app/modules/tickets/routes.py:2081](../../../../backend/app/modules/tickets/routes.py#L2081)
- GET /api/v1/tickets/support-assistant/preferences · **get_support_assistant_preferences** · API-d802f9686705 · [backend/app/modules/tickets/routes.py:191](../../../../backend/app/modules/tickets/routes.py#L191)
- PUT /api/v1/tickets/support-assistant/preferences · **update_support_assistant_preferences** · API-b9c722a800a8 · [backend/app/modules/tickets/routes.py:216](../../../../backend/app/modules/tickets/routes.py#L216)
- GET /api/v1/tickets/templates · **ticket_templates** · API-8b7a1b8a5063 · [backend/app/modules/tickets/routes.py:1872](../../../../backend/app/modules/tickets/routes.py#L1872)
- GET /api/v1/tickets/templates/manage · **managed_ticket_templates** · API-0cbf3891ae28 · [backend/app/modules/tickets/routes.py:1942](../../../../backend/app/modules/tickets/routes.py#L1942)
- DELETE /api/v1/tickets/templates/{template_id} · **delete_ticket_template** · API-b61b9dd292c3 · [backend/app/modules/tickets/routes.py:1995](../../../../backend/app/modules/tickets/routes.py#L1995)
- PATCH /api/v1/tickets/templates/{template_id} · **update_ticket_template** · API-5efd11c5522a · [backend/app/modules/tickets/routes.py:1950](../../../../backend/app/modules/tickets/routes.py#L1950)
- GET /api/v1/tickets/trash · **trash_tickets** · API-f65fc0ff4aef · [backend/app/modules/tickets/routes.py:1637](../../../../backend/app/modules/tickets/routes.py#L1637)
- GET /api/v1/tickets/{ticket_id} · **get_ticket** · API-85ef68c478f1 · [backend/app/modules/tickets/routes.py:2139](../../../../backend/app/modules/tickets/routes.py#L2139)
- PATCH /api/v1/tickets/{ticket_id} · **edit_ticket** · API-a2e1629aa967 · [backend/app/modules/tickets/routes.py:2186](../../../../backend/app/modules/tickets/routes.py#L2186)
- GET /api/v1/tickets/{ticket_id}/allowed-transitions · **allowed_ticket_transitions** · API-00226c3b3121 · [backend/app/modules/tickets/routes.py:2535](../../../../backend/app/modules/tickets/routes.py#L2535)
- POST /api/v1/tickets/{ticket_id}/assignment · **assign_ticket** · API-557298f491ab · [backend/app/modules/tickets/routes.py:3937](../../../../backend/app/modules/tickets/routes.py#L3937)
- GET /api/v1/tickets/{ticket_id}/attachments · **list_attachments** · API-7e2709fd26fb · [backend/app/modules/tickets/routes.py:3527](../../../../backend/app/modules/tickets/routes.py#L3527)
- POST /api/v1/tickets/{ticket_id}/attachments · **upload_attachment** · API-d2c3a0ab538d · [backend/app/modules/tickets/routes.py:3547](../../../../backend/app/modules/tickets/routes.py#L3547)
- GET /api/v1/tickets/{ticket_id}/attachments/{attachment_id}/download · **download_attachment** · API-235fcf592f87 · [backend/app/modules/tickets/routes.py:3570](../../../../backend/app/modules/tickets/routes.py#L3570)
- GET /api/v1/tickets/{ticket_id}/checklist · **list_ticket_checklist** · API-fe2374f91b19 · [backend/app/modules/tickets/routes.py:3171](../../../../backend/app/modules/tickets/routes.py#L3171)
- POST /api/v1/tickets/{ticket_id}/checklist · **create_checklist_item** · API-5b0ce8450d3a · [backend/app/modules/tickets/routes.py:3190](../../../../backend/app/modules/tickets/routes.py#L3190)
- PATCH /api/v1/tickets/{ticket_id}/checklist/{item_id} · **update_checklist_item** · API-2e2c5dab7950 · [backend/app/modules/tickets/routes.py:3221](../../../../backend/app/modules/tickets/routes.py#L3221)
- POST /api/v1/tickets/{ticket_id}/claim · **claim_ticket** · API-52a054ba902d · [backend/app/modules/tickets/routes.py:4082](../../../../backend/app/modules/tickets/routes.py#L4082)
- GET /api/v1/tickets/{ticket_id}/comments · **list_comments** · API-b4743ce990be · [backend/app/modules/tickets/routes.py:3282](../../../../backend/app/modules/tickets/routes.py#L3282)
- POST /api/v1/tickets/{ticket_id}/comments · **create_comment** · API-b4841d966cf7 · [backend/app/modules/tickets/routes.py:3299](../../../../backend/app/modules/tickets/routes.py#L3299)
- GET /api/v1/tickets/{ticket_id}/department-requests · **department_requests** · API-c4fa145c2b70 · [backend/app/modules/tickets/routes.py:2116](../../../../backend/app/modules/tickets/routes.py#L2116)
- POST /api/v1/tickets/{ticket_id}/escalation · **escalate_ticket** · API-355dfaa1b8d6 · [backend/app/modules/tickets/routes.py:4446](../../../../backend/app/modules/tickets/routes.py#L4446)
- GET /api/v1/tickets/{ticket_id}/escalation-recipients · **list_escalation_recipients** · API-f54ff9b3e365 · [backend/app/modules/tickets/routes.py:4411](../../../../backend/app/modules/tickets/routes.py#L4411)
- GET /api/v1/tickets/{ticket_id}/followers · **list_ticket_followers** · API-ab0c3bf7fb8b · [backend/app/modules/tickets/routes.py:2696](../../../../backend/app/modules/tickets/routes.py#L2696)
- PUT /api/v1/tickets/{ticket_id}/followers · **update_ticket_followers** · API-cc1fb7683005 · [backend/app/modules/tickets/routes.py:2723](../../../../backend/app/modules/tickets/routes.py#L2723)
- POST /api/v1/tickets/{ticket_id}/help-request · **request_department_help** · API-ee6eedb48cca · [backend/app/modules/tickets/routes.py:4177](../../../../backend/app/modules/tickets/routes.py#L4177)
- GET /api/v1/tickets/{ticket_id}/help-routing-options · **list_help_routing_options** · API-5b36098802d7 · [backend/app/modules/tickets/routes.py:4125](../../../../backend/app/modules/tickets/routes.py#L4125)
- POST /api/v1/tickets/{ticket_id}/live-update-link · **issue_live_update_link** · API-b7871b8e340d · [backend/app/modules/tickets/live_update.py:99](../../../../backend/app/modules/tickets/live_update.py#L99)
- GET /api/v1/tickets/{ticket_id}/mention-candidates · **list_mention_candidates** · API-179e29f8db0f · [backend/app/modules/tickets/routes.py:3360](../../../../backend/app/modules/tickets/routes.py#L3360)
- POST /api/v1/tickets/{ticket_id}/mentions · **create_mention** · API-c3611113c31e · [backend/app/modules/tickets/routes.py:3396](../../../../backend/app/modules/tickets/routes.py#L3396)
- GET /api/v1/tickets/{ticket_id}/relations · **list_relations** · API-53abb47284e6 · [backend/app/modules/tickets/routes.py:3600](../../../../backend/app/modules/tickets/routes.py#L3600)
- POST /api/v1/tickets/{ticket_id}/relations · **create_relation** · API-01f717eacb44 · [backend/app/modules/tickets/routes.py:3648](../../../../backend/app/modules/tickets/routes.py#L3648)
- DELETE /api/v1/tickets/{ticket_id}/relations/{relation_id} · **delete_relation** · API-e5f2c80f8ac4 · [backend/app/modules/tickets/routes.py:3718](../../../../backend/app/modules/tickets/routes.py#L3718)
- PATCH /api/v1/tickets/{ticket_id}/requester · **update_ticket_requester** · API-42c9f63d86a9 · [backend/app/modules/tickets/routes.py:2647](../../../../backend/app/modules/tickets/routes.py#L2647)
- GET /api/v1/tickets/{ticket_id}/resolution-history · **list_resolution_history** · API-71e40b4189f8 · [backend/app/modules/tickets/routes.py:3263](../../../../backend/app/modules/tickets/routes.py#L3263)
- POST /api/v1/tickets/{ticket_id}/restore · **restore_ticket** · API-b09a8f173148 · [backend/app/modules/tickets/routes.py:1834](../../../../backend/app/modules/tickets/routes.py#L1834)
- POST /api/v1/tickets/{ticket_id}/return-result · **return_department_result** · API-a7ac9063baf7 · [backend/app/modules/tickets/routes.py:4352](../../../../backend/app/modules/tickets/routes.py#L4352)
- POST /api/v1/tickets/{ticket_id}/satisfaction-delivery · **prepare_manual_satisfaction_delivery** · API-318813f58696 · [backend/app/modules/tickets/satisfaction.py:202](../../../../backend/app/modules/tickets/satisfaction.py#L202)
- GET /api/v1/tickets/{ticket_id}/send-actions · **ticket_send_actions** · API-aa9aa6d677f8 · [backend/app/modules/tickets/routes.py:2391](../../../../backend/app/modules/tickets/routes.py#L2391)
- POST /api/v1/tickets/{ticket_id}/shift-handover · **create_shift_handover** · API-ee26750ef764 · [backend/app/modules/tickets/routes.py:3764](../../../../backend/app/modules/tickets/routes.py#L3764)
- POST /api/v1/tickets/{ticket_id}/shift-handover/complete · **complete_shift_handover** · API-9f091fc264a5 · [backend/app/modules/tickets/routes.py:3882](../../../../backend/app/modules/tickets/routes.py#L3882)
- POST /api/v1/tickets/{ticket_id}/sla-preview · **ticket_sla_preview** · API-60a081418e16 · [backend/app/modules/tickets/routes.py:2152](../../../../backend/app/modules/tickets/routes.py#L2152)
- PUT /api/v1/tickets/{ticket_id}/support-follow-up · **update_support_follow_up** · API-65241e6c0b54 · [backend/app/modules/tickets/routes.py:427](../../../../backend/app/modules/tickets/routes.py#L427)
- GET /api/v1/tickets/{ticket_id}/tasks · **list_ticket_tasks** · API-e2a28a0daf00 · [backend/app/modules/tickets/routes.py:2773](../../../../backend/app/modules/tickets/routes.py#L2773)
- POST /api/v1/tickets/{ticket_id}/tasks · **create_ticket_task** · API-e9f909e67001 · [backend/app/modules/tickets/routes.py:2792](../../../../backend/app/modules/tickets/routes.py#L2792)
- PATCH /api/v1/tickets/{ticket_id}/tasks/{task_id} · **update_ticket_task** · API-1a2f86fc649f · [backend/app/modules/tickets/routes.py:2826](../../../../backend/app/modules/tickets/routes.py#L2826)
- POST /api/v1/tickets/{ticket_id}/template · **create_ticket_template** · API-5a180d59b0de · [backend/app/modules/tickets/routes.py:2025](../../../../backend/app/modules/tickets/routes.py#L2025)
- GET /api/v1/tickets/{ticket_id}/timeline · **get_ticket_timeline** · API-1579e7f332bb · [backend/app/modules/tickets/routes.py:2568](../../../../backend/app/modules/tickets/routes.py#L2568)
- POST /api/v1/tickets/{ticket_id}/transition · **transition** · API-49aa7948dcaf · [backend/app/modules/tickets/routes.py:2588](../../../../backend/app/modules/tickets/routes.py#L2588)
- GET /api/v1/tickets/{ticket_id}/whatsapp-contact · **ticket_whatsapp_contact** · API-68ed9debf201 · [backend/app/modules/tickets/routes.py:2511](../../../../backend/app/modules/tickets/routes.py#L2511)
- GET /api/v1/tickets/{ticket_id}/work-timer · **ticket_work_timer** · API-caf0fb6497f5 · [backend/app/modules/tickets/routes.py:2870](../../../../backend/app/modules/tickets/routes.py#L2870)
- POST /api/v1/tickets/{ticket_id}/work-timer/{action} · **change_ticket_work_timer** · API-a39abc726e84 · [backend/app/modules/tickets/routes.py:2901](../../../../backend/app/modules/tickets/routes.py#L2901)
- GET /api/v1/tickets/{ticket_id}/worklogs · **list_ticket_worklogs** · API-e7ba24cd80a5 · [backend/app/modules/tickets/routes.py:2958](../../../../backend/app/modules/tickets/routes.py#L2958)
- POST /api/v1/tickets/{ticket_id}/worklogs · **create_ticket_worklog** · API-4f219fd2d2a8 · [backend/app/modules/tickets/routes.py:2975](../../../../backend/app/modules/tickets/routes.py#L2975)
- PATCH /api/v1/tickets/{ticket_id}/worklogs/{worklog_id} · **update_ticket_worklog** · API-dbd346a40f16 · [backend/app/modules/tickets/routes.py:3022](../../../../backend/app/modules/tickets/routes.py#L3022)
- POST /api/v1/tickets/{ticket_id}/worklogs/{worklog_id}/decision · **decide_ticket_worklog** · API-f0d96848ed76 · [backend/app/modules/tickets/routes.py:3122](../../../../backend/app/modules/tickets/routes.py#L3122)
- POST /api/v1/tickets/{ticket_id}/worklogs/{worklog_id}/submit · **submit_ticket_worklog** · API-33715fa2ad9f · [backend/app/modules/tickets/routes.py:3084](../../../../backend/app/modules/tickets/routes.py#L3084)

## Data ownership and dependencies

- Tables: DB-ticket_types, DB-ticket_statuses, DB-ticket_flags, DB-ticket_flag_assignments, DB-support_assistant_preferences, DB-root_causes, DB-resolution_outcomes, DB-ticket_root_causes, DB-ticket_resolution_services, DB-ticket_satisfaction, DB-ticket_resolution_history, DB-ticket_live_updates, DB-tickets, DB-ticket_deletion_requests, DB-ticket_shift_handovers, DB-ticket_assignment_history, DB-ticket_comments, DB-ticket_followers, DB-ticket_templates, DB-ticket_tasks, DB-ticket_worklogs, DB-ticket_work_sessions, DB-ticket_checklist_items, DB-ticket_status_history, DB-ticket_attachments, DB-ticket_relations
- Imports from: MOD-clients, MOD-complaints, MOD-configuration, MOD-contracts, MOD-entitlements, MOD-escalations, MOD-iam, MOD-notifications, MOD-projects, MOD-service_management, MOD-sla, MOD-ticket_flags, MOD-uat
- Imported by: MOD-client_portal, MOD-clients, MOD-complaints, MOD-configuration, MOD-contracts, MOD-customer_success, MOD-dashboards, MOD-entitlements, MOD-escalations, MOD-finance, MOD-home, MOD-iam, MOD-imports, MOD-integrations, MOD-internal_operations, MOD-knowledge_base, MOD-kpis, MOD-local_ai, MOD-notifications, MOD-outlook_email, MOD-platform, MOD-pre_tickets, MOD-projects, MOD-reports, MOD-service_checklists, MOD-service_management, MOD-sla, MOD-ticket_flags, MOD-ticket_reports, MOD-uat, MOD-visits, MOD-work_assignments

## Source index

- [backend/app/modules/tickets/__init__.py](../../../../backend/app/modules/tickets/__init__.py)
- [backend/app/modules/tickets/attachments.py](../../../../backend/app/modules/tickets/attachments.py)
- [backend/app/modules/tickets/inquiry.py](../../../../backend/app/modules/tickets/inquiry.py)
- [backend/app/modules/tickets/live_update.py](../../../../backend/app/modules/tickets/live_update.py)
- [backend/app/modules/tickets/models.py](../../../../backend/app/modules/tickets/models.py)
- [backend/app/modules/tickets/routes.py](../../../../backend/app/modules/tickets/routes.py)
- [backend/app/modules/tickets/satisfaction.py](../../../../backend/app/modules/tickets/satisfaction.py)
- [backend/app/modules/tickets/satisfaction_tokens.py](../../../../backend/app/modules/tickets/satisfaction_tokens.py)
- [backend/app/modules/tickets/schemas.py](../../../../backend/app/modules/tickets/schemas.py)
- [backend/app/modules/tickets/service.py](../../../../backend/app/modules/tickets/service.py)
- [backend/app/modules/tickets/timeline.py](../../../../backend/app/modules/tickets/timeline.py)
- [backend/app/modules/tickets/work_sessions.py](../../../../backend/app/modules/tickets/work_sessions.py)
- [backend/app/modules/tickets/workflow.py](../../../../backend/app/modules/tickets/workflow.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 89. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: configuration.manage, dashboard.manager, support_assistant.follow_up.view, ticket.assign.team, ticket.bulk.status, ticket.change.status, ticket.comment.public, ticket.create, ticket.delete.approve, ticket.delete.request, ticket.escalate, ticket.help.request, ticket.help.return, ticket.live_update.send, ticket.mention, ticket.pre_ticket.convert_assign, ticket.pre_ticket.create, ticket.pre_ticket.queue.process, ticket.relate, ticket.satisfaction.send, ticket.template.create, ticket.template.manage, ticket.trash.restore, ticket.trash.view, ticket.view.all, ticket.view.department, ticket.view.own, ticket.view.team
- Browser consumers linked by request template: [frontend/src/components/ServiceManagementCards.tsx](../../../../frontend/src/components/ServiceManagementCards.tsx), [frontend/src/components/TicketOptionPicker.tsx](../../../../frontend/src/components/TicketOptionPicker.tsx), [frontend/src/components/TicketSendActions.tsx](../../../../frontend/src/components/TicketSendActions.tsx), [frontend/src/layouts/AppLayout.tsx](../../../../frontend/src/layouts/AppLayout.tsx), [frontend/src/pages/CallCenterAssistant.tsx](../../../../frontend/src/pages/CallCenterAssistant.tsx), [frontend/src/pages/ChangeRequestWorkspacePage.tsx](../../../../frontend/src/pages/ChangeRequestWorkspacePage.tsx), [frontend/src/pages/ContractsPage.tsx](../../../../frontend/src/pages/ContractsPage.tsx), [frontend/src/pages/CreateChangeRequestPage.tsx](../../../../frontend/src/pages/CreateChangeRequestPage.tsx), [frontend/src/pages/CreateTicketPage.tsx](../../../../frontend/src/pages/CreateTicketPage.tsx), [frontend/src/pages/CrmCatalogsPage.tsx](../../../../frontend/src/pages/CrmCatalogsPage.tsx), [frontend/src/pages/FeaturePolicyControl.tsx](../../../../frontend/src/pages/FeaturePolicyControl.tsx), [frontend/src/pages/HomePage.tsx](../../../../frontend/src/pages/HomePage.tsx), [frontend/src/pages/InboundIntegrationSettings.tsx](../../../../frontend/src/pages/InboundIntegrationSettings.tsx), [frontend/src/pages/KnowledgePage.tsx](../../../../frontend/src/pages/KnowledgePage.tsx), [frontend/src/pages/MyWorkspacePage.tsx](../../../../frontend/src/pages/MyWorkspacePage.tsx), [frontend/src/pages/PortalCreateTicketPage.tsx](../../../../frontend/src/pages/PortalCreateTicketPage.tsx), [frontend/src/pages/PortalTicketDetailPage.tsx](../../../../frontend/src/pages/PortalTicketDetailPage.tsx), [frontend/src/pages/PortalTicketsPage.tsx](../../../../frontend/src/pages/PortalTicketsPage.tsx), [frontend/src/pages/PreTicketsPage.tsx](../../../../frontend/src/pages/PreTicketsPage.tsx), [frontend/src/pages/ProblemWorkspacePage.tsx](../../../../frontend/src/pages/ProblemWorkspacePage.tsx), [frontend/src/pages/SatisfactionPage.tsx](../../../../frontend/src/pages/SatisfactionPage.tsx), [frontend/src/pages/SavedViewsPage.tsx](../../../../frontend/src/pages/SavedViewsPage.tsx), [frontend/src/pages/SupportWorkspacePage.tsx](../../../../frontend/src/pages/SupportWorkspacePage.tsx), [frontend/src/pages/TicketDetailPage.tsx](../../../../frontend/src/pages/TicketDetailPage.tsx), [frontend/src/pages/TicketLiveUpdatePage.tsx](../../../../frontend/src/pages/TicketLiveUpdatePage.tsx), [frontend/src/pages/TicketTemplatesPage.tsx](../../../../frontend/src/pages/TicketTemplatesPage.tsx), [frontend/src/pages/TicketsPage.tsx](../../../../frontend/src/pages/TicketsPage.tsx)
- Selected workflow traces: WF-TICKET-INTAKE, WF-TICKET-STATUS, WF-WORKLOG, WF-ATTACHMENTS
- Test filename matches for review: [backend/app/tests/test_pre_tickets.py](../../../../backend/app/tests/test_pre_tickets.py), [backend/app/tests/test_ticket_concurrency.py](../../../../backend/app/tests/test_ticket_concurrency.py), [backend/app/tests/test_ticket_filter_parameter_limit.py](../../../../backend/app/tests/test_ticket_filter_parameter_limit.py), [backend/app/tests/test_ticket_reports.py](../../../../backend/app/tests/test_ticket_reports.py), [backend/app/tests/test_ticket_web_push.py](../../../../backend/app/tests/test_ticket_web_push.py), [backend/app/tests/test_ticket_workflow.py](../../../../backend/app/tests/test_ticket_workflow.py), [backend/app/tests/test_tickets.py](../../../../backend/app/tests/test_tickets.py), [backend/app/tests/test_wave2a_ticket_notifications.py](../../../../backend/app/tests/test_wave2a_ticket_notifications.py), [frontend/src/test/TicketCardResolutionNavigation.test.ts](../../../../frontend/src/test/TicketCardResolutionNavigation.test.ts), [frontend/src/test/TicketDetailResolutionWorkspace.test.ts](../../../../frontend/src/test/TicketDetailResolutionWorkspace.test.ts), [frontend/src/test/TicketFlagsPanel.test.tsx](../../../../frontend/src/test/TicketFlagsPanel.test.tsx), [frontend/src/test/TicketLiveUpdatePolling.test.ts](../../../../frontend/src/test/TicketLiveUpdatePolling.test.ts), [frontend/src/test/TicketNavigationAndPendingLane.test.ts](../../../../frontend/src/test/TicketNavigationAndPendingLane.test.ts), [frontend/src/test/TicketSavedViewDates.test.ts](../../../../frontend/src/test/TicketSavedViewDates.test.ts), [frontend/src/test/TicketWidgetDrilldown.test.ts](../../../../frontend/src/test/TicketWidgetDrilldown.test.ts), [frontend/src/test/TicketWorkflowListLayout.test.ts](../../../../frontend/src/test/TicketWorkflowListLayout.test.ts)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-resolution_outcomes | 8 | MOD-knowledge_base, MOD-tickets | [backend/app/modules/tickets/models.py:118](../../../../backend/app/modules/tickets/models.py#L118) |
| DB-root_causes | 9 | MOD-dashboards, MOD-imports, MOD-knowledge_base, MOD-local_ai, MOD-service_management, MOD-tickets, MOD-uat | [backend/app/modules/tickets/models.py:104](../../../../backend/app/modules/tickets/models.py#L104) |
| DB-support_assistant_preferences | 11 | MOD-home, MOD-tickets | [backend/app/modules/tickets/models.py:86](../../../../backend/app/modules/tickets/models.py#L86) |
| DB-ticket_assignment_history | 7 | MOD-clients, MOD-dashboards, MOD-imports, MOD-reports, MOD-service_checklists, MOD-sla, MOD-ticket_reports, MOD-tickets | [backend/app/modules/tickets/models.py:427](../../../../backend/app/modules/tickets/models.py#L427) |
| DB-ticket_attachments | 12 | MOD-tickets | [backend/app/modules/tickets/models.py:597](../../../../backend/app/modules/tickets/models.py#L597) |
| DB-ticket_checklist_items | 10 | MOD-tickets | [backend/app/modules/tickets/models.py:568](../../../../backend/app/modules/tickets/models.py#L568) |
| DB-ticket_comments | 7 | MOD-client_portal, MOD-clients, MOD-imports, MOD-integrations, MOD-local_ai, MOD-outlook_email, MOD-reports, MOD-tickets | [backend/app/modules/tickets/models.py:443](../../../../backend/app/modules/tickets/models.py#L443) |
| DB-ticket_deletion_requests | 11 | MOD-tickets | [backend/app/modules/tickets/models.py:381](../../../../backend/app/modules/tickets/models.py#L381) |
| DB-ticket_flag_assignments | 14 | MOD-integrations, MOD-ticket_flags, MOD-tickets | [backend/app/modules/tickets/models.py:67](../../../../backend/app/modules/tickets/models.py#L67) |
| DB-ticket_flags | 11 | MOD-iam, MOD-integrations, MOD-ticket_flags | [backend/app/modules/tickets/models.py:52](../../../../backend/app/modules/tickets/models.py#L52) |
| DB-ticket_followers | 4 | MOD-dashboards, MOD-kpis, MOD-tickets | [backend/app/modules/tickets/models.py:468](../../../../backend/app/modules/tickets/models.py#L468) |
| DB-ticket_live_updates | 9 | MOD-tickets | [backend/app/modules/tickets/models.py:211](../../../../backend/app/modules/tickets/models.py#L211) |
| DB-ticket_relations | 7 | MOD-tickets | [backend/app/modules/tickets/models.py:627](../../../../backend/app/modules/tickets/models.py#L627) |
| DB-ticket_resolution_history | 16 | MOD-tickets | [backend/app/modules/tickets/models.py:183](../../../../backend/app/modules/tickets/models.py#L183) |
| DB-ticket_resolution_services | 4 | MOD-tickets | [backend/app/modules/tickets/models.py:145](../../../../backend/app/modules/tickets/models.py#L145) |
| DB-ticket_root_causes | 4 | MOD-dashboards, MOD-tickets | [backend/app/modules/tickets/models.py:130](../../../../backend/app/modules/tickets/models.py#L130) |
| DB-ticket_satisfaction | 18 | MOD-customer_success, MOD-dashboards, MOD-tickets | [backend/app/modules/tickets/models.py:158](../../../../backend/app/modules/tickets/models.py#L158) |
| DB-ticket_shift_handovers | 10 | MOD-tickets | [backend/app/modules/tickets/models.py:411](../../../../backend/app/modules/tickets/models.py#L411) |
| DB-ticket_status_history | 8 | MOD-clients, MOD-complaints, MOD-dashboards, MOD-imports, MOD-kpis, MOD-reports, MOD-service_checklists, MOD-service_management, MOD-ticket_reports, MOD-tickets | [backend/app/modules/tickets/models.py:582](../../../../backend/app/modules/tickets/models.py#L582) |
| DB-ticket_statuses | 8 | MOD-client_portal, MOD-complaints, MOD-dashboards, MOD-escalations, MOD-home, MOD-iam, MOD-imports, MOD-integrations, MOD-kpis, MOD-reports, MOD-service_checklists, MOD-service_management, MOD-ticket_reports, MOD-tickets, MOD-uat | [backend/app/modules/tickets/models.py:39](../../../../backend/app/modules/tickets/models.py#L39) |
| DB-ticket_tasks | 11 | MOD-dashboards, MOD-kpis, MOD-service_checklists, MOD-tickets | [backend/app/modules/tickets/models.py:507](../../../../backend/app/modules/tickets/models.py#L507) |
| DB-ticket_templates | 24 | MOD-tickets | [backend/app/modules/tickets/models.py:478](../../../../backend/app/modules/tickets/models.py#L478) |
| DB-ticket_types | 8 | MOD-client_portal, MOD-clients, MOD-configuration, MOD-contracts, MOD-dashboards, MOD-escalations, MOD-iam, MOD-imports, MOD-integrations, MOD-local_ai, MOD-outlook_email, MOD-pre_tickets, MOD-reports, MOD-service_checklists, MOD-service_management, MOD-sla, MOD-ticket_reports, MOD-tickets, MOD-uat | [backend/app/modules/tickets/models.py:24](../../../../backend/app/modules/tickets/models.py#L24) |
| DB-ticket_work_sessions | 5 | MOD-tickets | [backend/app/modules/tickets/models.py:552](../../../../backend/app/modules/tickets/models.py#L552) |
| DB-ticket_worklogs | 17 | MOD-clients, MOD-dashboards, MOD-home, MOD-local_ai, MOD-reports, MOD-ticket_reports, MOD-tickets | [backend/app/modules/tickets/models.py:523](../../../../backend/app/modules/tickets/models.py#L523) |
| DB-tickets | 78 | MOD-client_portal, MOD-clients, MOD-complaints, MOD-contracts, MOD-customer_success, MOD-dashboards, MOD-entitlements, MOD-escalations, MOD-finance, MOD-home, MOD-imports, MOD-integrations, MOD-knowledge_base, MOD-kpis, MOD-local_ai, MOD-notifications, MOD-outlook_email, MOD-projects, MOD-reports, MOD-service_checklists, MOD-service_management, MOD-sla, MOD-ticket_flags, MOD-ticket_reports, MOD-tickets, MOD-uat, MOD-visits, MOD-work_assignments | [backend/app/modules/tickets/models.py:227](../../../../backend/app/modules/tickets/models.py#L227) |
