# Local Ai

**MOD-local_ai** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- POST /api/v1/tickets/ai/intake · **assist_intake** · API-319c135ec1bd · [backend/app/modules/local_ai/routes.py:117](../../../../backend/app/modules/local_ai/routes.py#L117)
- POST /api/v1/tickets/ai/{ticket_id}/resolution · **assist_resolution** · API-02aa5b5fce42 · [backend/app/modules/local_ai/routes.py:186](../../../../backend/app/modules/local_ai/routes.py#L186)

## Data ownership and dependencies

- Tables: No mapped table identified.
- Imports from: MOD-clients, MOD-configuration, MOD-iam, MOD-tickets
- Imported by: MOD-platform

## Source index

- [backend/app/modules/local_ai/__init__.py](../../../../backend/app/modules/local_ai/__init__.py)
- [backend/app/modules/local_ai/retrieval.py](../../../../backend/app/modules/local_ai/retrieval.py)
- [backend/app/modules/local_ai/routes.py](../../../../backend/app/modules/local_ai/routes.py)
- [backend/app/modules/local_ai/schemas.py](../../../../backend/app/modules/local_ai/schemas.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 2. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: ticket.create
- Browser consumers linked by request template: [frontend/src/pages/CreateTicketPage.tsx](../../../../frontend/src/pages/CreateTicketPage.tsx), [frontend/src/pages/TicketDetailPage.tsx](../../../../frontend/src/pages/TicketDetailPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_local_ai.py](../../../../backend/app/tests/test_local_ai.py), [backend/app/tests/test_local_ai_provider_configuration.py](../../../../backend/app/tests/test_local_ai_provider_configuration.py)
