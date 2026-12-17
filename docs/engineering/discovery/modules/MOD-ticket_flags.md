# Ticket Flags

**MOD-ticket_flags** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/ticket-flags · **list_flags** · API-5395f2aaabf8 · [backend/app/modules/ticket_flags/routes.py:49](../../../../backend/app/modules/ticket_flags/routes.py#L49)
- POST /api/v1/ticket-flags · **create_flag** · API-8743843edfdd · [backend/app/modules/ticket_flags/routes.py:60](../../../../backend/app/modules/ticket_flags/routes.py#L60)
- POST /api/v1/ticket-flags/assignment/{assignment_id}/remove · **remove_flag** · API-2c4c69d412f7 · [backend/app/modules/ticket_flags/routes.py:155](../../../../backend/app/modules/ticket_flags/routes.py#L155)
- GET /api/v1/ticket-flags/ticket/{ticket_id} · **ticket_flags** · API-dba53f713e71 · [backend/app/modules/ticket_flags/routes.py:84](../../../../backend/app/modules/ticket_flags/routes.py#L84)
- POST /api/v1/ticket-flags/ticket/{ticket_id} · **apply_flag** · API-004699bad573 · [backend/app/modules/ticket_flags/routes.py:94](../../../../backend/app/modules/ticket_flags/routes.py#L94)
- DELETE /api/v1/ticket-flags/{flag_id} · **delete_flag** · API-09a23650d53c · [backend/app/modules/ticket_flags/routes.py:74](../../../../backend/app/modules/ticket_flags/routes.py#L74)
- PATCH /api/v1/ticket-flags/{flag_id} · **update_flag** · API-a2fe84416abc · [backend/app/modules/ticket_flags/routes.py:65](../../../../backend/app/modules/ticket_flags/routes.py#L65)

## Data ownership and dependencies

- Tables: No mapped table identified.
- Imports from: MOD-contracts, MOD-iam, MOD-tickets
- Imported by: MOD-iam, MOD-platform, MOD-service_management, MOD-tickets

## Source index

- [backend/app/modules/ticket_flags/__init__.py](../../../../backend/app/modules/ticket_flags/__init__.py)
- [backend/app/modules/ticket_flags/help.py](../../../../backend/app/modules/ticket_flags/help.py)
- [backend/app/modules/ticket_flags/routes.py](../../../../backend/app/modules/ticket_flags/routes.py)
- [backend/app/modules/ticket_flags/schemas.py](../../../../backend/app/modules/ticket_flags/schemas.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 7. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: ticket.flag.apply, ticket.flag.manage, ticket.flag.remove, ticket.flag.view
- Browser consumers linked by request template: [frontend/src/components/TicketFlagsPanel.tsx](../../../../frontend/src/components/TicketFlagsPanel.tsx), [frontend/src/pages/CrmCatalogsPage.tsx](../../../../frontend/src/pages/CrmCatalogsPage.tsx), [frontend/src/pages/TicketsPage.tsx](../../../../frontend/src/pages/TicketsPage.tsx)
- Selected workflow traces: WF-SLA-PAUSE
- Test filename matches for review: [frontend/src/test/TicketFlagsPanel.test.tsx](../../../../frontend/src/test/TicketFlagsPanel.test.tsx)
