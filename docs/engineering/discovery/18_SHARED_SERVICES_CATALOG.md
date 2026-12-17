# Shared services catalog

| ID | Implementation | Evidence |
| --- | --- | --- |
| SVC-DB | Persistence. SQLAlchemy engine and request-scoped session infrastructure. | [backend/app/db/session.py:146](../../../backend/app/db/session.py#L146) |
| SVC-CLOCK | Server clock. Central timezone and time conversion helpers. | [backend/app/core/clock.py:1](../../../backend/app/core/clock.py#L1) |
| SVC-IAM | Identity and permissions. IAM profile calculation and backend permission dependencies. | [backend/app/modules/iam/service.py:43](../../../backend/app/modules/iam/service.py#L43) [backend/app/api/dependencies.py:47](../../../backend/app/api/dependencies.py#L47) |
| SVC-LOG | Application logging. Logging implementation with Windows process lock handling. | [backend/app/core/logging.py:106](../../../backend/app/core/logging.py#L106) |
| SVC-AUDIT | Audit history. Audit ORM records and an audit API. | [backend/app/modules/iam/models.py:391](../../../backend/app/modules/iam/models.py#L391) [backend/app/modules/audit/routes.py:1](../../../backend/app/modules/audit/routes.py#L1) |
| SVC-FILE | Attachment storage. Configured roots and ticket-relative file lookup. | [backend/app/modules/tickets/attachments.py:167](../../../backend/app/modules/tickets/attachments.py#L167) |
| SVC-ERROR | Error handling. Backend exception and correlation handling and browser response formatting. | [backend/app/main.py:277](../../../backend/app/main.py#L277) [frontend/src/api/client.ts:38](../../../frontend/src/api/client.ts#L38) |
| SVC-HOURS | Working-hours aggregation. Shared reporting service used by staff and client portal. | [backend/app/modules/clients/working_hours.py:53](../../../backend/app/modules/clients/working_hours.py#L53) [backend/app/modules/client_portal/routes.py:179](../../../backend/app/modules/client_portal/routes.py#L179) |
| SVC-SLA | SLA engine. Business calendars, resolution evidence and accountable minutes. | [backend/app/modules/contracts/service.py:739](../../../backend/app/modules/contracts/service.py#L739) [backend/app/modules/sla/service.py:199](../../../backend/app/modules/sla/service.py#L199) |
| SVC-REPORT | Document reports. Organization profile document and spreadsheet generation. | [backend/app/modules/reports/organization_profile.py:1](../../../backend/app/modules/reports/organization_profile.py#L1) |
| SVC-NOTIFY | Notification delivery. Notification APIs and push device registration. | [backend/app/modules/notifications/routes.py:1](../../../backend/app/modules/notifications/routes.py#L1) |
| SVC-MAINT | Maintenance execution. Common runner for manual and scheduled jobs. | [backend/app/modules/maintenance/service.py:113](../../../backend/app/modules/maintenance/service.py#L113) |
