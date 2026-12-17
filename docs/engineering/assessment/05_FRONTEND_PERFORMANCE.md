# Frontend performance

Profile Tickets, dashboards and client hours under cold and warm navigation. Inspect request waterfalls, query cache use, React commit durations, table rendering, bundle transfer and WebSocket fallback. Initial candidate routes are risk-based. Usage frequency and bottlenecks are unmeasured. Retain existing lazy routes and pagination.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-05A | PARTIALLY_IMPLEMENTED · React routes already use lazy loading. Ticket lists have server-backed list operations. Measure the Tickets and dashboard routes, request counts and paint/interaction before optimizing. | [frontend/src/App.tsx:31](../../../frontend/src/App.tsx#L31) [backend/app/modules/tickets/routes.py:1434](../../../backend/app/modules/tickets/routes.py#L1434) |
| CTL-05B | NOT_VERIFIED · Notifications use WebSockets with a recovery poll and lifecycle cleanup. Verify upgrade success, reconnection behavior and polling in IIS. Use shared client behavior for measured duplicate requests. | [frontend/src/layouts/AppLayout.tsx:250](../../../frontend/src/layouts/AppLayout.tsx#L250) [frontend/src/layouts/AppLayout.tsx:459](../../../frontend/src/layouts/AppLayout.tsx#L459) |

Backlog: [ENG-01](30_IMPLEMENTATION_BACKLOG.md#eng-01), [ENG-08](30_IMPLEMENTATION_BACKLOG.md#eng-08).
