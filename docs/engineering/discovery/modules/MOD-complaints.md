# Complaints

**MOD-complaints** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/complaints · **list_complaints** · API-4461aca29bd0 · [backend/app/modules/complaints/routes.py:114](../../../../backend/app/modules/complaints/routes.py#L114)
- POST /api/v1/complaints · **create_complaint** · API-6a546f01cf87 · [backend/app/modules/complaints/routes.py:125](../../../../backend/app/modules/complaints/routes.py#L125)
- GET /api/v1/complaints/reasons · **reasons** · API-76cf7ac3912b · [backend/app/modules/complaints/routes.py:104](../../../../backend/app/modules/complaints/routes.py#L104)
- GET /api/v1/complaints/{complaint_id} · **get_complaint** · API-1eccf0d0ef14 · [backend/app/modules/complaints/routes.py:160](../../../../backend/app/modules/complaints/routes.py#L160)
- POST /api/v1/complaints/{complaint_id}/activities · **add_activity** · API-d9b21f9a5c17 · [backend/app/modules/complaints/routes.py:169](../../../../backend/app/modules/complaints/routes.py#L169)
- POST /api/v1/complaints/{complaint_id}/assignment · **assign** · API-53c75e1f1b85 · [backend/app/modules/complaints/routes.py:188](../../../../backend/app/modules/complaints/routes.py#L188)
- POST /api/v1/complaints/{complaint_id}/reopen-ticket · **reopen_linked_ticket** · API-0901c967a55e · [backend/app/modules/complaints/routes.py:235](../../../../backend/app/modules/complaints/routes.py#L235)
- POST /api/v1/complaints/{complaint_id}/status · **change_status** · API-d797c6bb8d23 · [backend/app/modules/complaints/routes.py:176](../../../../backend/app/modules/complaints/routes.py#L176)
- PUT /api/v1/complaints/{complaint_id}/subject-engineers · **change_subject_engineers** · API-64445ac1f834 · [backend/app/modules/complaints/routes.py:196](../../../../backend/app/modules/complaints/routes.py#L196)
- POST /api/v1/complaints/{complaint_id}/tracking-delivery · **tracking_delivery** · API-99079931bb0d · [backend/app/modules/complaints/routes.py:221](../../../../backend/app/modules/complaints/routes.py#L221)
- GET /api/v1/public/complaints · **public_complaint** · API-48106bce2ad3 · [backend/app/modules/complaints/routes.py:252](../../../../backend/app/modules/complaints/routes.py#L252)
- POST /api/v1/public/complaints/close · **public_close** · API-ded02ba650ff · [backend/app/modules/complaints/routes.py:266](../../../../backend/app/modules/complaints/routes.py#L266)
- POST /api/v1/public/complaints/feedback · **public_feedback** · API-3d3af1df585f · [backend/app/modules/complaints/routes.py:258](../../../../backend/app/modules/complaints/routes.py#L258)

## Data ownership and dependencies

- Tables: DB-complaint_reasons, DB-complaints, DB-complaint_activities, DB-complaint_subject_engineers, DB-complaint_public_tokens
- Imports from: MOD-clients, MOD-configuration, MOD-iam, MOD-notifications, MOD-tickets
- Imported by: MOD-customer_success, MOD-dashboards, MOD-platform, MOD-tickets

## Source index

- [backend/app/modules/complaints/__init__.py](../../../../backend/app/modules/complaints/__init__.py)
- [backend/app/modules/complaints/models.py](../../../../backend/app/modules/complaints/models.py)
- [backend/app/modules/complaints/routes.py](../../../../backend/app/modules/complaints/routes.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 13. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: complaint.assign, complaint.create, complaint.status.change, complaint.ticket.reopen, complaint.tracking.send, complaint.update
- Browser consumers linked by request template: [frontend/src/components/TicketSendActions.tsx](../../../../frontend/src/components/TicketSendActions.tsx), [frontend/src/pages/ComplaintTrackingPage.tsx](../../../../frontend/src/pages/ComplaintTrackingPage.tsx), [frontend/src/pages/ComplaintsPage.tsx](../../../../frontend/src/pages/ComplaintsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_complaints.py](../../../../backend/app/tests/test_complaints.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-complaint_activities | 7 | MOD-complaints, MOD-customer_success | [backend/app/modules/complaints/models.py:41](../../../../backend/app/modules/complaints/models.py#L41) |
| DB-complaint_public_tokens | 8 | MOD-complaints | [backend/app/modules/complaints/models.py:62](../../../../backend/app/modules/complaints/models.py#L62) |
| DB-complaint_reasons | 4 | MOD-complaints, MOD-customer_success | [backend/app/modules/complaints/models.py:11](../../../../backend/app/modules/complaints/models.py#L11) |
| DB-complaint_subject_engineers | 4 | MOD-complaints | [backend/app/modules/complaints/models.py:52](../../../../backend/app/modules/complaints/models.py#L52) |
| DB-complaints | 17 | MOD-complaints, MOD-customer_success, MOD-dashboards, MOD-tickets | [backend/app/modules/complaints/models.py:19](../../../../backend/app/modules/complaints/models.py#L19) |
