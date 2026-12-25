# UI/UX validation

Use an isolated instance with synthetic records. Verify the installed Assistant with a browser that supports installation and repeat the key flows in an ordinary browser tab. This is an acceptance plan. The [implementation status](Implementation_Status.md) records which checks have run. Manual touch, screen reader, and production account checks remain pending.

| Workflow | Roles and contexts | Acceptance |
| --- | --- | --- |
| Account controls | Call Center and Support Engineer. Installed and embedded Assistant. | Profile and language controls are discoverable. Menu items have readable labels and keyboard access. Escape closes the menu. Signing out returns to the correct login shell. Language, direction and saved profile values persist across reload. |
| Ticket creation | Call Center. Plus menu and page route. Keyboard, touch and mouse. | Back, Cancel and Close return to the expected tab. Closing a dialog returns focus to the invoker. Confirm the draft retention rule is clear. After a successful save and partial attachment failure, show the ticket number and recovery actions. |
| Default tab | Call Center, Support Engineer and a user with one available tab. | The control explains the preference scope. Reload opens the saved permitted tab. An explicit URL wins. A removed permission selects a valid fallback. Test restricted organization policy once its scope is defined. |
| Pre-ticket conversion | Call Center processor and submitting engineer. Covered and uncovered client scenarios. | The UI distinguishes committed, awaiting approval, conflicting, and retryable states. The agent sees one resulting ticket. The queue updates after success and preserves entered details on a retryable failure. |
| Installed Assistant recovery | Installed Assistant online, after a maintenance response, and offline. | An HTTP error leaves the prior valid shell available for offline launch. Navigating back online recovers the active route and renders the correct account state. Avoid implying offline ticket writes. |
| Client Workspace | Internal user, authorized public overview recipient and portal user where relevant. | With more than 200 matching rows, totals match the scoped dataset and detail pagination is clear. The reporting period is unambiguous. Use focused tests for live shares and snapshots alongside read-only browser checks. |
| Responsive and RTL | Check 360, 480, 768 and 1440 pixels, with English and Arabic. | The shell has no unintended horizontal scroll. Buttons remain reachable, keyboard tab order follows the visual flow, focus is visible, errors are announced, and Arabic wording and the direction of technical values remain readable. |

## Evidence record

- Source inspection covered the files linked from [Findings](Findings.md).
- Earlier deployment evidence confirmed the public MIHUB entry point, Assistant entry point, Create Ticket shell, three feature bundles, and compatible backend database revision. No signed-in production walkthrough was performed.
- Review-run test results are recorded below. Passing existing suites establishes a regression baseline. The acceptance cases linked to each finding still need coverage when fixes are implemented.
- Production timing, production data impact, screen reader behavior and physical-device behavior were not measured during this review.

| Check | Result |
| --- | --- |
| Vitest, Support Workspace, Create Ticket Intake, PWA cache, and Client Workspace | 45 passed across 4 files. The run reported missing translation keys in ticket intake and preview, plus a React warning about spreading an option key into JSX. |
| Pytest, pre-ticket and client workspace suites | 10 passed using isolated SQLite test configuration. The first run selected an in-memory connection URL and failed engine setup because of incompatible pool options. A temporary file-backed test URL resolved startup and the suites passed on retry. |
| SQL Server concurrency, PWA maintenance recovery, partial attachment retry, and full signed-in browser matrix | Pending. The focused suite results above do not establish those outcomes. |
