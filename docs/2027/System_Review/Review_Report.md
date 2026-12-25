# System review report

**Review opened** 2026-12-23 · **Status** First source pass complete, runtime validation open  
**Baseline** Local working tree based on `6caae45`, including staged or unstaged development present during inspection. This report describes the inspected code.  
**Scope and history** [Future review scope](Future_Review_Scope.md) · [Original findings](Findings.md) · [Implementation status](Implementation_Status.md) · [Review template](Review_Template.md)

## Priority queue

| Order | Priority | ID | Issue | Evidence | Suggested owner |
| --- | --- | --- | --- | --- | --- |
| 1 | P1 | SR2-01 | Portal ticket creation can leave attachments missing without a visible warning | Code-confirmed | Portal and Ticket Intake |
| 2 | P2 | SR2-02 | Tickets Excel export can include rows excluded from the grid | Code-confirmed | Tickets and Reporting |
| 3 | P2 | SR2-03 | Support Now checklist totals open a monitor with different records | Code-confirmed | Support Now and Service Checklists |
| 4 | P2 | SR2-04 | Open change requests can link to a generic ticket queue while the type is unavailable | Code-confirmed link construction, browser check pending | Support Now |
| 5 | P2 | SR2-R1 | Simultaneous renewal notifications may fail at the unique constraint | Risk, contention test pending | Contracts |

P1 covers a normal workflow that can silently produce an incomplete record. P2 covers significant reporting or workflow inconsistencies. Confirm runtime behavior in an isolated environment before marking findings verified. Priorities and owners are proposed. Fix, PR, deployment, and verification links are pending for every item.

## Code-confirmed findings

### SR2-01 · Portal ticket creation can lose attachment feedback · P1

**Affected** Portal users creating a ticket with supporting files. Support agents may receive a ticket without the evidence the customer intended to attach.

