# Development stop point

For the latest Project Management frontend redesign handoff, see [UI/UX stop point](UI_UX_STOP_POINT.md). The earlier delivery-scope checkpoint follows.

**27 November 2026 · Phase 1 in progress**

## Where we stopped

Multi-customer delivery scope storage, the read and create APIs, the Project Workspace form, and additional customer selection in the project creation wizard are implemented. The workspace form supports existing installations and fills their linked delivery details. The wizard creates customer-level scopes. Branch and installation scopes can be added in Project Workspace.

The local IIS build at `http://localhost/SupportHub/` is running against `MillensysSupportHub` at Alembic revision `0299_internal_projects`. IIS and database health checks passed. A temporary Project Manager received HTTP 200 from the delivery-scope list and verified that project 3 remained a customer project. The account and grant were disabled after testing.

## Verification completed

- SQL Server 2019 clean install through 0298 and targeted upgrade and rollback rehearsal.
- 26 focused IAM and project tests after the permission-window fix.
- Frontend tests for saving an installation scope and retaining an additional customer in a resumed wizard draft. These use mocked API responses. TypeScript passed.
- On 27 November 2026, the focused project portfolio suite was rerun: 11 backend tests passed. The delivery-scope and creation-wizard frontend suites were also rerun directly through Vitest: 3 tests passed. The ordinary `npm test` wrapper cannot be used from this checkout because Windows `cmd` splits the workspace path at its `&`; invoke `node .\\node_modules\\vitest\\vitest.mjs run ...` from `frontend` instead.

## Live browser verification

The wizard department defaults and department-based user filters are deployed to local IIS. The frontend asset, project routes, backend health, and database compatibility checks passed at revision `0299_internal_projects`. The application deployment required no schema migration. Signed-in verification of the updated dropdowns is still pending.

The Chrome retry reached the signed-in IIS Project Portfolio and opened New Project Setup. Selecting Internal hid customer fields. The wizard required a product selection before advancing to Ownership, which displayed the Project Management department, Project Manager, and requested delivery department fields. No draft or project was saved.

## Resume here

1. Use dedicated test records for the remaining signed-in IIS checks. Add a delivery scope and verify it appears after reloading. Save and resume a wizard draft with an additional customer from another account, then verify both customer scopes on the resulting project. The Publish action routes an intake request to the selected delivery department.
2. Confirm the intended delivery scope for local project 3 before any backfill. The revision 0298 dry run found one primary client, four legacy products, 18 legacy modules, zero branch selections, and zero canonical scopes. No hierarchy exceptions were found. Confirm whether delivery is client-wide or tied to specific branches or installations.
3. Verify internal project creation through the local IIS wizard. Revision 0299 is deployed. Use a dedicated test project because a stored internal project blocks schema downgrade to 0298.

See [implementation progress](16_IMPLEMENTATION_PROGRESS.md) for the detailed record and [delivery scope design](PHASE_1_DELIVERY_SCOPE_DESIGN.md) for compatibility and reconciliation rules.
