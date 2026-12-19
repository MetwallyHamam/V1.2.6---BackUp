# MIHUB 1.66.177

Deployed the SQL Server ticket-list pagination fix to IIS on 2026-12-19. An explicit result-column alias lets SQLAlchemy retrieve the exact SQL Server timestamp used for pagination. A read-only replay of the affected date-filtered request returned the newly created ticket, and traversing two pages matched offset pagination. Two targeted backend pagination tests and the staged runtime startup check passed.

Live API health, revision `0322_contract_checklist`, and anonymous ticket-list HTTP 401 were verified. The IIS worker took two health-check retries during startup. Production verification did not use the affected user's credentials. The database and frontend were not changed.

The previous runtime is retained. The backend rollback configuration is `E:\MiHUB\backend\web.rollback-MIHUB-1.66.177.config`.