**Evidence** The form creates a ticket through `POST /portal/tickets`, uploads each file separately, and captures failures in a boolean before navigating to the portal list. The list ignores the navigation state. The detail page can read an attachment warning when it receives state, but the list links do not forward it. The portal upload also omits the stable per-file operation key accepted by the attachment endpoint. This is the portal counterpart to [SR-02](Findings.md#sr-02--ticket-intake-can-silently-lose-failed-attachments). [Portal submit](../../../frontend/src/pages/PortalCreateTicketPage.tsx#L457), [list and detail links](../../../frontend/src/pages/PortalTicketsPage.tsx#L30), [detail warning](../../../frontend/src/pages/PortalTicketDetailPage.tsx#L113), [attachment API](../../../backend/app/modules/tickets/routes.py#L4001).

**Fix and acceptance** Reuse the internal attachment upload and recovery flow with portal navigation and localized feedback. Submit through the portal with two files and inject a failure for one upload. Show the created ticket number and the failed file. Retry that file using the same ticket ID and operation key. Confirm that a retry after a lost response produces one ticket and one attachment per file. Exercise ordinary and approval-requested creation. [Existing recovery component](../../../frontend/src/components/TicketAttachmentRecovery.tsx#L14)

### SR2-02 · Tickets Excel export uses different filters from the grid · P2

**Affected** Staff with report export permission. The workbook can contain scoped records outside the user’s visible filter, which changes counts and can skew downstream review.

**Evidence** The Tickets list always sends `ticketListParams`, including the default change-request exclusion and browser timezone offset. The Excel export forwards those parameters only from Escalations. The report endpoint supports both parameters and defaults to a +180-minute offset. [Grid request](../../../frontend/src/pages/TicketsPage.tsx#L1467), [export request](../../../frontend/src/pages/TicketsPage.tsx#L2615), [report endpoint](../../../backend/app/modules/reports/routes.py#L287)

**Fix and acceptance** Share the effective filter parameters between list and export while preserving each endpoint’s paging and output options. Compare ticket IDs across every grid page and the workbook with a regular ticket and a change request. Repeat with change requests included, an explicit ticket type, Escalations, and a browser outside UTC+03:00 using tickets on both sides of local midnight.

### SR2-03 · Checklist totals and drill-downs count different records · P2

**Affected** Support Now users opening Completed checklists or Checklists needing attention. A supervisor can see a total they cannot reconcile from the destination.

**Evidence** The snapshot counts checklist occurrences. Completed uses a server-calendar window covering today and the six preceding dates. Attention uses current occurrence status, due time, and item state. The cards open a schedule monitor that filters schedule summaries. Its Completed filter uses a rolling browser-time window and excludes schedules due in the next seven days. Its Attention filter uses latest schedule state, evidence gaps, and pause state. [Snapshot formulas](../../../backend/app/modules/home/routes.py#L661), [card destinations](../../../frontend/src/pages/HomePage.tsx#L482), [schedule predicates](../../../frontend/src/pages/SimpleChecklistWorkspace.tsx#L140), [monitor filters](../../../frontend/src/pages/SimpleChecklistWorkspace.tsx#L567)

**Fix and acceptance** Agree on the record type and time window. Use one scoped occurrence query for the dashboard total and drill-down, or label the schedule monitor clearly and supply a separate matching occurrence view. Test multiple completed occurrences under one schedule, a completed occurrence with another due this week, an overdue occurrence, paused schedules, and a server/browser day boundary. Verify counts and record IDs for an assigned engineer and a manager.

### SR2-04 · Open change requests can open a generic ticket queue · P2

**Affected** Support Now users during ticket-type loading or failure and environments where the change-request type is unavailable.

**Evidence** The card renders a link that interpolates the optional change-request type ID. With no type loaded, it emits `ticket_type_id=undefined`. The count waits for the ticket-type query or resolves to zero when no matching type exists. The list conversion of that URL and its visible result still need browser verification. [Type and count loading](../../../frontend/src/pages/HomePage.tsx#L317), [card link](../../../frontend/src/pages/HomePage.tsx#L418)

**Fix and acceptance** Make the destination available once a valid type is known, with distinct loading, unavailable, and error feedback. Delay and fail the type request, and return a successful catalog without that type. Verify the card never opens a generic queue. With a valid type, the drill-down total and ticket IDs agree with the count query.

## Runtime risks and former findings

- **SR2-R1 · Renewal notification contention.** The manual notification endpoint queries by deduplication key before inserting. The notification model enforces uniqueness. Concurrent requests can both pass the read and then contend on the insert. Verify on isolated SQL Server with two sessions calling the manual notification action for the same contract and recipient. Expected outcome is one notification per key, a documented response for both requests, and recoverable transaction state. Review overlap with scheduled expiry processing independently. [Contract action](../../../frontend/src/pages/ContractsPage.tsx#L491), [manual notification API](../../../backend/app/modules/contracts/routes.py#L2236), [unique key](../../../backend/app/modules/notifications/models.py#L37), [scheduled processing](../../../backend/app/modules/contracts/lifecycle.py#L506)
- **SR-01 / SR-03 carried forward.** The previous cycle records SQLite rollback evidence for pre-ticket conversion and a 205-record totals regression for Client Workspace. Keep the SQL Server two-session conversion rehearsal and live versus legacy shared-report checks in the verification queue. [Implementation status](Implementation_Status.md), [original acceptance checks](Findings.md)

## Coverage and next verification

| Scope | Entry points inspected | Next verification |
| --- | --- | --- |
| Contracts Workspace | [Workspace](../../../frontend/src/pages/ContractWorkspacePage.tsx), [coverage validation](../../../backend/app/modules/contracts/routes.py#L1651), [lifecycle transition](../../../backend/app/modules/contracts/routes.py#L4094), [entitlement check](../../../backend/app/modules/contracts/routes.py#L4282), [SLA calculation](../../../backend/app/modules/sla/service.py#L157) | Trace one client and two branches through assignment, coverage amendment, renewal, entitlement preview, ticket creation, and reporting. Check effective date boundaries and prior ticket SLA evidence. |
| Ticket creation | [Internal intake](../../../frontend/src/pages/CreateTicketPage.tsx), [Assistant quick actions](../../../frontend/src/components/QuickActions.tsx), [Call Center](../../../frontend/src/pages/CallCenterAssistant.tsx), [pre-ticket conversion](../../../backend/app/modules/pre_tickets/routes.py), [portal create API](../../../backend/app/modules/client_portal/routes.py#L1285) | Compare required fields, caller/product defaults, drafts, duplicate submissions and Back/Cancel across each entry point. Recheck approval creation and partial attachment failure. |
| Workflow | [Allowed transitions and write endpoint](../../../backend/app/modules/tickets/routes.py#L2952), [workflow rules](../../../backend/app/modules/tickets/workflow.py), [UI action checks](../../../frontend/src/utils/ticketActionAvailability.ts), [detail view](../../../frontend/src/pages/TicketDetailPage.tsx) | Compare detail, board and bulk actions against API decisions for assignee, lead and restricted profiles. Run stale-version, approval, reopen, closure, history and SLA pause/resume cases. |
| System functions | [Configuration](../../../backend/app/modules/configuration/routes.py), [feature policy writes](../../../backend/app/modules/configuration/feature_routes.py), [precedence resolver](../../../backend/app/modules/configuration/policy_service.py#L49), [IAM](../../../backend/app/modules/iam/routes.py) | Check overlapping scopes and effective windows, defaults, audit and reload behavior. Trace changes in master data and role permissions to affected screens. Inventory maintenance jobs and validate retries and audit on staging. |
| Client Workspace | [Overview and controls](../../../frontend/src/pages/ClientWorkspace.tsx), [overview and agenda API](../../../backend/app/modules/clients/workspace.py#L174), [share endpoints](../../../backend/app/modules/clients/workspace.py#L285) | Compare overview, activity/SLA, hours, Work Plan and agenda across two clients and date ranges. Check uncapped totals, paging, linked records, live share, legacy snapshot and revocation behavior. |
| Tickets page | [List request](../../../frontend/src/pages/TicketsPage.tsx#L1490), [export](../../../frontend/src/pages/TicketsPage.tsx#L2615) | Check grid/cards, sorting, grouping, saved views, multi-page selection, bulk actions, export and detail return. Compare row IDs as well as counts across view changes. |
| Support Now | [Widget cards and links](../../../frontend/src/pages/HomePage.tsx#L248), [snapshot API](../../../backend/app/modules/home/routes.py#L531) | Inventory remaining widgets and pair each with its scope, formula, refresh and destination. Compare drill-down IDs for open, pending, approvals, unassigned, attention and created today. Exercise online engineers, top agents, operational summaries and empty/error states. |
| Client Portal | [Dashboard and report](../../../frontend/src/pages/PortalDashboardPage.tsx), [ticket list](../../../frontend/src/pages/PortalTicketsPage.tsx), [portal routes](../../../backend/app/modules/client_portal/routes.py) | Exercise dashboard, tracking, comments, attachments, documentation, change requests, profile, UAT and shared links with scoped portal profiles. Verify public-facing statuses and text, keyboard navigation, touch targets, and Arabic/English on the normal routes. |

## Verification record

- Reviewed route handlers, request parameters, navigation state, UI predicates and the previous cycle’s recorded regression evidence in the local working tree.
- Runtime checks for this pass are open. No automated suite, signed-in browser session, SQL Server contention run, production-data check, or accessibility walkthrough was performed during this review.
- Start implementation with SR2-01. SR2-02 can proceed independently. For SR2-03, settle the displayed unit and date window before changing the widget or monitor.
