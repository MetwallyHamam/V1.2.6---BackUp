# Notifications

**MOD-notifications** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/escalation-rules · **list_rules** · API-1cbbe688dcfd · [backend/app/modules/notifications/routes.py:429](../../../../backend/app/modules/notifications/routes.py#L429)
- POST /api/v1/escalation-rules · **create_escalation_rule** · API-e748c9499532 · [backend/app/modules/notifications/routes.py:443](../../../../backend/app/modules/notifications/routes.py#L443)
- PATCH /api/v1/escalation-rules/{rule_id} · **update_escalation_rule** · API-de390bd6803a · [backend/app/modules/notifications/routes.py:474](../../../../backend/app/modules/notifications/routes.py#L474)
- POST /api/v1/escalations/evaluate · **evaluate** · API-45714bb70ff7 · [backend/app/modules/notifications/routes.py:510](../../../../backend/app/modules/notifications/routes.py#L510)
- GET /api/v1/escalations/scheduler-status · **scheduler_status** · API-be6ccfa342dc · [backend/app/modules/notifications/routes.py:526](../../../../backend/app/modules/notifications/routes.py#L526)
- GET /api/v1/notification-preferences/me · **get_notification_preferences** · API-9f3d29265f9e · [backend/app/modules/notifications/routes.py:297](../../../../backend/app/modules/notifications/routes.py#L297)
- PUT /api/v1/notification-preferences/me · **update_notification_preferences** · API-0b449310b767 · [backend/app/modules/notifications/routes.py:313](../../../../backend/app/modules/notifications/routes.py#L313)
- GET /api/v1/notification-push/config · **push_config** · API-591b416f864f · [backend/app/modules/notifications/routes.py:44](../../../../backend/app/modules/notifications/routes.py#L44)
- PUT /api/v1/notification-push/device · **register_device** · API-480bec2b0ddc · [backend/app/modules/notifications/routes.py:40](../../../../backend/app/modules/notifications/routes.py#L40)
- POST /api/v1/notification-push/device/remove · **remove_device** · API-df77ace55f27 · [backend/app/modules/notifications/routes.py:41](../../../../backend/app/modules/notifications/routes.py#L41)
- GET /api/v1/notification-views · **list_notification_views** · API-8d1d8ab81928 · [backend/app/modules/notifications/routes.py:334](../../../../backend/app/modules/notifications/routes.py#L334)
- POST /api/v1/notification-views · **create_notification_view** · API-089f433aa458 · [backend/app/modules/notifications/routes.py:347](../../../../backend/app/modules/notifications/routes.py#L347)
- DELETE /api/v1/notification-views/{view_id} · **delete_notification_view** · API-4b4811769fb9 · [backend/app/modules/notifications/routes.py:367](../../../../backend/app/modules/notifications/routes.py#L367)
- GET /api/v1/notifications · **list_notifications** · API-1cd3ddc227f4 · [backend/app/modules/notifications/routes.py:121](../../../../backend/app/modules/notifications/routes.py#L121)
- POST /api/v1/notifications/bulk-dismiss · **bulk_dismiss** · API-5931379a0d05 · [backend/app/modules/notifications/routes.py:233](../../../../backend/app/modules/notifications/routes.py#L233)
- POST /api/v1/notifications/bulk-read · **bulk_mark_read** · API-b528311ad4e4 · [backend/app/modules/notifications/routes.py:219](../../../../backend/app/modules/notifications/routes.py#L219)
- POST /api/v1/notifications/email/process · **process_email** · API-175761a1e179 · [backend/app/modules/notifications/routes.py:534](../../../../backend/app/modules/notifications/routes.py#L534)
- POST /api/v1/notifications/mark-all-read · **mark_all_read** · API-1e8ee555cfd3 · [backend/app/modules/notifications/routes.py:265](../../../../backend/app/modules/notifications/routes.py#L265)
- POST /api/v1/notifications/mentions/acknowledge-all · **acknowledge_all_mentions** · API-44c7fe860416 · [backend/app/modules/notifications/routes.py:150](../../../../backend/app/modules/notifications/routes.py#L150)
- POST /api/v1/notifications/realtime-ticket · **create_realtime_ticket** · API-e91b6e7a0111 · [backend/app/modules/notifications/routes.py:383](../../../../backend/app/modules/notifications/routes.py#L383)
- POST /api/v1/notifications/sms/process · **process_sms** · API-1b832baf6a15 · [backend/app/modules/notifications/routes.py:554](../../../../backend/app/modules/notifications/routes.py#L554)
- POST /api/v1/notifications/teams/process · **process_teams** · API-c8df54c42fc7 · [backend/app/modules/notifications/routes.py:563](../../../../backend/app/modules/notifications/routes.py#L563)
- WEBSOCKET /api/v1/notifications/ws · **notification_socket** · API-fec24045fcac · [backend/app/modules/notifications/routes.py:388](../../../../backend/app/modules/notifications/routes.py#L388)
- POST /api/v1/notifications/{notification_id}/acknowledge · **acknowledge_notification** · API-6b3c7bf146e4 · [backend/app/modules/notifications/routes.py:168](../../../../backend/app/modules/notifications/routes.py#L168)
- POST /api/v1/notifications/{notification_id}/dismiss · **dismiss_notification** · API-7be0d692a5a2 · [backend/app/modules/notifications/routes.py:248](../../../../backend/app/modules/notifications/routes.py#L248)
- POST /api/v1/notifications/{notification_id}/read · **mark_read** · API-e1c7d9a14bd4 · [backend/app/modules/notifications/routes.py:189](../../../../backend/app/modules/notifications/routes.py#L189)

## Data ownership and dependencies

- Tables: DB-notifications, DB-notification_preferences, DB-notification_views, DB-event_outbox, DB-ticket_notification_rules, DB-email_deliveries, DB-sms_deliveries, DB-teams_deliveries
- Imports from: MOD-clients, MOD-configuration, MOD-contracts, MOD-escalations, MOD-iam, MOD-tickets
- Imported by: MOD-complaints, MOD-configuration, MOD-contracts, MOD-entitlements, MOD-escalations, MOD-home, MOD-iam, MOD-integrations, MOD-kpis, MOD-news, MOD-outlook_email, MOD-platform, MOD-pre_tickets, MOD-projects, MOD-service_checklists, MOD-service_management, MOD-shifts, MOD-tickets, MOD-uat, MOD-visits, MOD-work_assignments

## Source index

- [backend/app/modules/notifications/__init__.py](../../../../backend/app/modules/notifications/__init__.py)
- [backend/app/modules/notifications/email_service.py](../../../../backend/app/modules/notifications/email_service.py)
- [backend/app/modules/notifications/email_template.py](../../../../backend/app/modules/notifications/email_template.py)
- [backend/app/modules/notifications/models.py](../../../../backend/app/modules/notifications/models.py)
- [backend/app/modules/notifications/realtime.py](../../../../backend/app/modules/notifications/realtime.py)
- [backend/app/modules/notifications/routes.py](../../../../backend/app/modules/notifications/routes.py)
- [backend/app/modules/notifications/schemas.py](../../../../backend/app/modules/notifications/schemas.py)
- [backend/app/modules/notifications/sms_service.py](../../../../backend/app/modules/notifications/sms_service.py)
- [backend/app/modules/notifications/teams_service.py](../../../../backend/app/modules/notifications/teams_service.py)
- [backend/app/modules/notifications/ticket_creation.py](../../../../backend/app/modules/notifications/ticket_creation.py)
- [backend/app/modules/notifications/web_push.py](../../../../backend/app/modules/notifications/web_push.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 26. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: configuration.manage
- Browser consumers linked by request template: [frontend/src/layouts/AppLayout.tsx](../../../../frontend/src/layouts/AppLayout.tsx), [frontend/src/pages/EscalationsPage.tsx](../../../../frontend/src/pages/EscalationsPage.tsx), [frontend/src/pages/NotificationsPage.tsx](../../../../frontend/src/pages/NotificationsPage.tsx), [frontend/src/pages/SystemOperationsPage.tsx](../../../../frontend/src/pages/SystemOperationsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_notification_actions.py](../../../../backend/app/tests/test_notification_actions.py), [backend/app/tests/test_realtime_notifications.py](../../../../backend/app/tests/test_realtime_notifications.py), [backend/app/tests/test_wave2a_ticket_notifications.py](../../../../backend/app/tests/test_wave2a_ticket_notifications.py), [frontend/src/test/ContractNotificationSettings.test.tsx](../../../../frontend/src/test/ContractNotificationSettings.test.tsx), [frontend/src/test/SessionRefreshNotifications.test.ts](../../../../frontend/src/test/SessionRefreshNotifications.test.ts)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-email_deliveries | 11 | MOD-configuration, MOD-notifications | [backend/app/modules/notifications/models.py:130](../../../../backend/app/modules/notifications/models.py#L130) |
| DB-event_outbox | 11 | MOD-complaints, MOD-configuration, MOD-contracts, MOD-escalations, MOD-iam, MOD-kpis, MOD-notifications, MOD-service_checklists, MOD-service_management, MOD-tickets, MOD-work_assignments | [backend/app/modules/notifications/models.py:74](../../../../backend/app/modules/notifications/models.py#L74) |
| DB-notification_preferences | 7 | MOD-notifications | [backend/app/modules/notifications/models.py:45](../../../../backend/app/modules/notifications/models.py#L45) |
| DB-notification_views | 7 | MOD-notifications | [backend/app/modules/notifications/models.py:60](../../../../backend/app/modules/notifications/models.py#L60) |
| DB-notifications | 13 | MOD-contracts, MOD-entitlements, MOD-escalations, MOD-home, MOD-iam, MOD-integrations, MOD-news, MOD-notifications, MOD-pre_tickets, MOD-projects, MOD-service_checklists, MOD-service_management, MOD-shifts, MOD-tickets, MOD-uat, MOD-visits, MOD-work_assignments | [backend/app/modules/notifications/models.py:21](../../../../backend/app/modules/notifications/models.py#L21) |
| DB-sms_deliveries | 11 | MOD-notifications | [backend/app/modules/notifications/models.py:151](../../../../backend/app/modules/notifications/models.py#L151) |
| DB-teams_deliveries | 8 | MOD-notifications | [backend/app/modules/notifications/models.py:172](../../../../backend/app/modules/notifications/models.py#L172) |
| DB-ticket_notification_rules | 17 | MOD-configuration, MOD-notifications | [backend/app/modules/notifications/models.py:106](../../../../backend/app/modules/notifications/models.py#L106) |
