# MIHUB 1.66.173 release candidate

Public URL: https://millensysonline.com/MILLENSYS/MIHUB/

- My Workspace ticket queues and counts are scoped to the signed-in assignee. Unresolved and awaiting-closure tickets are shown separately.
- The Call Center Create Ticket landing preference works in MIHUB and the installed Support Assistant, including after a required password change.
- Administrators can select Global System or another active product in Ticket Form Settings. The form applies the default when the selected client's contract covers it.
- Includes the password-reset redirect fix, Client Portal documentation, optional branch on portal user creation, and checklist setup, scheduling, execution, draft recovery, and follow-up tracking.
- Expects database revision `0317_checklist_execution_draft`. This release adds no migration after 1.66.172.
- Stage the release and merge existing destination settings into the versioned backend IIS template before cutover.

The standard build stopped at the backend Ruff gate. Found 41 errors. This candidate was packaged separately for staging.

Verification: TypeScript, 18 focused frontend tests, 3 backend integration tests, and SQL Server migration script generation passed. The full release gate did not pass.
