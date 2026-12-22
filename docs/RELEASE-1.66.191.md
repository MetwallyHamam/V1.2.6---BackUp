# MIHUB 1.66.191

Deployed to production IIS on 2026-12-21.

Manual and scheduled Maintenance backups use a persistent queue. On restart, the worker checks whether the previous attempt published a complete archive before retrying. Maintenance Configuration controls the retry limit, and Run history shows attempts and retry times.

SQL Server verified the copy-only pre-change backup at `E:/MiHUB/Storage/backups/MIHUB-pre-1.66.191-20261221-234738.bak`. The live database was upgraded to `0327_maintenance_backup_retry`. Backend and database health, both IIS entry points, the Maintenance bundle, and authentication on the Maintenance endpoints were checked.

Application rollback files are at `E:/MiHUB/backend/web.rollback-MIHUB-1.66.191.config` and `E:/MiHUB/Release/MIHUB-1.66.191-backup-retry-rollback`. The previous backend requires the previous database revision. Review queued and completed backup attempt data before downgrading the migration.

A frontend update on 2026-12-22 improves Create Ticket branch autofill. MIHUB accepts either a branch after the client pipe separator or an explicit Branch line. A unique partial branch name can fill the field. Twelve intake tests passed, and both live Create Ticket entry points and the feature bundle matched the production build. Rollback entry points are in E:/MiHUB/Release/MIHUB-1.66.191-branch-autofill-rollback.
