# Service Checklists

**MOD-service_checklists** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/public/service-checklists/{token} · **public_occurrence** · API-94ecce2a2eb6 · [backend/app/modules/service_checklists/routes.py:1012](../../../../backend/app/modules/service_checklists/routes.py#L1012)
- GET /api/v1/service-checklists/assignees · **list_checklist_assignees** · API-d5cc76faaf2c · [backend/app/modules/service_checklists/routes.py:630](../../../../backend/app/modules/service_checklists/routes.py#L630)
- POST /api/v1/service-checklists/assignments/import · **import_assignments** · API-2babdec00437 · [backend/app/modules/service_checklists/routes.py:2701](../../../../backend/app/modules/service_checklists/routes.py#L2701)
- GET /api/v1/service-checklists/assignments/import-template · **export_assignment_template** · API-29d8bc41d02f · [backend/app/modules/service_checklists/routes.py:2622](../../../../backend/app/modules/service_checklists/routes.py#L2622)
- GET /api/v1/service-checklists/occurrences · **list_occurrences** · API-66db62d1254f · [backend/app/modules/service_checklists/routes.py:832](../../../../backend/app/modules/service_checklists/routes.py#L832)
- POST /api/v1/service-checklists/occurrences · **create_occurrence** · API-4db4f689c5c6 · [backend/app/modules/service_checklists/routes.py:1052](../../../../backend/app/modules/service_checklists/routes.py#L1052)
- POST /api/v1/service-checklists/occurrences/process-reminders · **process_reminders** · API-766cd88381ed · [backend/app/modules/service_checklists/routes.py:2869](../../../../backend/app/modules/service_checklists/routes.py#L2869)
- GET /api/v1/service-checklists/occurrences/{occurrence_id} · **occurrence_detail** · API-77e8526431e5 · [backend/app/modules/service_checklists/routes.py:861](../../../../backend/app/modules/service_checklists/routes.py#L861)
- POST /api/v1/service-checklists/occurrences/{occurrence_id}/block · **block_occurrence** · API-e37101bdefda · [backend/app/modules/service_checklists/routes.py:1091](../../../../backend/app/modules/service_checklists/routes.py#L1091)
- POST /api/v1/service-checklists/occurrences/{occurrence_id}/cancel · **cancel_occurrence** · API-bcdcc19b5ff0 · [backend/app/modules/service_checklists/routes.py:1947](../../../../backend/app/modules/service_checklists/routes.py#L1947)
- POST /api/v1/service-checklists/occurrences/{occurrence_id}/complete · **complete_occurrence** · API-71a332a071dc · [backend/app/modules/service_checklists/routes.py:1455](../../../../backend/app/modules/service_checklists/routes.py#L1455)
- GET /api/v1/service-checklists/occurrences/{occurrence_id}/completion-preview · **preview_completion** · API-1daa00944add · [backend/app/modules/service_checklists/routes.py:1444](../../../../backend/app/modules/service_checklists/routes.py#L1444)
- POST /api/v1/service-checklists/occurrences/{occurrence_id}/evidence · **upload_evidence** · API-c5bfc2133653 · [backend/app/modules/service_checklists/routes.py:1831](../../../../backend/app/modules/service_checklists/routes.py#L1831)
- GET /api/v1/service-checklists/occurrences/{occurrence_id}/evidence/{evidence_id}/download · **download_evidence** · API-1e904fd61064 · [backend/app/modules/service_checklists/routes.py:1865](../../../../backend/app/modules/service_checklists/routes.py#L1865)
- PUT /api/v1/service-checklists/occurrences/{occurrence_id}/execution-draft · **save_execution_draft** · API-e154fac19926 · [backend/app/modules/service_checklists/routes.py:885](../../../../backend/app/modules/service_checklists/routes.py#L885)
- GET /api/v1/service-checklists/occurrences/{occurrence_id}/export.xlsx · **export_occurrence_tasks** · API-a9f556482107 · [backend/app/modules/service_checklists/routes.py:917](../../../../backend/app/modules/service_checklists/routes.py#L917)
- POST /api/v1/service-checklists/occurrences/{occurrence_id}/items · **add_simple_item** · API-ff9815f9d2f7 · [backend/app/modules/service_checklists/routes.py:1173](../../../../backend/app/modules/service_checklists/routes.py#L1173)
- DELETE /api/v1/service-checklists/occurrences/{occurrence_id}/items/{item_id} · **delete_simple_item** · API-050bc92b5e6f · [backend/app/modules/service_checklists/routes.py:1282](../../../../backend/app/modules/service_checklists/routes.py#L1282)
- PUT /api/v1/service-checklists/occurrences/{occurrence_id}/items/{item_id} · **update_simple_item** · API-70554f8a9641 · [backend/app/modules/service_checklists/routes.py:1234](../../../../backend/app/modules/service_checklists/routes.py#L1234)
- POST /api/v1/service-checklists/occurrences/{occurrence_id}/items/{item_id}/client-handoff · **client_handoff** · API-7b6fdc5b4541 · [backend/app/modules/service_checklists/routes.py:1344](../../../../backend/app/modules/service_checklists/routes.py#L1344)
- POST /api/v1/service-checklists/occurrences/{occurrence_id}/items/{item_id}/complete · **complete_item** · API-31685a636c98 · [backend/app/modules/service_checklists/routes.py:1129](../../../../backend/app/modules/service_checklists/routes.py#L1129)
- PATCH /api/v1/service-checklists/occurrences/{occurrence_id}/items/{item_id}/details · **update_item_details** · API-79e6b1bd2021 · [backend/app/modules/service_checklists/routes.py:1316](../../../../backend/app/modules/service_checklists/routes.py#L1316)
- POST /api/v1/service-checklists/occurrences/{occurrence_id}/quick-complete · **quick_complete_occurrence** · API-2e10aac24b25 · [backend/app/modules/service_checklists/routes.py:1617](../../../../backend/app/modules/service_checklists/routes.py#L1617)
- POST /api/v1/service-checklists/occurrences/{occurrence_id}/reassign · **reassign_occurrence** · API-be6d17d4167b · [backend/app/modules/service_checklists/routes.py:1895](../../../../backend/app/modules/service_checklists/routes.py#L1895)
- POST /api/v1/service-checklists/occurrences/{occurrence_id}/share · **share_occurrence** · API-9cac68525579 · [backend/app/modules/service_checklists/routes.py:971](../../../../backend/app/modules/service_checklists/routes.py#L971)
- POST /api/v1/service-checklists/occurrences/{occurrence_id}/start · **start_occurrence** · API-66292df82529 · [backend/app/modules/service_checklists/routes.py:1065](../../../../backend/app/modules/service_checklists/routes.py#L1065)
- GET /api/v1/service-checklists/reports/summary · **checklist_report** · API-41bef7da1de1 · [backend/app/modules/service_checklists/routes.py:2959](../../../../backend/app/modules/service_checklists/routes.py#L2959)
- POST /api/v1/service-checklists/schedule-generation/run · **generate_due_schedules** · API-0b9a2ea6c725 · [backend/app/modules/service_checklists/routes.py:2823](../../../../backend/app/modules/service_checklists/routes.py#L2823)
- GET /api/v1/service-checklists/schedules · **list_schedules** · API-1d1b6b6732d4 · [backend/app/modules/service_checklists/routes.py:2012](../../../../backend/app/modules/service_checklists/routes.py#L2012)
- POST /api/v1/service-checklists/schedules · **create_schedule** · API-a8273601e202 · [backend/app/modules/service_checklists/routes.py:2266](../../../../backend/app/modules/service_checklists/routes.py#L2266)
- POST /api/v1/service-checklists/schedules/bulk-assign · **bulk_assign_schedules** · API-ab05aa902385 · [backend/app/modules/service_checklists/routes.py:2527](../../../../backend/app/modules/service_checklists/routes.py#L2527)
- POST /api/v1/service-checklists/schedules/bulk-reminders · **send_bulk_assignment_reminders** · API-d6fcbe9c1f91 · [backend/app/modules/service_checklists/routes.py:2214](../../../../backend/app/modules/service_checklists/routes.py#L2214)
- POST /api/v1/service-checklists/schedules/bulk-transfer · **bulk_transfer_schedules** · API-a2e36b7b7c74 · [backend/app/modules/service_checklists/routes.py:2505](../../../../backend/app/modules/service_checklists/routes.py#L2505)
- POST /api/v1/service-checklists/schedules/preview · **preview_schedule** · API-2b4d48fef4f5 · [backend/app/modules/service_checklists/routes.py:2236](../../../../backend/app/modules/service_checklists/routes.py#L2236)
- POST /api/v1/service-checklists/schedules/{schedule_id}/cadence · **set_schedule_cadence** · API-67e23cf57b13 · [backend/app/modules/service_checklists/routes.py:2357](../../../../backend/app/modules/service_checklists/routes.py#L2357)
- POST /api/v1/service-checklists/schedules/{schedule_id}/events · **add_schedule_event** · API-0853cfe61bc1 · [backend/app/modules/service_checklists/routes.py:2071](../../../../backend/app/modules/service_checklists/routes.py#L2071)
- GET /api/v1/service-checklists/schedules/{schedule_id}/history · **schedule_history** · API-21a048cdc5f6 · [backend/app/modules/service_checklists/routes.py:2039](../../../../backend/app/modules/service_checklists/routes.py#L2039)
- POST /api/v1/service-checklists/schedules/{schedule_id}/reassign · **reassign_schedule** · API-a75367881728 · [backend/app/modules/service_checklists/routes.py:2417](../../../../backend/app/modules/service_checklists/routes.py#L2417)
- POST /api/v1/service-checklists/schedules/{schedule_id}/reminder · **send_assignment_reminder** · API-40e2562daaa2 · [backend/app/modules/service_checklists/routes.py:2129](../../../../backend/app/modules/service_checklists/routes.py#L2129)
- POST /api/v1/service-checklists/schedules/{schedule_id}/state · **set_schedule_state** · API-169146c699b4 · [backend/app/modules/service_checklists/routes.py:2313](../../../../backend/app/modules/service_checklists/routes.py#L2313)
- GET /api/v1/service-checklists/templates · **list_templates** · API-89fb34053045 · [backend/app/modules/service_checklists/routes.py:645](../../../../backend/app/modules/service_checklists/routes.py#L645)
- POST /api/v1/service-checklists/templates · **create_template** · API-30beb1fe306c · [backend/app/modules/service_checklists/routes.py:664](../../../../backend/app/modules/service_checklists/routes.py#L664)
- DELETE /api/v1/service-checklists/templates/{template_id} · **retire_template** · API-75ff54ed8782 · [backend/app/modules/service_checklists/routes.py:794](../../../../backend/app/modules/service_checklists/routes.py#L794)
- PUT /api/v1/service-checklists/templates/{template_id} · **update_template** · API-592cd83a500e · [backend/app/modules/service_checklists/routes.py:712](../../../../backend/app/modules/service_checklists/routes.py#L712)
- POST /api/v1/service-checklists/templates/{template_id}/publish · **publish_template** · API-b1e0b56def25 · [backend/app/modules/service_checklists/routes.py:765](../../../../backend/app/modules/service_checklists/routes.py#L765)

## Data ownership and dependencies

- Tables: DB-service_checklist_templates, DB-service_checklist_template_items, DB-service_checklist_occurrences, DB-service_checklist_occurrence_items, DB-service_delivery_records, DB-service_checklist_evidence, DB-service_checklist_share_links, DB-service_checklist_schedules
- Imports from: MOD-clients, MOD-iam, MOD-notifications, MOD-tickets
- Imported by: MOD-clients, MOD-customer_success, MOD-home, MOD-platform, MOD-reports

## Source index

- [backend/app/modules/service_checklists/__init__.py](../../../../backend/app/modules/service_checklists/__init__.py)
- [backend/app/modules/service_checklists/attachments.py](../../../../backend/app/modules/service_checklists/attachments.py)
- [backend/app/modules/service_checklists/models.py](../../../../backend/app/modules/service_checklists/models.py)
- [backend/app/modules/service_checklists/routes.py](../../../../backend/app/modules/service_checklists/routes.py)
- [backend/app/modules/service_checklists/schemas.py](../../../../backend/app/modules/service_checklists/schemas.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 45. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: service_checklist.export, service_checklist.perform, service_checklist.reassign, service_checklist.report.view, service_checklist.schedule.manage, service_checklist.template.manage, service_checklist.template.view, service_checklist.view_all, service_checklist.view_own, service_checklist.view_team
- Browser consumers linked by request template: [frontend/src/pages/PublicChecklistEventPage.tsx](../../../../frontend/src/pages/PublicChecklistEventPage.tsx), [frontend/src/pages/ServiceChecklistAssignments.tsx](../../../../frontend/src/pages/ServiceChecklistAssignments.tsx), [frontend/src/pages/ServiceChecklistBoard.tsx](../../../../frontend/src/pages/ServiceChecklistBoard.tsx), [frontend/src/pages/ServiceChecklistSchedulePanel.tsx](../../../../frontend/src/pages/ServiceChecklistSchedulePanel.tsx), [frontend/src/pages/ServiceChecklistsPage.tsx](../../../../frontend/src/pages/ServiceChecklistsPage.tsx), [frontend/src/pages/SimpleChecklistWorkspace.tsx](../../../../frontend/src/pages/SimpleChecklistWorkspace.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_service_checklists.py](../../../../backend/app/tests/test_service_checklists.py), [frontend/src/test/ServiceChecklistBoard.test.ts](../../../../frontend/src/test/ServiceChecklistBoard.test.ts), [frontend/src/test/ServiceChecklistWizards.test.tsx](../../../../frontend/src/test/ServiceChecklistWizards.test.tsx)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-service_checklist_evidence | 8 | MOD-service_checklists | [backend/app/modules/service_checklists/models.py:161](../../../../backend/app/modules/service_checklists/models.py#L161) |
| DB-service_checklist_occurrence_items | 23 | MOD-customer_success, MOD-home, MOD-reports, MOD-service_checklists | [backend/app/modules/service_checklists/models.py:110](../../../../backend/app/modules/service_checklists/models.py#L110) |
| DB-service_checklist_occurrences | 27 | MOD-customer_success, MOD-home, MOD-reports, MOD-service_checklists | [backend/app/modules/service_checklists/models.py:69](../../../../backend/app/modules/service_checklists/models.py#L69) |
| DB-service_checklist_schedules | 16 | MOD-service_checklists | [backend/app/modules/service_checklists/models.py:192](../../../../backend/app/modules/service_checklists/models.py#L192) |
| DB-service_checklist_share_links | 7 | MOD-service_checklists | [backend/app/modules/service_checklists/models.py:176](../../../../backend/app/modules/service_checklists/models.py#L176) |
| DB-service_checklist_template_items | 14 | MOD-service_checklists | [backend/app/modules/service_checklists/models.py:44](../../../../backend/app/modules/service_checklists/models.py#L44) |
| DB-service_checklist_templates | 12 | MOD-service_checklists | [backend/app/modules/service_checklists/models.py:22](../../../../backend/app/modules/service_checklists/models.py#L22) |
| DB-service_delivery_records | 8 | MOD-clients, MOD-service_checklists | [backend/app/modules/service_checklists/models.py:146](../../../../backend/app/modules/service_checklists/models.py#L146) |
