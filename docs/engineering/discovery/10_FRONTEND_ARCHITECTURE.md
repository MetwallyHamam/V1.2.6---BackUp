# Frontend architecture

The React entry mounts routing and query providers. The route tree declares staff and client portal interfaces. The application layout controls navigation visibility, and Axios handles request configuration and transport errors. Vite configures the build-time base. [frontend/src/main.tsx:1](../../../frontend/src/main.tsx#L1) [frontend/src/App.tsx:1](../../../frontend/src/App.tsx#L1) [frontend/src/layouts/AppLayout.tsx:1](../../../frontend/src/layouts/AppLayout.tsx#L1) [frontend/src/api/client.ts:38](../../../frontend/src/api/client.ts#L38) [frontend/vite.config.ts:4](../../../frontend/vite.config.ts#L4)

[Frontend inventory](frontend_inventory.json) indexes **175** page files with relative component imports and **1224** inline API calls. Literal and equivalent parameterized paths link to endpoints. Wrappers and dynamically composed calls require additional review.

| Page or component | API relationship |
| --- | --- |
| MyWorkspacePage | Assigned Internal Operations and status actions |
| ClientWorkingHours | Staff client hours and portal client-profile hours |
| MaintenancePage | Schedule, run history and manual run |
| TicketDetailPage | Ticket lifecycle, attachments and worklogs |

[frontend/src/pages/MyWorkspacePage.tsx:1](../../../frontend/src/pages/MyWorkspacePage.tsx#L1) [frontend/src/components/ClientWorkingHours.tsx:1](../../../frontend/src/components/ClientWorkingHours.tsx#L1) [frontend/src/pages/MaintenancePage.tsx:1](../../../frontend/src/pages/MaintenancePage.tsx#L1) [frontend/src/pages/TicketDetailPage.tsx:1](../../../frontend/src/pages/TicketDetailPage.tsx#L1)
