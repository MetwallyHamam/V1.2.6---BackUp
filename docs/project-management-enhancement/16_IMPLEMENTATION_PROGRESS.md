# Implementation progress

## Phase 1 — Internal project API

The direct project API accepts `kind: INTERNAL` with department and manager ownership, creates an internal scope atomically, and rejects customer references. Migration 0299 enforces the project kind and customer-column rules. The portfolio and project workspace can display internal records. Customer Support readiness and handover initialization exclude internal projects.

Thirty-nine focused backend tests and TypeScript passed. SQLite and disposable SQL Server upgrade, downgrade, and re-upgrade passed. A rollback-only rehearsal on the populated workspace database preserved the customer project, inserted a test internal project and scope, verified the downgrade guard, and confirmed rollback to 0298.

The creation wizard now supports Internal mode. It saves the selected mode in the checkpoint, clears customer selections when switching mode, and skips customer coverage for internal projects. The wizard API saves the internal project and its scope together.

Revision 0299 and the matching frontend and backend were deployed to local IIS after a verified database backup at `D:/SupportHub/DB/MillensysSupportHub_pre_0299_20261127-180851.bak`. The first attempt hit a locked runtime file and downgraded to 0298. The retry used atomic directory renames and passed IIS health, schema compatibility at 0299, and authenticated customer-project and delivery-scope checks. The nearby pre-swap runtime copy lacks the Python DLL after the first attempt. Use the complete workspace `dist-iis-delivery-scopes-0298` backend build if rolling back. Signed-in wizard creation remains pending.

See the [development stop point](STOP_POINT.md) for the current handoff and resume order.

## Phase 1 — Delivery scope storage

Added the delivery-scope model and additive Alembic revision `0298_project_delivery_scopes`. The migration starts with an empty table and guards downgrade when scope rows exist.

`GET /api/v1/projects/{project_id}/delivery-scopes` lists stored scopes for employees with project access. Customer rows require `client.view` and respect configured client and branch scopes before pagination. Pass the last visible row ID as `after_id` to fetch the next page.

`POST` on the same route creates a customer scope for an authorized project manager. It validates reference ownership and installation consistency, rejects duplicate scopes with a conflict, and records an audit event in the same transaction. Internal project creation, historical reconciliation and SQL Server rehearsal are pending.

Project Workspace Overview displays authorized delivery scopes with loading, empty, and retry states. The paginated read API returns customer, branch, product, module, environment and installation labels alongside stable IDs. The panel uses IDs when labels are unavailable.

Authorized project managers can add customer scopes from the Overview. The dialog uses permission-filtered customer, branch, and installation options. Selecting an installation fills its linked branch, product, module, and environment. The API validates those relationships when saving.

The creation wizard saves additional customers from eligible accounts in the draft checkpoint. When additional customers are selected, project creation persists one customer-level scope for each distinct selected customer and the primary customer in the same transaction. Configure branch and installation scopes from Project Workspace after creation.

The existing company reconciliation command now inventories historical delivery scope inputs. The JSON report lists existing canonical scope IDs and separate legacy branch, product and module IDs. The Markdown report summarizes review categories. Review output on a production-like copy before approving any historical backfill.

Migration rehearsal passed on a disposable SQLite database. The full chain reached revision 0297, upgraded to 0298, downgraded the empty delivery-scope table, and reapplied 0298. Offline SQL Server DDL generation passed for the 0297–0298 upgrade, including identity, foreign keys, the scope-kind check, the project/scope uniqueness constraint, and the client/branch index. Execution and reconciliation against a production-like SQL Server copy remain pending.

The targeted 0297–0298 rehearsal passed on local SQL Server with a disposable dependency schema. Upgrade, empty downgrade, and re-upgrade succeeded. With a scope row present, downgrade was rejected and the row was preserved. This targeted check used synthetic reference rows.

On the local `MillensysSupportHub` database at revision 0297, revision 0298 DDL and the reconciliation report ran inside one rolled-back transaction. The report classified one project as `REVIEW_LEGACY_SELECTIONS`. A fresh connection verified revision 0297 and absence of the new table after rollback. A separate SQL Server 2019 clean-install attempt failed in the earlier revision 0246 contract portfolio report migration.

