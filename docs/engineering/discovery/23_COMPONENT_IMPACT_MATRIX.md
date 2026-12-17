# Component impact matrix

| Component | Affected behavior | Evidence |
| --- | --- | --- |
| IAM access | Staff and portal access, navigation, organization and client scope | [backend/app/modules/iam/service.py:43](../../../backend/app/modules/iam/service.py#L43) [backend/app/api/dependencies.py:47](../../../backend/app/api/dependencies.py#L47) [frontend/src/layouts/AppLayout.tsx:1](../../../frontend/src/layouts/AppLayout.tsx#L1) |
| ORM and compatibility | Persistence and request admission while release/schema versions diverge | [backend/app/db/session.py:146](../../../backend/app/db/session.py#L146) [backend/app/db/compatibility.py:8](../../../backend/app/db/compatibility.py#L8) |
| SLA and tickets | Lifecycle, SLA reporting and escalation | [backend/app/modules/tickets/service.py:2436](../../../backend/app/modules/tickets/service.py#L2436) [backend/app/modules/sla/service.py:199](../../../backend/app/modules/sla/service.py#L199) [backend/app/modules/escalations/scheduler.py:335](../../../backend/app/modules/escalations/scheduler.py#L335) |
| Effort aggregation | Staff and portal client reporting | [backend/app/modules/clients/working_hours.py:53](../../../backend/app/modules/clients/working_hours.py#L53) [backend/app/modules/client_portal/routes.py:179](../../../backend/app/modules/client_portal/routes.py#L179) |
| Attachment path | Existing lookups and future document writes | [backend/app/modules/configuration/service.py:49](../../../backend/app/modules/configuration/service.py#L49) [backend/app/modules/tickets/attachments.py:167](../../../backend/app/modules/tickets/attachments.py#L167) |
| Error and query handling | Request retries, feedback and cache updates | [frontend/src/api/client.ts:38](../../../frontend/src/api/client.ts#L38) [frontend/src/main.tsx:1](../../../frontend/src/main.tsx#L1) |
| IIS runtime | Worker counts, recycling and job startup | [backend/web.config:27](../../../backend/web.config#L27) [backend/app/main.py:126](../../../backend/app/main.py#L126) |
