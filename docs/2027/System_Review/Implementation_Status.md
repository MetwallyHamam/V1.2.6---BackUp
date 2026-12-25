# Findings implementation status

MIHUB **1.66.195** was deployed to production IIS on **2026-12-23**. Historical production data reconciliation and signed-in production checks remain open.

| Finding | Status | Change and evidence |
| --- | --- | --- |
| SR-01 Pre-ticket conversion | In progress | Both conversion routes now commit the ticket, pre-ticket state, audit and queued side effects together. SQL Server conversions serialize per pre-ticket. ORM version checks protect against stale lifecycle writes. An injected audit failure rolls back ticket creation in the SQLite API test, and the next attempt succeeds. A two-session SQL Server concurrency rehearsal and any historical reconciliation remain pending. |
| SR-02 Attachment recovery | Verified | Route and modal tests create one ticket, retain the failed file, and retry it on that ticket with the same operation key. Recovery identifies the ticket number and offers Open ticket when the user can view it. |
| SR-03 Client Workspace totals | Verified | The API returns uncapped scoped totals and pages the internal record picker. The UI keeps selections when moving between pages and distinguishes the legacy snapshot sample from a full total. The selected open metric is explicitly current open records created by period end. A 205-record test verifies totals and non-overlapping pages. |
| SR-04 Conflicting preferences | Verified | The Assistant sends the revision and editing snapshot. The API merges independent top-level changes and separate workspace fields, and returns a conflict for competing edits to the same field. A dialog can reload after a conflict. The legacy PUT format remains accepted for compatibility. |
| SR-05 Preference recovery | Verified | Read, write, and audit use the same recovery rules. The regression test corrupts the workspace JSON and verifies that the default tab, pinned tickets and custom tabs survive repair. |
| SR-06 Override policy | In progress | The switch now applies to compact mode, width, density and layout, which the API enforces. Pinning, saved tabs and browser-specific Call Center options remain personal preferences. This is the adopted policy scope. Production profile verification remains pending. |
| SR-07 Appearance settings | Verified | The Assistant updates theme mode and photo URL through a dedicated endpoint. The API regression verifies that appearance can be saved after the default view is archived. The browser smoke checks the appearance request. The main profile editor retains its complete preference workflow. |
| SR-08 Offline shell | Verified | The navigation cache accepts successful HTML responses only. A service worker regression test verifies that a 503 response preserves the previously usable offline shell. Physical installed-device validation remains pending. |
| SR-09 Count refresh | In progress | Badge refresh preserves successful results when one count fails and skips polling when there are no countable modules. The existing request fan-out still needs staging measurements before consolidation. |
| SR-10 Browser and release coverage | In progress | CI now runs frontend lint and a hosted browser smoke on the built frontend using synthetic account responses. SQL Server concurrency, real IIS rollback rehearsal and signed-in production verification remain separate acceptance checks. |
| SR-11 Language and labels | In progress | Quick Actions, ticket attachment recovery, and the main Client Workspace reporting controls have English and Arabic strings. Fixed missing ticket intake and preview keys. The wider Client Workspace form localization and manual Arabic accessibility pass remain pending. |
| SR-12 Feature boundaries | In progress | Attachment recovery and preference parsing/merging now live in focused components. Split additional responsibilities only as their workflows receive coverage. |

## Verification

- 58 focused frontend tests and 16 backend API tests passed. TypeScript, the production frontend build and scoped backend Ruff checks passed. Frontend ESLint passed with five existing hook warnings.
- The hosted browser smoke passed for Call Center, Support Engineer and restricted accounts with local API fixtures. The smoke checks sign-in, ticket dialog Back, default-tab restoration, theme, English/Arabic switching, sign-out and the restricted route. The fixture disables service workers so API interception is deterministic. The service worker has a separate offline-cache test.
- Backend MyPy still reports typing debt in the reviewed modules. This remains a release-check gap.
- CI runs the built frontend in place for the browser check. The optional artifact upload was excluded after automatic approval review flagged publishing the application build to an external artifact destination.

## Production deployment

- The backend was published first. Public health reported version `1.66.195`, a compatible database at `0331_client_workspace`, and an authentication requirement on the new appearance endpoint. No schema migration ran.
- The public MIHUB and Support Assistant entry points, the create-ticket route, the service worker, and the main, Assistant, ticket creation, and Client Workspace bundles matched the staged files.
- Backend rollback configuration is at `E:/MiHUB/backend/web.rollback-MIHUB-1.66.195-20261223-043202816.config`. Frontend rollback files are at `E:/MiHUB/Release/MIHUB-1.66.195-review-rollback-20261223-043202816`.
- The exact production frontend build passed the isolated three-role browser smoke. No signed-in production session or installed-device check was exercised during rollout.

## Compatibility and rollout

- Deploy the backend appearance and preference endpoints before activating the updated frontend. The changes use the existing schema. No database migration is included.
- Keep both previously served frontend entry files for IIS rollback and retain existing hashed assets during the rollback window.
- Check the public routes and bundles after publishing. Then run the [role-based acceptance checks](UX_and_Validation.md) on an authorized test instance, including SQL Server contention and real installed-app behavior.
