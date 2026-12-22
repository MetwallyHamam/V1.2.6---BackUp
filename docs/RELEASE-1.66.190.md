# MIHUB 1.66.190

Deployed to production IIS on 2026-12-21.

Maintenance has a Configuration tab for the shared backup directory, retention, and application ZIP sources. The folder browser can open approved backend, frontend, and storage directories. Existing schedules and backup destinations stay in effect until an administrator saves new settings. The Drive copy task supports completed application ZIPs and verified database backups in the same staging folder.

The frontend and packaged Windows backend builds passed. IIS served the verified entry points and Maintenance bundle. The maintenance settings and folder endpoints required authentication. Database revision `0326_call_center_branch_create` reported compatible. No database migration was required.

Rollback files are at `E:/MiHUB/backend/web.rollback-MIHUB-1.66.190.config`, `E:/MiHUB/Release/MIHUB-1.66.190-maintenance-rollback`, and `E:/MiHUB/Scripts/Sync-MIHUBMaintenanceArchives.rollback-1.66.190.ps1`.
