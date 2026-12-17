# Configuration

**MOD-configuration** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/system/backups · **get_backups** · API-576d46ea1950 · [backend/app/modules/configuration/routes.py:1194](../../../../backend/app/modules/configuration/routes.py#L1194)
- POST /api/v1/system/backups · **create_backup** · API-30b61a704e2a · [backend/app/modules/configuration/routes.py:1202](../../../../backend/app/modules/configuration/routes.py#L1202)
- GET /api/v1/system/configuration/email-delivery-status · **email_delivery_status** · API-f9bfb30d878f · [backend/app/modules/configuration/routes.py:984](../../../../backend/app/modules/configuration/routes.py#L984)
- GET /api/v1/system/configuration/local-ai · **get_local_ai_configuration** · API-09f1cdb03e82 · [backend/app/modules/configuration/routes.py:821](../../../../backend/app/modules/configuration/routes.py#L821)
- PUT /api/v1/system/configuration/local-ai · **put_local_ai_configuration** · API-37ad84ce7f35 · [backend/app/modules/configuration/routes.py:860](../../../../backend/app/modules/configuration/routes.py#L860)
- GET /api/v1/system/configuration/local-ai/folders · **browse_local_ai_folders** · API-99f4b68503ce · [backend/app/modules/configuration/routes.py:909](../../../../backend/app/modules/configuration/routes.py#L909)
- POST /api/v1/system/configuration/local-ai/test · **test_local_ai_configuration** · API-c2af39d695a6 · [backend/app/modules/configuration/routes.py:933](../../../../backend/app/modules/configuration/routes.py#L933)
- GET /api/v1/system/configuration/smtp · **get_smtp_configuration** · API-92bd1a32f9c2 · [backend/app/modules/configuration/routes.py:969](../../../../backend/app/modules/configuration/routes.py#L969)
- PUT /api/v1/system/configuration/smtp · **put_smtp_configuration** · API-d30fe7bfcaf8 · [backend/app/modules/configuration/routes.py:973](../../../../backend/app/modules/configuration/routes.py#L973)
- POST /api/v1/system/configuration/smtp/test · **test_smtp_connection** · API-835f9e752769 · [backend/app/modules/configuration/routes.py:978](../../../../backend/app/modules/configuration/routes.py#L978)
- GET /api/v1/system/configuration/storage · **get_storage_configuration** · API-df7274b9296c · [backend/app/modules/configuration/routes.py:814](../../../../backend/app/modules/configuration/routes.py#L814)
- PUT /api/v1/system/configuration/storage · **put_storage_configuration** · API-c1a6a86a177b · [backend/app/modules/configuration/routes.py:957](../../../../backend/app/modules/configuration/routes.py#L957)
- GET /api/v1/system/feature-policies · **list_features** · API-ad9b91775268 · [backend/app/modules/configuration/feature_routes.py:140](../../../../backend/app/modules/configuration/feature_routes.py#L140)
- GET /api/v1/system/feature-policies/{feature_key}/effective · **preview_effective_policy** · API-9651509dc516 · [backend/app/modules/configuration/feature_routes.py:164](../../../../backend/app/modules/configuration/feature_routes.py#L164)
- GET /api/v1/system/feature-policies/{feature_key}/policies · **list_feature_policies** · API-9863d89242af · [backend/app/modules/configuration/feature_routes.py:152](../../../../backend/app/modules/configuration/feature_routes.py#L152)
- PUT /api/v1/system/feature-policies/{feature_key}/policies · **put_feature_policy** · API-4e0e27e78d95 · [backend/app/modules/configuration/feature_routes.py:180](../../../../backend/app/modules/configuration/feature_routes.py#L180)
- DELETE /api/v1/system/feature-policies/{feature_key}/policies/{policy_id} · **delete_feature_policy** · API-4066db55bb52 · [backend/app/modules/configuration/feature_routes.py:237](../../../../backend/app/modules/configuration/feature_routes.py#L237)
- GET /api/v1/system/pre-ticket-form-fields · **get_pre_ticket_form_fields** · API-7a41bb6f101f · [backend/app/modules/configuration/routes.py:1082](../../../../backend/app/modules/configuration/routes.py#L1082)
- PUT /api/v1/system/pre-ticket-form-fields · **update_pre_ticket_form_fields** · API-91e66872a69d · [backend/app/modules/configuration/routes.py:1088](../../../../backend/app/modules/configuration/routes.py#L1088)
- GET /api/v1/system/site-settings · **get_site_settings** · API-6b032a92719d · [backend/app/modules/configuration/routes.py:603](../../../../backend/app/modules/configuration/routes.py#L603)
- PUT /api/v1/system/site-settings · **update_site_settings** · API-ee8c18136540 · [backend/app/modules/configuration/routes.py:801](../../../../backend/app/modules/configuration/routes.py#L801)
- GET /api/v1/system/site-settings/categories · **list_site_settings_categories** · API-0fda97983587 · [backend/app/modules/configuration/routes.py:644](../../../../backend/app/modules/configuration/routes.py#L644)
- PUT /api/v1/system/site-settings/categories/general · **update_general_site_settings** · API-f9ca0764f5d7 · [backend/app/modules/configuration/routes.py:696](../../../../backend/app/modules/configuration/routes.py#L696)
- GET /api/v1/system/site-settings/categories/{category} · **get_site_settings_category** · API-10f2ea76a074 · [backend/app/modules/configuration/routes.py:678](../../../../backend/app/modules/configuration/routes.py#L678)
- PUT /api/v1/system/site-settings/first-response-start-mode · **update_first_response_start_mode** · API-4003f1973df6 · [backend/app/modules/configuration/routes.py:619](../../../../backend/app/modules/configuration/routes.py#L619)
- GET /api/v1/system/site-settings/support-assistant · **get_support_assistant_settings** · API-133264833d48 · [backend/app/modules/configuration/routes.py:407](../../../../backend/app/modules/configuration/routes.py#L407)
- PUT /api/v1/system/site-settings/support-assistant · **update_support_assistant_settings** · API-cecd2dbfb82c · [backend/app/modules/configuration/routes.py:419](../../../../backend/app/modules/configuration/routes.py#L419)
- GET /api/v1/system/status · **get_system_status** · API-53b77ce39d1b · [backend/app/modules/configuration/routes.py:1185](../../../../backend/app/modules/configuration/routes.py#L1185)
- GET /api/v1/system/ticket-default-product · **get_ticket_default_product** · API-e11fef2c4d2d · [backend/app/modules/configuration/routes.py:1028](../../../../backend/app/modules/configuration/routes.py#L1028)
- PUT /api/v1/system/ticket-default-product · **update_ticket_default_product** · API-3e858a7fbef1 · [backend/app/modules/configuration/routes.py:1037](../../../../backend/app/modules/configuration/routes.py#L1037)
- GET /api/v1/system/ticket-form-fields · **get_ticket_form_fields** · API-73ae83e53f14 · [backend/app/modules/configuration/routes.py:1102](../../../../backend/app/modules/configuration/routes.py#L1102)
- PUT /api/v1/system/ticket-form-fields · **update_ticket_form_fields** · API-bc781f26120b · [backend/app/modules/configuration/routes.py:1111](../../../../backend/app/modules/configuration/routes.py#L1111)
- GET /api/v1/system/ticket-notifications/portal · **get_portal_ticket_email** · API-9a572b47d5e9 · [backend/app/modules/configuration/routes.py:729](../../../../backend/app/modules/configuration/routes.py#L729)
- PUT /api/v1/system/ticket-notifications/portal · **put_portal_ticket_email** · API-89763c7060c4 · [backend/app/modules/configuration/routes.py:734](../../../../backend/app/modules/configuration/routes.py#L734)
- GET /api/v1/system/ticket-notifications/rules · **list_ticket_notification_rules** · API-8bcea8429f4c · [backend/app/modules/configuration/routes.py:768](../../../../backend/app/modules/configuration/routes.py#L768)
- POST /api/v1/system/ticket-notifications/rules · **create_ticket_notification_rule** · API-ea5d83b65155 · [backend/app/modules/configuration/routes.py:772](../../../../backend/app/modules/configuration/routes.py#L772)
- DELETE /api/v1/system/ticket-notifications/rules/{rule_id} · **delete_ticket_notification_rule** · API-b07cb9553695 · [backend/app/modules/configuration/routes.py:790](../../../../backend/app/modules/configuration/routes.py#L790)
- PUT /api/v1/system/ticket-notifications/rules/{rule_id} · **update_ticket_notification_rule** · API-8f883d90f515 · [backend/app/modules/configuration/routes.py:778](../../../../backend/app/modules/configuration/routes.py#L778)
- GET /api/v1/system/ticket-notifications/templates · **get_ticket_notification_templates** · API-22c64a2aa328 · [backend/app/modules/configuration/routes.py:751](../../../../backend/app/modules/configuration/routes.py#L751)
- PUT /api/v1/system/ticket-notifications/templates · **put_ticket_notification_templates** · API-d076083f96f4 · [backend/app/modules/configuration/routes.py:756](../../../../backend/app/modules/configuration/routes.py#L756)
- POST /api/v1/system/ticket-notifications/test · **test_ticket_notification** · API-22733e6567be · [backend/app/modules/configuration/routes.py:745](../../../../backend/app/modules/configuration/routes.py#L745)
- GET /api/v1/system/time-settings · **get_time_settings** · API-60a3c7105567 · [backend/app/modules/configuration/routes.py:608](../../../../backend/app/modules/configuration/routes.py#L608)

## Data ownership and dependencies

- Tables: DB-ticket_form_field_settings, DB-site_settings, DB-feature_definitions, DB-feature_policies
- Imports from: MOD-clients, MOD-contracts, MOD-escalations, MOD-iam, MOD-notifications, MOD-tickets
- Imported by: MOD-complaints, MOD-contracts, MOD-entitlements, MOD-escalations, MOD-iam, MOD-integrations, MOD-kpis, MOD-local_ai, MOD-maintenance, MOD-notifications, MOD-outlook_email, MOD-platform, MOD-pre_tickets, MOD-sla, MOD-tickets

## Source index

- [backend/app/modules/configuration/__init__.py](../../../../backend/app/modules/configuration/__init__.py)
- [backend/app/modules/configuration/feature_routes.py](../../../../backend/app/modules/configuration/feature_routes.py)
- [backend/app/modules/configuration/features.py](../../../../backend/app/modules/configuration/features.py)
- [backend/app/modules/configuration/models.py](../../../../backend/app/modules/configuration/models.py)
- [backend/app/modules/configuration/policy_service.py](../../../../backend/app/modules/configuration/policy_service.py)
- [backend/app/modules/configuration/routes.py](../../../../backend/app/modules/configuration/routes.py)
- [backend/app/modules/configuration/service.py](../../../../backend/app/modules/configuration/service.py)
- [backend/app/modules/configuration/ticket_form.py](../../../../backend/app/modules/configuration/ticket_form.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 42. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: configuration.manage, feature_policy.manage, feature_policy.view, ticket.create, ticket.pre_ticket.create
- Browser consumers linked by request template: [frontend/src/App.tsx](../../../../frontend/src/App.tsx), [frontend/src/pages/CreateChangeRequestPage.tsx](../../../../frontend/src/pages/CreateChangeRequestPage.tsx), [frontend/src/pages/CreateTicketPage.tsx](../../../../frontend/src/pages/CreateTicketPage.tsx), [frontend/src/pages/CrmCatalogsPage.tsx](../../../../frontend/src/pages/CrmCatalogsPage.tsx), [frontend/src/pages/FeaturePolicyControl.tsx](../../../../frontend/src/pages/FeaturePolicyControl.tsx), [frontend/src/pages/PreTicketsPage.tsx](../../../../frontend/src/pages/PreTicketsPage.tsx), [frontend/src/pages/SupportAssistantSettings.tsx](../../../../frontend/src/pages/SupportAssistantSettings.tsx), [frontend/src/pages/SupportWorkspacePage.tsx](../../../../frontend/src/pages/SupportWorkspacePage.tsx), [frontend/src/pages/SystemOperationsPage.tsx](../../../../frontend/src/pages/SystemOperationsPage.tsx), [frontend/src/pages/TicketDetailPage.tsx](../../../../frontend/src/pages/TicketDetailPage.tsx), [frontend/src/pages/TicketFormSettingsPage.tsx](../../../../frontend/src/pages/TicketFormSettingsPage.tsx), [frontend/src/pages/TicketNotificationSettings.tsx](../../../../frontend/src/pages/TicketNotificationSettings.tsx), [frontend/src/pages/TicketsPage.tsx](../../../../frontend/src/pages/TicketsPage.tsx)
- Selected workflow traces: WF-BACKUP
- Test filename matches for review: [backend/app/tests/test_local_ai_provider_configuration.py](../../../../backend/app/tests/test_local_ai_provider_configuration.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-feature_definitions | 9 | MOD-configuration, MOD-iam | [backend/app/modules/configuration/models.py:41](../../../../backend/app/modules/configuration/models.py#L41) |
| DB-feature_policies | 17 | MOD-configuration | [backend/app/modules/configuration/models.py:55](../../../../backend/app/modules/configuration/models.py#L55) |
| DB-site_settings | 3 | MOD-complaints, MOD-configuration, MOD-contracts, MOD-escalations, MOD-iam, MOD-integrations, MOD-kpis, MOD-local_ai, MOD-notifications, MOD-outlook_email, MOD-sla, MOD-tickets | [backend/app/modules/configuration/models.py:34](../../../../backend/app/modules/configuration/models.py#L34) |
| DB-ticket_form_field_settings | 6 | MOD-configuration, MOD-iam | [backend/app/modules/configuration/models.py:21](../../../../backend/app/modules/configuration/models.py#L21) |
