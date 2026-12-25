# Findings and priorities

These findings describe the original review baseline. See [implementation status](Implementation_Status.md) for current evidence and remaining work. **Code-confirmed** identifies behavior directly established by the implementation. **Risk** identifies a failure mode that still needs a focused runtime check or measurement. **Gap** identifies a missing capability or verification step.

| Priority | Use |
| --- | --- |
| P1 | Fix first. Normal work can produce incorrect or incomplete records. |
| P2 | Schedule in the next stability cycle. The impact is significant or recurring. |
| P3 | Plan incremental improvement. The primary value is consistency or maintainability. |

## P1

### SR-01 · Pre-ticket conversion can leave an unlinked ticket

**Code-confirmed transaction gap.** Both Call Center conversion and engineer self-confirmation call `create_ticket` with its default commit enabled. The pre-ticket link, conversion status, and conversion audit commit afterward. A failure after the first commit can leave an official ticket while the pre-ticket still appears actionable. The conversion key changes for a new UI attempt, and the expected-version comparison occurs before the write. The pre-ticket mapper does not use its version field for optimistic writes. Concurrent completion is a separate risk to verify on SQL Server. [Conversion routes](../../../backend/app/modules/pre_tickets/routes.py#L366), [ticket service](../../../backend/app/modules/tickets/service.py#L1846), [pre-ticket model](../../../backend/app/modules/pre_tickets/models.py#L62), [intake UI](../../../frontend/src/pages/PreTicketsPage.tsx).

**Fix and acceptance.** Have one transaction owner for ticket creation, pre-ticket state, audit, and queued side effects. Reuse the existing non-committing ticket service path. Serialize conversion at the pre-ticket row or use an atomic conditional update with a database-backed conversion identity. In an isolated test, a failure before the final commit leaves neither a new official ticket nor a converted pre-ticket. Concurrent conversion and retry return one resulting ticket and emit one set of conversion side effects. Use SQL Server to verify concurrency semantics. Before any production repair, measure affected records read-only and establish a reconciliation rule.

### SR-02 · Ticket intake can silently lose failed attachments

**Code-confirmed.** Ticket submission records upload failures after the ticket is created. Create another clears the file list and resets the form. Dialog completion closes or resets through `onCreated` without passing the failures to its parent. The standalone route sets navigation state, and the reviewed destinations do not render that attachment warning. An agent can leave intake believing all supporting files were attached. [Create flow](../../../frontend/src/pages/CreateTicketPage.tsx#L1128), [completion branches](../../../frontend/src/pages/CreateTicketPage.tsx#L1152), [shortcut dialog](../../../frontend/src/components/QuickActions.tsx#L517), [ticket detail upload state](../../../frontend/src/pages/TicketDetailPage.tsx#L484).

**Fix and acceptance.** Report the created ticket number and show per-file outcomes before leaving the form. Provide Open ticket and Retry failed files using the existing ticket ID. Keep one upload operation key per file across retry attempts. Verify both route and modal with one successful upload and one failed upload. Verify that retry attaches the failed file once and creates no second ticket.

## P2

### SR-03 · Client Workspace headline counts reflect only the displayed rows

**Code-confirmed.** The server reads up to 201 rows, returns up to 200, then splits that sample into Open and Finished. The UI shows each array length as a headline count. It also shows a truncation notice, but the cards can still be read as totals. A selected historical period combines currently open records created before period end with records finished during the period. That is a distinct reporting definition from a historical backlog snapshot. The subset cap is a bug for totals. Product must decide how to label or change the date semantics. [Client Workspace query](../../../backend/app/modules/clients/workspace.py#L92), [overview assembly](../../../backend/app/modules/clients/workspace.py#L170), [headline cards](../../../frontend/src/pages/ClientWorkspace.tsx#L126).

**Fix and acceptance.** Return separate scoped aggregates and paged detail. Label the time basis for each KPI. With more than 200 matches, the headline totals agree with an independent scoped query even when each list is paginated. Exercise the internal overview, a live share, and a snapshot. Preserve the existing snapshot contract for previously issued links, including a clear label for any legacy sample counts.

### SR-04 · Assistant preference saves can overwrite independent edits

**Code-confirmed API behavior, concurrency impact inferred.** The UI sends a full preference payload for changes such as selecting a default tab or pinning a ticket. The API replaces every field without an expected revision. Two windows with the same starting state can overwrite each other's independent edits. A settings dialog also captures a local draft that can outlive another save. [Preference payload](../../../frontend/src/pages/SupportWorkspacePage.tsx#L1243), [default tab save](../../../frontend/src/pages/SupportWorkspacePage.tsx#L1397), [API update](../../../backend/app/modules/tickets/routes.py#L257).

**Fix and acceptance.** Use field-scoped updates or version-checked merging. Preserve existing preference data and audit behavior. Two windows changing different fields preserve both edits. Concurrent changes to the same field follow a documented rule and give the losing window a way to recover when needed.

### SR-05 · Assistant preference recovery differs between read and write

**Code-confirmed.** The GET path handles malformed JSON by resetting all decoded groups to defaults in its response. The PUT path separately decodes the stored JSON when producing audit history and does not handle the same malformed value. A damaged record can therefore appear usable and still fail when the user tries to save and repair it. No damaged production rows were checked. [GET decoding](../../../backend/app/modules/tickets/routes.py#L233), [PUT audit snapshot](../../../backend/app/modules/tickets/routes.py#L278).

**Fix and acceptance.** Use one normalization policy for read, write, and audit. Preserve unaffected fields independently and record an observable recovery event. A synthetic malformed stored field can be corrected without resetting valid unrelated settings.

### SR-06 · Assistant override policy has inconsistent coverage

**Code-confirmed inconsistency.** Administration offers an override switch. The workspace checks it for controls such as compact mode and resizing, while the default-tab write path and settings save do not use the same guard. Call Center stores its default separately in browser storage. The preference API does not apply this configuration rule. Product needs to specify which settings are governed before enforcing the policy more broadly. [Admin setting](../../../frontend/src/pages/SupportAssistantSettings.tsx#L162), [workspace settings save](../../../frontend/src/pages/SupportWorkspacePage.tsx#L1264), [width controls](../../../frontend/src/pages/SupportWorkspacePage.tsx#L1590), [Call Center selector](../../../frontend/src/pages/CallCenterAssistant.tsx#L140), [preference API](../../../backend/app/modules/tickets/routes.py#L257).

**Fix and acceptance.** Define precisely whether the policy covers layout, tab preferences, or both. Apply the agreed rule at the relevant write boundary and reflect it in each UI. Exercise both policy states for Call Center and Support Engineer. Keep explicitly browser-specific choices labeled as such.

### SR-07 · Saving Assistant appearance can fail because of unrelated profile state

**Code-confirmed coupling.** The Assistant exposes a photo URL and theme but submits existing landing page and saved-view settings with every save. The backend validates those values and rewrites saved-view defaults. A saved view that became unavailable or an outdated landing setting can block an unrelated appearance update. [Assistant profile controls](../../../frontend/src/components/AssistantAccountControls.tsx#L39), [profile preferences endpoint](../../../backend/app/modules/iam/routes.py#L717).

**Fix and acceptance.** Share profile editing logic across both shells and provide an update limited to the requested fields. Changing appearance leaves dashboard defaults alone and remains available after a saved view is archived. Verify sign-out, language persistence, error feedback, and menu focus in both shells.

### SR-08 · Installed Assistant can cache an error page as its offline shell

**Code-confirmed.** The navigation handler caches the fetched response without checking success. A resolved HTTP maintenance error can replace a previously usable shell. Navigation catches network rejection, while an HTTP error is a resolved response. The metadata and asset handlers already check response status before caching. [Service worker navigation](../../../frontend/public/sw.js#L36), [existing cache tests](../../../frontend/src/test/AppInstallMetadataCache.test.js).

**Fix and acceptance.** Cache only successful Assistant HTML responses and preserve the last usable shell after an HTTP error. Verify successful launch, online maintenance response, and subsequent offline launch. Exercise nested Assistant routes and confirm that retry recovers when the site returns.

### SR-09 · Assistant badge refresh multiplies requests and shares one failure boundary

**Code-confirmed request pattern.** The badge query issues a request per accessible module, with up to two for Mine. The queue watcher and active list can poll independently. The badge query uses `Promise.all`, so a failed count can fail the batch. The default queue and count intervals are 30 seconds. Production impact has not been measured. [Queue watcher](../../../frontend/src/pages/SupportWorkspacePage.tsx#L644), [badge query](../../../frontend/src/pages/SupportWorkspacePage.tsx#L857), [defaults](../../../backend/app/modules/configuration/routes.py#L248).

**Fix and acceptance.** Measure requests and SQL time with representative agent permissions first. Consolidate counts where useful while retaining scope checks, or isolate failures for each badge as an interim step. Compare pre- and post-change request counts and latency. An unavailable count must not hide valid badges or block the active queue.

### SR-10 · CI does not cover the installed and signed-in workflows end to end

**Gap.** The current workflow runs backend tests, database smoke checks, and Vitest/build. The frontend suite mocks the Assistant auth context and uses a memory router for key tests. The reviewed workflow has no browser job for the installed shell or signed-in route transitions and no frontend lint step. The recent production deployment confirmed entry points and bundles. It did not exercise a signed-in Call Center session. [CI workflow](../../../.github/workflows/ci.yml), [Assistant harness](../../../frontend/src/test/SupportWorkspace.test.tsx#L7), [release test matrix](UX_and_Validation.md).

**Fix and acceptance.** Add selected browser scenarios against an isolated test instance using Call Center, Support Engineer and restricted profiles. Verify plus menu, close and return from creation, default-tab restoration, account preferences, sign-out, touch and RTL. Include frontend lint in CI, then add a repeatable artifact-based IIS publish and rollback check.

## P3

### SR-11 · Language and action labels are inconsistent in Arabic

**Code-confirmed.** The new Assistant account controls use translation keys. Common Quick Actions still use inline English names, and Client Workspace has inline English headings, errors, and status labels. Arabic users can switch language and still see mixed-language controls in core tasks. The focused test run also reported missing keys for keyword suggestions, recent comments, and attachments. [Quick Actions labels](../../../frontend/src/components/QuickActions.tsx#L193), [Client Workspace overview](../../../frontend/src/pages/ClientWorkspace.tsx#L80), [Assistant account controls](../../../frontend/src/components/AssistantAccountControls.tsx#L54).

**Fix and acceptance.** Move user-facing strings to both locale catalogs and use the existing localized status helpers where appropriate. Review actual Arabic text and keyboard focus at 360, 480, 768, and 1440 pixels. Keep ticket numbers, product codes, and typed URLs readable in both directions.

### SR-12 · Ticket workflows are concentrated in large route and page modules

**Maintainability gap.** The current files mix transport, business coordination, data loading, and presentation. Ticket API routes have about 5,341 lines. Ticket Detail, Support Workspace and Create Ticket are about 5,968, 4,137 and 2,655 lines respectively. The concentration reduces isolation between behavior changes. The focused test run also flagged a React option renderer that spreads a key into JSX. Check the warning during the next relevant autocomplete change. The modal back-navigation regression is one example of a page template crossing presentation contexts. [Ticket API](../../../backend/app/modules/tickets/routes.py), [Ticket Detail](../../../frontend/src/pages/TicketDetailPage.tsx), [Assistant](../../../frontend/src/pages/SupportWorkspacePage.tsx), [Create Ticket](../../../frontend/src/pages/CreateTicketPage.tsx).

**Fix and acceptance.** Extract by working feature as the higher-priority defects are repaired. Keep route URLs, scope checks, audit behavior, and keyboard paths covered with characterization tests before moving behavior. See the [architecture plan](Architecture_and_Delivery.md).
