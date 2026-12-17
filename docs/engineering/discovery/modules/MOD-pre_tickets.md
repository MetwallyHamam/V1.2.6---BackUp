# Pre Tickets

**MOD-pre_tickets** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- POST /api/v1/pre-tickets · **submit_pre_ticket** · API-9441a43c52db · [backend/app/modules/pre_tickets/routes.py:99](../../../../backend/app/modules/pre_tickets/routes.py#L99)
- GET /api/v1/pre-tickets/metrics/summary · **pre_ticket_metrics** · API-59acdccce5c6 · [backend/app/modules/pre_tickets/routes.py:420](../../../../backend/app/modules/pre_tickets/routes.py#L420)
- GET /api/v1/pre-tickets/mine · **my_pre_tickets** · API-d10687072956 · [backend/app/modules/pre_tickets/routes.py:141](../../../../backend/app/modules/pre_tickets/routes.py#L141)
- GET /api/v1/pre-tickets/queue · **queue_pre_tickets** · API-a27f7bcf4a74 · [backend/app/modules/pre_tickets/routes.py:150](../../../../backend/app/modules/pre_tickets/routes.py#L150)
- GET /api/v1/pre-tickets/queue/export · **export_queue_pre_tickets** · API-e33ccc0dd40b · [backend/app/modules/pre_tickets/routes.py:164](../../../../backend/app/modules/pre_tickets/routes.py#L164)
- GET /api/v1/pre-tickets/queue/views · **queue_views** · API-76e76de13dfa · [backend/app/modules/pre_tickets/routes.py:180](../../../../backend/app/modules/pre_tickets/routes.py#L180)
- POST /api/v1/pre-tickets/queue/views · **create_queue_view** · API-e07596946149 · [backend/app/modules/pre_tickets/routes.py:185](../../../../backend/app/modules/pre_tickets/routes.py#L185)
- DELETE /api/v1/pre-tickets/queue/views/{view_id} · **delete_queue_view** · API-ad8a1259ad8a · [backend/app/modules/pre_tickets/routes.py:198](../../../../backend/app/modules/pre_tickets/routes.py#L198)
- GET /api/v1/pre-tickets/{pre_ticket_id} · **get_pre_ticket** · API-9298bd464163 · [backend/app/modules/pre_tickets/routes.py:207](../../../../backend/app/modules/pre_tickets/routes.py#L207)
- POST /api/v1/pre-tickets/{pre_ticket_id}/cancel · **cancel_pre_ticket** · API-035c2fb4597a · [backend/app/modules/pre_tickets/routes.py:283](../../../../backend/app/modules/pre_tickets/routes.py#L283)
- POST /api/v1/pre-tickets/{pre_ticket_id}/claim · **claim_pre_ticket** · API-708a22eb36a4 · [backend/app/modules/pre_tickets/routes.py:216](../../../../backend/app/modules/pre_tickets/routes.py#L216)
- POST /api/v1/pre-tickets/{pre_ticket_id}/confirm · **confirm_and_create_ticket** · API-0e652fcddf08 · [backend/app/modules/pre_tickets/routes.py:393](../../../../backend/app/modules/pre_tickets/routes.py#L393)
- POST /api/v1/pre-tickets/{pre_ticket_id}/convert · **convert_and_assign_to_creator** · API-538a8e4ce622 · [backend/app/modules/pre_tickets/routes.py:362](../../../../backend/app/modules/pre_tickets/routes.py#L362)
- POST /api/v1/pre-tickets/{pre_ticket_id}/needs-information · **request_information** · API-c690ff34a5f6 · [backend/app/modules/pre_tickets/routes.py:236](../../../../backend/app/modules/pre_tickets/routes.py#L236)
- POST /api/v1/pre-tickets/{pre_ticket_id}/reject · **reject_pre_ticket** · API-3db349bf8191 · [backend/app/modules/pre_tickets/routes.py:267](../../../../backend/app/modules/pre_tickets/routes.py#L267)
- POST /api/v1/pre-tickets/{pre_ticket_id}/respond · **respond_to_information_request** · API-124b0eb80a81 · [backend/app/modules/pre_tickets/routes.py:252](../../../../backend/app/modules/pre_tickets/routes.py#L252)

## Data ownership and dependencies

- Tables: DB-engineer_pre_tickets, DB-pre_ticket_queue_views
- Imports from: MOD-clients, MOD-configuration, MOD-iam, MOD-notifications, MOD-tickets
- Imported by: MOD-integrations, MOD-platform

## Source index

- [backend/app/modules/pre_tickets/__init__.py](../../../../backend/app/modules/pre_tickets/__init__.py)
- [backend/app/modules/pre_tickets/models.py](../../../../backend/app/modules/pre_tickets/models.py)
- [backend/app/modules/pre_tickets/routes.py](../../../../backend/app/modules/pre_tickets/routes.py)
- [backend/app/modules/pre_tickets/schemas.py](../../../../backend/app/modules/pre_tickets/schemas.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 16. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: ticket.pre_ticket.convert_assign, ticket.pre_ticket.create, ticket.pre_ticket.fast_convert.self, ticket.pre_ticket.queue.process, ticket.pre_ticket.queue.view, ticket.pre_ticket.report, ticket.pre_ticket.view.own
- Browser consumers linked by request template: [frontend/src/pages/PreTicketsPage.tsx](../../../../frontend/src/pages/PreTicketsPage.tsx), [frontend/src/pages/SupportWorkspacePage.tsx](../../../../frontend/src/pages/SupportWorkspacePage.tsx), [frontend/src/pages/TicketsPage.tsx](../../../../frontend/src/pages/TicketsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_pre_tickets.py](../../../../backend/app/tests/test_pre_tickets.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-engineer_pre_tickets | 35 | MOD-integrations, MOD-pre_tickets | [backend/app/modules/pre_tickets/models.py:21](../../../../backend/app/modules/pre_tickets/models.py#L21) |
| DB-pre_ticket_queue_views | 7 | MOD-pre_tickets | [backend/app/modules/pre_tickets/models.py:71](../../../../backend/app/modules/pre_tickets/models.py#L71) |
