# Support Hub 1.66.172 release candidate

Deployment URL: https://millensysonline.com/MILLENSYS/MIHUB/

- Fixes the password-change redirect loop after a reset.
- Keeps Support Assistant ticket navigation and sign-in within the installed app.
- Includes the Client Portal Documentation page, sidebar badge alignment, single Quick Actions control, and optional branch on portal user creation.
- Adds checklist setup, recurring scheduling, and execution wizards, server-side draft and attachment recovery, and follow-up ticket details.
- Requires Alembic revision `0317_checklist_execution_draft`. Stage and test against a restored backup before switching IIS.
- Includes a versioned backend configuration template. Merge destination settings and keep credentials outside the ZIP.

The standard release gate stopped on 41 backend Ruff findings. This candidate was packaged separately for staging validation.
Repository-wide MyPy also reported failures. Targeted release checks and the SQL Server migration script are exercised separately.

Verification: TypeScript, 12 focused frontend tests, checklist draft/evidence/follow-up integration, SQLite migration round-trip, and SQL Server migration SQL generation passed.
