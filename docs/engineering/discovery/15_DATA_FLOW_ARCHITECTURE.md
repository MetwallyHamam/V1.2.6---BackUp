# Data flow architecture

A user updates a client-linked operation through the browser. The API validates access and lifecycle, writes status and audit data, then returns the operation. The hours API reads the completed operation through the shared period calculator. [frontend/src/pages/MyWorkspacePage.tsx:92](../../../frontend/src/pages/MyWorkspacePage.tsx#L92) [backend/app/modules/internal_operations/routes.py:240](../../../backend/app/modules/internal_operations/routes.py#L240) [backend/app/modules/clients/working_hours.py:53](../../../backend/app/modules/clients/working_hours.py#L53) [backend/app/modules/client_portal/routes.py:179](../../../backend/app/modules/client_portal/routes.py#L179)

~~~mermaid
sequenceDiagram
  participant W as My Workspace
  participant A as Operations API
  participant D as Database
  participant H as Client hours API
  W->>A: Update operation status
  A->>D: Check access and commit status and audit
  A-->>W: Return updated operation
  W->>W: Invalidate operation and working-hour queries
  H->>D: Read completed operations in the reporting period
  D-->>H: Return qualifying activity data
~~~

File uploads and downloads follow configured local storage and database metadata. Maintenance writes verified SQL backups and application archives through separate paths. [backend/app/modules/tickets/attachments.py:167](../../../backend/app/modules/tickets/attachments.py#L167) [backend/app/modules/maintenance/service.py:113](../../../backend/app/modules/maintenance/service.py#L113) [backend/app/modules/configuration/service.py:141](../../../backend/app/modules/configuration/service.py#L141)
