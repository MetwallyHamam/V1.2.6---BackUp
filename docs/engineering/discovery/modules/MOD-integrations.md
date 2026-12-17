# Integrations

**MOD-integrations** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/integrations/api-clients · **list_api_clients** · API-1cc96f612113 · [backend/app/modules/integrations/routes.py:565](../../../../backend/app/modules/integrations/routes.py#L565)
- POST /api/v1/integrations/api-clients · **create_api_client** · API-b5f636da1381 · [backend/app/modules/integrations/routes.py:863](../../../../backend/app/modules/integrations/routes.py#L863)
- DELETE /api/v1/integrations/api-clients/{api_client_id} · **revoke_api_client** · API-27b110ed01d1 · [backend/app/modules/integrations/routes.py:925](../../../../backend/app/modules/integrations/routes.py#L925)
- GET /api/v1/integrations/api-users/{user_id}/documentation · **api_user_documentation** · API-f1f491f24999 · [backend/app/modules/integrations/vendor_routes.py:232](../../../../backend/app/modules/integrations/vendor_routes.py#L232)
- POST /api/v1/integrations/api/tickets · **create_api_ticket** · API-abde1c5b4fbb · [backend/app/modules/integrations/routes.py:1032](../../../../backend/app/modules/integrations/routes.py#L1032)
- GET /api/v1/integrations/api/tickets/{ticket_id} · **get_api_ticket_status** · API-207d8c499244 · [backend/app/modules/integrations/routes.py:1145](../../../../backend/app/modules/integrations/routes.py#L1145)
- PATCH /api/v1/integrations/api/tickets/{ticket_id}/status · **update_api_ticket_status** · API-4eec8949c6d1 · [backend/app/modules/integrations/routes.py:1158](../../../../backend/app/modules/integrations/routes.py#L1158)
- POST /api/v1/integrations/auth/token · **integration_token** · API-bdda5da26d3a · [backend/app/modules/integrations/vendor_routes.py:195](../../../../backend/app/modules/integrations/vendor_routes.py#L195)
- POST /api/v1/integrations/email/events · **receive_email_event** · API-62788b98cc2e · [backend/app/modules/integrations/routes.py:664](../../../../backend/app/modules/integrations/routes.py#L664)
- POST /api/v1/integrations/form-sessions · **create_form_session** · API-2627fa2961c5 · [backend/app/modules/integrations/vendor_routes.py:313](../../../../backend/app/modules/integrations/vendor_routes.py#L313)
- GET /api/v1/integrations/inbound-pre-ticket/settings · **get_inbound_pre_ticket_settings** · API-583ec0de2ce2 · [backend/app/modules/integrations/routes.py:169](../../../../backend/app/modules/integrations/routes.py#L169)
- PUT /api/v1/integrations/inbound-pre-ticket/settings · **update_inbound_pre_ticket_settings** · API-cabe4665aad9 · [backend/app/modules/integrations/routes.py:177](../../../../backend/app/modules/integrations/routes.py#L177)
- GET /api/v1/integrations/inbound/v1/{integration_key}/clients · **inbound_clients** · API-2810c31b02bb · [backend/app/modules/integrations/routes.py:477](../../../../backend/app/modules/integrations/routes.py#L477)
- POST /api/v1/integrations/inbound/v1/{integration_key}/requests · **receive_inbound_pre_ticket** · API-ec951421f80b · [backend/app/modules/integrations/routes.py:219](../../../../backend/app/modules/integrations/routes.py#L219)
- GET /api/v1/integrations/inbound/v1/{integration_key}/requests/{event_id} · **inbound_request_status** · API-1d6285b88981 · [backend/app/modules/integrations/routes.py:515](../../../../backend/app/modules/integrations/routes.py#L515)
- GET /api/v1/integrations/inbound/v1/{integration_key}/ticket-types · **inbound_ticket_types** · API-3f596732f395 · [backend/app/modules/integrations/routes.py:499](../../../../backend/app/modules/integrations/routes.py#L499)
- POST /api/v1/integrations/inbound/{integration_key}/requests · **receive_inbound_pre_ticket** · API-358ed774ef01 · [backend/app/modules/integrations/routes.py:213](../../../../backend/app/modules/integrations/routes.py#L213)
- POST /api/v1/integrations/itop/tickets/import · **import_itop_tickets** · API-43b4e1db53c8 · [backend/app/modules/integrations/routes.py:779](../../../../backend/app/modules/integrations/routes.py#L779)
- POST /api/v1/integrations/monitoring/events · **receive_monitoring_event** · API-4702713c224e · [backend/app/modules/integrations/routes.py:574](../../../../backend/app/modules/integrations/routes.py#L574)
- POST /api/v1/integrations/pre-tickets · **create_external_pre_ticket** · API-2f70ae710777 · [backend/app/modules/integrations/vendor_routes.py:285](../../../../backend/app/modules/integrations/vendor_routes.py#L285)
- GET /api/v1/integrations/public/forms/{token} · **public_form** · API-c4a8d26286f9 · [backend/app/modules/integrations/vendor_routes.py:340](../../../../backend/app/modules/integrations/vendor_routes.py#L340)
- POST /api/v1/integrations/public/forms/{token} · **submit_public_form** · API-77eeacebee6f · [backend/app/modules/integrations/vendor_routes.py:352](../../../../backend/app/modules/integrations/vendor_routes.py#L352)
- GET /api/v1/integrations/transactions/{transaction_token} · **transaction_status** · API-4ac6b53d38be · [backend/app/modules/integrations/vendor_routes.py:300](../../../../backend/app/modules/integrations/vendor_routes.py#L300)

## Data ownership and dependencies

- Tables: DB-integration_deliveries, DB-legacy_ticket_maps, DB-integration_api_clients, DB-external_form_sessions, DB-integration_transactions
- Imports from: MOD-clients, MOD-configuration, MOD-contracts, MOD-iam, MOD-notifications, MOD-pre_tickets, MOD-tickets
- Imported by: MOD-platform

## Source index

- [backend/app/modules/integrations/__init__.py](../../../../backend/app/modules/integrations/__init__.py)
- [backend/app/modules/integrations/models.py](../../../../backend/app/modules/integrations/models.py)
- [backend/app/modules/integrations/routes.py](../../../../backend/app/modules/integrations/routes.py)
- [backend/app/modules/integrations/schemas.py](../../../../backend/app/modules/integrations/schemas.py)
- [backend/app/modules/integrations/vendor_models.py](../../../../backend/app/modules/integrations/vendor_models.py)
- [backend/app/modules/integrations/vendor_routes.py](../../../../backend/app/modules/integrations/vendor_routes.py)
- [backend/app/modules/integrations/vendor_schemas.py](../../../../backend/app/modules/integrations/vendor_schemas.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 23. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: configuration.manage
- Browser consumers linked by request template: [frontend/src/pages/EditUserPage.tsx](../../../../frontend/src/pages/EditUserPage.tsx), [frontend/src/pages/ExternalPreTicketPage.tsx](../../../../frontend/src/pages/ExternalPreTicketPage.tsx), [frontend/src/pages/InboundIntegrationSettings.tsx](../../../../frontend/src/pages/InboundIntegrationSettings.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_integrations.py](../../../../backend/app/tests/test_integrations.py), [backend/app/tests/test_vendor_integrations.py](../../../../backend/app/tests/test_vendor_integrations.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-external_form_sessions | 14 | No other model import resolved | [backend/app/modules/integrations/vendor_models.py:11](../../../../backend/app/modules/integrations/vendor_models.py#L11) |
| DB-integration_api_clients | 14 | MOD-integrations | [backend/app/modules/integrations/models.py:57](../../../../backend/app/modules/integrations/models.py#L57) |
| DB-integration_deliveries | 12 | MOD-integrations | [backend/app/modules/integrations/models.py:20](../../../../backend/app/modules/integrations/models.py#L20) |
| DB-integration_transactions | 9 | No other model import resolved | [backend/app/modules/integrations/vendor_models.py:31](../../../../backend/app/modules/integrations/vendor_models.py#L31) |
| DB-legacy_ticket_maps | 7 | MOD-integrations | [backend/app/modules/integrations/models.py:42](../../../../backend/app/modules/integrations/models.py#L42) |
