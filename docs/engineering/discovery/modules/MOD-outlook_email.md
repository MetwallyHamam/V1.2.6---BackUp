# Outlook Email

**MOD-outlook_email** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/system/outlook-email/configuration · **get_configuration** · API-22cfafa4c673 · [backend/app/modules/outlook_email/routes.py:132](../../../../backend/app/modules/outlook_email/routes.py#L132)
- PUT /api/v1/system/outlook-email/configuration · **put_configuration** · API-4aa4d7b2e9d7 · [backend/app/modules/outlook_email/routes.py:145](../../../../backend/app/modules/outlook_email/routes.py#L145)
- POST /api/v1/system/outlook-email/connection-test · **test_connection** · API-d05ca7dae5dc · [backend/app/modules/outlook_email/routes.py:219](../../../../backend/app/modules/outlook_email/routes.py#L219)
- GET /api/v1/system/outlook-email/health · **outlook_health** · API-e8a8cf283d58 · [backend/app/modules/outlook_email/routes.py:202](../../../../backend/app/modules/outlook_email/routes.py#L202)
- GET /api/v1/system/outlook-email/lifecycle · **validate_lifecycle** · API-deaadeede2af · [backend/app/modules/outlook_email/routes.py:322](../../../../backend/app/modules/outlook_email/routes.py#L322)
- POST /api/v1/system/outlook-email/lifecycle · **receive_lifecycle** · API-c969e8668083 · [backend/app/modules/outlook_email/routes.py:327](../../../../backend/app/modules/outlook_email/routes.py#L327)
- GET /api/v1/system/outlook-email/messages · **list_processed_messages** · API-8db2fff494a5 · [backend/app/modules/outlook_email/routes.py:400](../../../../backend/app/modules/outlook_email/routes.py#L400)
- GET /api/v1/system/outlook-email/outbound · **list_outbound** · API-66debf560e5f · [backend/app/modules/outlook_email/routes.py:428](../../../../backend/app/modules/outlook_email/routes.py#L428)
- POST /api/v1/system/outlook-email/outbound/{delivery_id}/replay · **replay_outbound** · API-7dd8ef9bfac1 · [backend/app/modules/outlook_email/routes.py:436](../../../../backend/app/modules/outlook_email/routes.py#L436)
- POST /api/v1/system/outlook-email/process-outbound · **process_outbound_queue** · API-45d7b12b8769 · [backend/app/modules/outlook_email/routes.py:418](../../../../backend/app/modules/outlook_email/routes.py#L418)
- POST /api/v1/system/outlook-email/process-queue · **process_queue** · API-d266ff871bce · [backend/app/modules/outlook_email/routes.py:376](../../../../backend/app/modules/outlook_email/routes.py#L376)
- POST /api/v1/system/outlook-email/subscription · **create_subscription** · API-7bf696e931af · [backend/app/modules/outlook_email/routes.py:236](../../../../backend/app/modules/outlook_email/routes.py#L236)
- POST /api/v1/system/outlook-email/subscription/renew · **renew_subscription** · API-88229881a89d · [backend/app/modules/outlook_email/routes.py:273](../../../../backend/app/modules/outlook_email/routes.py#L273)
- POST /api/v1/system/outlook-email/sync · **synchronize_mailbox** · API-502e2aca22e8 · [backend/app/modules/outlook_email/routes.py:345](../../../../backend/app/modules/outlook_email/routes.py#L345)
- GET /api/v1/system/outlook-email/templates · **list_templates** · API-8e7fabe4036c · [backend/app/modules/outlook_email/routes.py:171](../../../../backend/app/modules/outlook_email/routes.py#L171)
- PUT /api/v1/system/outlook-email/templates/{event_key} · **put_template** · API-71cec8cd7e2b · [backend/app/modules/outlook_email/routes.py:179](../../../../backend/app/modules/outlook_email/routes.py#L179)
- GET /api/v1/system/outlook-email/webhook · **validate_webhook** · API-01528338933a · [backend/app/modules/outlook_email/routes.py:292](../../../../backend/app/modules/outlook_email/routes.py#L292)
- POST /api/v1/system/outlook-email/webhook · **receive_webhook** · API-27097794c5a5 · [backend/app/modules/outlook_email/routes.py:297](../../../../backend/app/modules/outlook_email/routes.py#L297)

## Data ownership and dependencies

- Tables: DB-outlook_email_templates, DB-outlook_subscriptions, DB-outlook_notifications, DB-outlook_messages, DB-outlook_outbound_deliveries
- Imports from: MOD-clients, MOD-configuration, MOD-entitlements, MOD-iam, MOD-notifications, MOD-tickets
- Imported by: MOD-escalations, MOD-iam, MOD-platform

## Source index

- [backend/app/modules/outlook_email/__init__.py](../../../../backend/app/modules/outlook_email/__init__.py)
- [backend/app/modules/outlook_email/graph_client.py](../../../../backend/app/modules/outlook_email/graph_client.py)
- [backend/app/modules/outlook_email/models.py](../../../../backend/app/modules/outlook_email/models.py)
- [backend/app/modules/outlook_email/outbound.py](../../../../backend/app/modules/outlook_email/outbound.py)
- [backend/app/modules/outlook_email/processor.py](../../../../backend/app/modules/outlook_email/processor.py)
- [backend/app/modules/outlook_email/routes.py](../../../../backend/app/modules/outlook_email/routes.py)
- [backend/app/modules/outlook_email/scheduler.py](../../../../backend/app/modules/outlook_email/scheduler.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 18. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: configuration.manage
- Browser consumers linked by request template: [frontend/src/pages/OutlookEmailSettings.tsx](../../../../frontend/src/pages/OutlookEmailSettings.tsx)
- Selected workflow traces: WF-OUTLOOK
- Test filename matches for review: [backend/app/tests/test_outlook_email.py](../../../../backend/app/tests/test_outlook_email.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-outlook_email_templates | 8 | MOD-iam, MOD-outlook_email | [backend/app/modules/outlook_email/models.py:20](../../../../backend/app/modules/outlook_email/models.py#L20) |
| DB-outlook_messages | 15 | MOD-outlook_email | [backend/app/modules/outlook_email/models.py:69](../../../../backend/app/modules/outlook_email/models.py#L69) |
| DB-outlook_notifications | 12 | MOD-outlook_email | [backend/app/modules/outlook_email/models.py:49](../../../../backend/app/modules/outlook_email/models.py#L49) |
| DB-outlook_outbound_deliveries | 15 | MOD-outlook_email | [backend/app/modules/outlook_email/models.py:94](../../../../backend/app/modules/outlook_email/models.py#L94) |
| DB-outlook_subscriptions | 12 | MOD-outlook_email | [backend/app/modules/outlook_email/models.py:32](../../../../backend/app/modules/outlook_email/models.py#L32) |
