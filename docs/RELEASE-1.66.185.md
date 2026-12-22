# MIHUB 1.66.185

Deployed to production IIS on December 20, 2026.

**Tickets → Edit ticket → Client** uses the existing `ticket.change.client` permission. Migration `0325_call_center_ticket_client` grants it to the Call Center system profile within its existing ticket edit scope. A client change clears the old branch and requester, disables existing live tracking links, and rechecks contract and SLA. Existing customer submissions, feedback, and conflicting linked escalations block reassignment.

TypeScript, Ruff, focused ticket and SLA tests, migration regressions, the Vite build, and packaged startup passed. The Call Center grant was verified in production SQL Server. Both frontend entry points and the live ticket editor bundle were verified. One post-release health probe timed out, the following two passed, and backend logs showed no new database connection-pool timeouts.

Verified database backup `MillensysSupportHub-20261220-151046.bak`. The previous backend configuration is `E:/MiHUB/backend/web.rollback-MIHUB-1.66.185.config` and the previous frontend entries are saved in `E:/MiHUB/Release/MIHUB-1.66.185-frontend-rollback`. Backend rollback also requires returning the database to `0324_shift_type_icons` and restoring the previous Call Center grant state.

A frontend update prefills the editable **Change reason** when a different client is selected. It uses the assigned engineer's name when available. Both live entry points and the updated editor bundle were verified. The rollback files are in `E:/MiHUB/Release/MIHUB-1.66.185-client-reason-frontend-rollback`.
