# Ticket Reports

**MOD-ticket_reports** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/public/ticket-reports/{token} · **public_report** · API-a5e677c5cd36 · [backend/app/modules/ticket_reports/routes.py:1196](../../../../backend/app/modules/ticket_reports/routes.py#L1196)
- GET /api/v1/public/ticket-reports/{token}/download.pdf · **public_pdf** · API-7e0e8944d86e · [backend/app/modules/ticket_reports/routes.py:1222](../../../../backend/app/modules/ticket_reports/routes.py#L1222)
- GET /api/v1/ticket-reports · **list_reports** · API-3b345bed38e3 · [backend/app/modules/ticket_reports/routes.py:356](../../../../backend/app/modules/ticket_reports/routes.py#L356)
- POST /api/v1/ticket-reports/tickets/{ticket_id} · **create_report** · API-8d4f09a20ce9 · [backend/app/modules/ticket_reports/routes.py:388](../../../../backend/app/modules/ticket_reports/routes.py#L388)
- POST /api/v1/ticket-reports/tickets/{ticket_id}/events · **add_ticket_report_event** · API-5af8f66cd016 · [backend/app/modules/ticket_reports/routes.py:431](../../../../backend/app/modules/ticket_reports/routes.py#L431)
- GET /api/v1/ticket-reports/{report_id} · **get_report** · API-e257ecb5cb84 · [backend/app/modules/ticket_reports/routes.py:467](../../../../backend/app/modules/ticket_reports/routes.py#L467)
- PATCH /api/v1/ticket-reports/{report_id} · **update_report** · API-01c801e58709 · [backend/app/modules/ticket_reports/routes.py:476](../../../../backend/app/modules/ticket_reports/routes.py#L476)
- GET /api/v1/ticket-reports/{report_id}/export.{format} · **export_report** · API-1292db5778bd · [backend/app/modules/ticket_reports/routes.py:1045](../../../../backend/app/modules/ticket_reports/routes.py#L1045)
- POST /api/v1/ticket-reports/{report_id}/publish · **publish_report** · API-87b19138dfdf · [backend/app/modules/ticket_reports/routes.py:504](../../../../backend/app/modules/ticket_reports/routes.py#L504)
- GET /api/v1/ticket-reports/{report_id}/share-links · **list_links** · API-43b7c2eaef62 · [backend/app/modules/ticket_reports/routes.py:1073](../../../../backend/app/modules/ticket_reports/routes.py#L1073)
- POST /api/v1/ticket-reports/{report_id}/share-links · **create_link** · API-5b0aac97ec01 · [backend/app/modules/ticket_reports/routes.py:1101](../../../../backend/app/modules/ticket_reports/routes.py#L1101)
- POST /api/v1/ticket-reports/{report_id}/share-links/{link_id}/revoke · **revoke_link** · API-a63ccf3ab560 · [backend/app/modules/ticket_reports/routes.py:1147](../../../../backend/app/modules/ticket_reports/routes.py#L1147)

## Data ownership and dependencies

- Tables: DB-ticket_reports, DB-ticket_report_versions, DB-ticket_report_share_links
- Imports from: MOD-clients, MOD-iam, MOD-tickets
- Imported by: MOD-platform

## Source index

- [backend/app/modules/ticket_reports/__init__.py](../../../../backend/app/modules/ticket_reports/__init__.py)
- [backend/app/modules/ticket_reports/models.py](../../../../backend/app/modules/ticket_reports/models.py)
- [backend/app/modules/ticket_reports/routes.py](../../../../backend/app/modules/ticket_reports/routes.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 12. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: report.export, ticket.comment.public, ticket_report.publish, ticket_report.share.manage
- Browser consumers linked by request template: [frontend/src/pages/PublicTicketReportPage.tsx](../../../../frontend/src/pages/PublicTicketReportPage.tsx), [frontend/src/pages/TicketDetailPage.tsx](../../../../frontend/src/pages/TicketDetailPage.tsx), [frontend/src/pages/TicketReportsTab.tsx](../../../../frontend/src/pages/TicketReportsTab.tsx), [frontend/src/pages/TicketsPage.tsx](../../../../frontend/src/pages/TicketsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_ticket_reports.py](../../../../backend/app/tests/test_ticket_reports.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-ticket_report_share_links | 10 | MOD-ticket_reports | [backend/app/modules/ticket_reports/models.py:49](../../../../backend/app/modules/ticket_reports/models.py#L49) |
| DB-ticket_report_versions | 7 | MOD-ticket_reports | [backend/app/modules/ticket_reports/models.py:34](../../../../backend/app/modules/ticket_reports/models.py#L34) |
| DB-ticket_reports | 12 | MOD-ticket_reports | [backend/app/modules/ticket_reports/models.py:11](../../../../backend/app/modules/ticket_reports/models.py#L11) |
