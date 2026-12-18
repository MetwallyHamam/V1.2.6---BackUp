# MIHUB 1.66.174

Deployed to live IIS on 2026-12-18. Includes the combined pending frontend and backend changes, Integration Studio, scoped API credentials, client and ticket synchronization, Swagger UI, and My Workspace assigned-ticket cursor pagination. Awaiting closure uses a narrower query ordered by last update.

Database revision `0321_integration_sync` was applied and verified. SQL Server COPY_ONLY backup with CHECKSUM and RESTORE VERIFYONLY passed before migration. Backup: `E:\MiHUB\Storage\backups\MillensysSupportHub-20261218-022217.bak` (489907712 bytes).

Live runtime: `E:\MiHUB\backend\runtime-all-20261218-022040`. Previous runtime remains in its existing directory. Configuration and frontend entrypoint rollback files: `E:\MiHUB\Release\all-integrations-workspace-rollback-20261218-022040`. The old runtime requires the previous exact schema revision; use a coordinated recovery procedure if rollback is necessary.

Verification: production health and database compatibility, dedicated OpenAPI schema, Swagger HTML/CSP and self-hosted JavaScript, unauthorized API rejection, new frontend entrypoint, Integration Studio and Workspace chunk delivery. Read-only production SQL Server smoke test before migration measured approximately 0.195 seconds for the first unresolved page, 0.197 seconds for the next page, and 0.075 seconds for awaiting closure. Measurements describe one representative assignee and are not a load test.

External API targets must be configured separately. Pull synchronization is manual.

Combined backend regression suite completed successfully, covering integration, ticket, entitlement, personal to-do, pre-ticket and realtime notification tests. Frontend production build and TypeScript compilation passed.