The designated local workspace database `MillensysSupportHub` was then backed up with a verified copy-only backup and upgraded to revision 0298. The IIS frontend on port 80 and the backend service health endpoint returned HTTP 200. The deployed backend identified itself as `1.66.167-local` and its database health endpoint returned HTTP 503 with `MIGRATION_REQUIRED` while reporting revision 0298 as reachable. Deploy an IIS build from the current workspace before testing the new delivery-scope routes through IIS. The secondary port 81 site also returned HTTP 503.

The current frontend and packaged backend were subsequently deployed to the port 80 SupportHub IIS application. The frontend, project routes and backend health endpoints passed smoke checks. Database health reported compatible at revision 0298. The new delivery-scope endpoint returned the expected HTTP 401 without credentials. Signed-in browser testing remains pending. The clean-install failure at 0246 was traced to an NVARCHAR separator passed to STRING_AGG for VARCHAR data.

Revision 0246 now explicitly converts aggregated names to NVARCHAR before applying the Unicode separator. A fresh disposable SQL Server 2019 database ran the full migration chain through revision 0298 successfully. The wizard checkpoint test and all 12 migration revision tests also passed.

Authenticated IIS API smoke testing passed using a temporary Project Manager identity. Login, project detail, and delivery-scope list returned HTTP 200. The local project had zero stored scopes. An initial request returned HTTP 403 with a newly effective profile assignment. The retry used an assignment effective the prior day and verified its grant before login. The account and its profile assignment were disabled after testing. Browser-level create and wizard checks remain pending.

The immediate-grant HTTP 403 was reproduced and traced to SQL Server comparing profile timestamps across different driver offset representations. Permission evaluation now compares server-local wall time consistently for profile grants and overrides. A rollback-only test using the IIS ODBC driver verified active, future, and expired profile windows with both stored offset representations. All 26 focused IAM and project tests passed after updating a stale system-profile test expectation. The fix was deployed to local IIS and a freshly effective grant returned HTTP 200 on the delivery-scope endpoint. The temporary test account and grant were disabled after verification.

Two automated frontend tests verified installation selection through the workspace form, submission of the linked IDs, refresh of the delivery scope list, and retention of an additional customer in a resumed wizard draft. These tests use mocked API responses. Signed-in browser testing against IIS remains pending.

The read-only reconciliation report ran against local `MillensysSupportHub` at revision 0298. It found no hierarchy exceptions and classified project 3 for legacy review. The project has four legacy product selections and 18 module selections, with no primary branch, branch selections, or existing delivery scopes. Confirm the intended site or installation mapping before creating historical scopes.

## Phase 0 — Repository assessment and gap analysis

Status: **Complete; awaiting approval**  
Date: 2026-11-27

- Completed requirements: repository/discovery inspection, current-state assessment, gap analysis, business/functional requirements, target architecture, database/workflow/API/UI/RBAC proposals, backlog, roadmap, test and migration strategies.
- Reused functionality identified: customer hierarchy, project/wizard/templates/WBS/schedule, intake/execution/collaboration, UAT/deployment, notifications/audit/RBAC, formal handover, analytics.
- Enhanced/new functionality proposed: documented in GAP-001–030 and E-01–E-19.
- Modified files: documentation files 00–18 in this directory only.
- Database entities/migrations/API/frontend/permissions: none changed in Phase 0.
- Tests executed: static source and documentation inspection only; no application tests, because runtime code was not modified.
- Known limitations: no signed-in runtime, production data, effective grant, SQL Server plan or migration-duration verification.
- Outstanding decisions: D-001–D-012.
- Risks: ambiguous historical scope links, handover overlap, permission assumptions, misleading nominal capacity and release-gate policy.
- Rollback: remove only this new documentation directory; no runtime/data rollback applies.
- Recommended next phase: approve Phase 0, assign decision owners, then run Phase 1 verification and delivery-scope design before schema implementation.

## Requirement status convention

`Existing`, `Planned`, `In Progress`, `Implemented`, `Verified`, `Deferred`, `Blocked`. Nothing in this pack changes a capability to Implemented or Verified.
