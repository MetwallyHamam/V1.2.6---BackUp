# MIHUB 1.66.181

Deployed to production IIS on December 20, 2026.

Internal Operations now has a central Setup tab for scheduling configuration. Shift types have distinct default icons and support custom icon selection. Removed Workload, Schedule Recipes, Coverage and Activity, and Operational Reports from the workspace.

The 37 targeted tests, TypeScript check, Vite production build, and packaged backend startup check passed. Production API and database health passed on revision `0324_shift_type_icons`. Both frontend entry points were verified, and the live Operations Workspace asset matched the staged build.

SQL Server backup `MillensysSupportHub-20261220-004815.bak` was verified before the migration. Frontend rollback files are in `E:\MiHUB\Release\MIHUB-1.66.181-frontend-rollback`. The previous backend IIS configuration is in `E:\MiHUB\backend\web.rollback-MIHUB-1.66.181.config`. Reverting to the previous runtime requires coordinating the database revision.
