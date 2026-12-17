# Work Assignments

**MOD-work_assignments** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/public/work-assignments/{token} · **public_assignment** · API-4e1b581769d4 · [backend/app/modules/work_assignments/routes.py:430](../../../../backend/app/modules/work_assignments/routes.py#L430)
- GET /api/v1/work-assignments · **list_assignments** · API-c1dd2b5dfe23 · [backend/app/modules/work_assignments/routes.py:135](../../../../backend/app/modules/work_assignments/routes.py#L135)
- POST /api/v1/work-assignments · **create_assignment** · API-d8d2dac75894 · [backend/app/modules/work_assignments/routes.py:201](../../../../backend/app/modules/work_assignments/routes.py#L201)
- GET /api/v1/work-assignments/eligible-assignees · **eligible_assignees** · API-8da511fea684 · [backend/app/modules/work_assignments/routes.py:173](../../../../backend/app/modules/work_assignments/routes.py#L173)
- GET /api/v1/work-assignments/{assignment_id} · **get_assignment** · API-fa7174e37781 · [backend/app/modules/work_assignments/routes.py:196](../../../../backend/app/modules/work_assignments/routes.py#L196)
- PUT /api/v1/work-assignments/{assignment_id} · **update_assignment** · API-c11acdd45fcb · [backend/app/modules/work_assignments/routes.py:236](../../../../backend/app/modules/work_assignments/routes.py#L236)
- POST /api/v1/work-assignments/{assignment_id}/claim · **claim_assignment** · API-7fd6d7e608a5 · [backend/app/modules/work_assignments/routes.py:287](../../../../backend/app/modules/work_assignments/routes.py#L287)
- POST /api/v1/work-assignments/{assignment_id}/conversion · **register_conversion** · API-49b874da30b0 · [backend/app/modules/work_assignments/routes.py:378](../../../../backend/app/modules/work_assignments/routes.py#L378)
- POST /api/v1/work-assignments/{assignment_id}/convert-to-ticket · **convert_assignment_to_ticket** · API-7b27cb2d82ab · [backend/app/modules/work_assignments/routes.py:394](../../../../backend/app/modules/work_assignments/routes.py#L394)
- POST /api/v1/work-assignments/{assignment_id}/shares · **create_share** · API-8fab6beaa9da · [backend/app/modules/work_assignments/routes.py:419](../../../../backend/app/modules/work_assignments/routes.py#L419)
- POST /api/v1/work-assignments/{assignment_id}/transition · **transition_assignment** · API-e0965b31e3c7 · [backend/app/modules/work_assignments/routes.py:303](../../../../backend/app/modules/work_assignments/routes.py#L303)
- POST /api/v1/work-assignments/{assignment_id}/transition-with-evidence · **transition_with_evidence** · API-a91f2b5a3e80 · [backend/app/modules/work_assignments/routes.py:333](../../../../backend/app/modules/work_assignments/routes.py#L333)

## Data ownership and dependencies

- Tables: DB-work_assignments, DB-work_assignment_assignees, DB-work_assignment_clients, DB-work_assignment_links, DB-work_assignment_events, DB-work_assignment_shares, DB-work_assignment_evidence
- Imports from: MOD-clients, MOD-iam, MOD-internal_operations, MOD-notifications, MOD-tickets, MOD-visits
- Imported by: MOD-clients, MOD-kpis, MOD-platform

## Source index

- [backend/app/modules/work_assignments/__init__.py](../../../../backend/app/modules/work_assignments/__init__.py)
- [backend/app/modules/work_assignments/attachments.py](../../../../backend/app/modules/work_assignments/attachments.py)
- [backend/app/modules/work_assignments/models.py](../../../../backend/app/modules/work_assignments/models.py)
- [backend/app/modules/work_assignments/routes.py](../../../../backend/app/modules/work_assignments/routes.py)
- [backend/app/modules/work_assignments/schemas.py](../../../../backend/app/modules/work_assignments/schemas.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 12. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: None extracted. Review router scope and dependency guards.
- Browser consumers linked by request template: [frontend/src/pages/CreateTicketPage.tsx](../../../../frontend/src/pages/CreateTicketPage.tsx), [frontend/src/pages/MyWorkspacePage.tsx](../../../../frontend/src/pages/MyWorkspacePage.tsx), [frontend/src/pages/PublicWorkAssignmentPage.tsx](../../../../frontend/src/pages/PublicWorkAssignmentPage.tsx), [frontend/src/pages/WorkAssignmentsPage.tsx](../../../../frontend/src/pages/WorkAssignmentsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_work_assignments.py](../../../../backend/app/tests/test_work_assignments.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-work_assignment_assignees | 6 | MOD-kpis, MOD-work_assignments | [backend/app/modules/work_assignments/models.py:57](../../../../backend/app/modules/work_assignments/models.py#L57) |
| DB-work_assignment_clients | 5 | MOD-clients, MOD-work_assignments | [backend/app/modules/work_assignments/models.py:68](../../../../backend/app/modules/work_assignments/models.py#L68) |
| DB-work_assignment_events | 8 | MOD-work_assignments | [backend/app/modules/work_assignments/models.py:90](../../../../backend/app/modules/work_assignments/models.py#L90) |
| DB-work_assignment_evidence | 11 | MOD-work_assignments | [backend/app/modules/work_assignments/models.py:114](../../../../backend/app/modules/work_assignments/models.py#L114) |
| DB-work_assignment_links | 7 | MOD-clients, MOD-work_assignments | [backend/app/modules/work_assignments/models.py:78](../../../../backend/app/modules/work_assignments/models.py#L78) |
| DB-work_assignment_shares | 7 | MOD-work_assignments | [backend/app/modules/work_assignments/models.py:102](../../../../backend/app/modules/work_assignments/models.py#L102) |
| DB-work_assignments | 28 | MOD-clients, MOD-kpis, MOD-work_assignments | [backend/app/modules/work_assignments/models.py:21](../../../../backend/app/modules/work_assignments/models.py#L21) |
