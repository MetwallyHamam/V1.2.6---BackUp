# MIHUB 1.66.180

Deployed to IIS on 2026-12-20. The ticket list now uses stored branch names and contract names and numbers. Client Profile includes a date-filtered ticket activity report for a client, its subsidiaries, and their branches. The report counts tickets opened, resolved, or closed in the period, includes a paginated ticket register, and exports to Excel, PDF, and Word. The report respects the viewer's ticket and client scope.

Sign-in uses the configured landing page. Old protected routes in browser history are no longer carried through sign-in. Dedicated app landing pages and password-change requirements still apply.

The new report and all three formats passed integration tests, including a long resolution and scoped visibility. Twenty-four sign-in and route tests passed. Live SQL Server returned nonempty report results for an authorized profile using a read-only check. The existing Client Profile Word export test still fails its Meetings working-hours assertion. The new Word ticket activity export passed separately.

The staged runtime, live health, frontend entry points, and the served report, tickets, and login bundles were verified. Anonymous report requests returned HTTP 401. SQL Server remains at `0323_contact_whatsapp_username`. The backend rollback configuration is `E:/MiHUB/backend/web.rollback-MIHUB-1.66.180.config` and the frontend rollback is in `E:/MiHUB/Release/MIHUB-1.66.180-frontend-rollback`.
