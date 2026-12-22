# MIHUB 1.66.184

Deployed to production IIS on December 20, 2026.

The Tickets right-click menu always shows **Add child ticket** and explains when the action is unavailable. Call Center users and employees with `ticket.escalate` can create a child ticket on an open parent ticket in their visibility scope, including parents assigned to another engineer. The engineer picker includes eligible employees in Support or the ticket's handling department. Internal children follow the parent's closure when an authorized user closes it.

Six escalation and closure tests, TypeScript, the production build, and the packaged startup check passed. Production API and database health, both frontend entry points, and the live ticket bundle were verified. The database remains on revision `0324_shift_type_icons`.

The backend rollback configuration is `E:/MiHUB/backend/web.rollback-MIHUB-1.66.184.config`. The frontend rollback files are in `E:/MiHUB/Release/MIHUB-1.66.184-frontend-rollback`.

A frontend update prefills the editable escalation reason with the parent ticket number and the parent's assigned engineer when available. Both live entry points and the ticket bundle were verified. The rollback files for this update are in `E:/MiHUB/Release/MIHUB-1.66.184-child-reason-frontend-rollback`.

A later frontend update adds **Workflow** to the Tickets right-click menu. It lists the ticket's allowed status transitions and uses the board's status handler and dialogs. TypeScript, 11 board workflow tests, and the production build passed. Both live entry points and the updated ticket bundle were verified. The rollback files for this update are in `E:/MiHUB/Release/MIHUB-1.66.184-workflow-menu-frontend-rollback`.

The Workflow frontend update was rolled back on December 20 after users reported an outage. Production served the prior frontend bundle after rollback. Database-backed requests timed out intermittently and backend logs showed connection-pool timeouts. Recycling the backend IIS pool restored repeated database health checks. The underlying cause of the pool exhaustion was not established during recovery.

The Workflow menu was redeployed after tests verified it makes a request only when opened, reuses a recent response for the same ticket version, and does not automatically retry failures. TypeScript, 13 focused tests, the production build, both live entry points, the ticket bundle, and eight post-deployment database probes passed. IIS logs showed notification WebSocket 502 responses before the first Workflow deployment. The Workflow transitions endpoint had no 5xx responses in the incident window. A causal link between the notification failures and pool exhaustion was not established. The redeployment rollback files are in `E:/MiHUB/Release/MIHUB-1.66.184-workflow-retry-frontend-rollback`.
