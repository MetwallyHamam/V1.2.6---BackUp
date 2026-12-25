# Future system review scope

**Status:** Planned. This is the requested scope for the next review cycle. It extends the first review and rechecks the changed workflows at their normal entry points.

## Review areas

| Order | Area | What to review |
| --- | --- | --- |
| 1 | **Contracts Workspace** | Contract lifecycle, coverage, client and branch assignments, renewals, SLA entitlement decisions, and how contract changes appear in ticket intake and reporting. [Workspace](../../../frontend/src/pages/ContractWorkspacePage.tsx), [contract API](../../../backend/app/modules/contracts/routes.py), [SLA service](../../../backend/app/modules/sla/service.py). |
| 2 | **Ticket creation** | Internal, Assistant, Call Center, pre-ticket, and portal entry points. Compare required fields, defaults, caller and product selection, entitlement, drafts, duplicate prevention, attachments, validation, and return navigation. [Internal intake](../../../frontend/src/pages/CreateTicketPage.tsx), [portal intake](../../../frontend/src/pages/PortalCreateTicketPage.tsx), [ticket service](../../../backend/app/modules/tickets/service.py). |
| 3 | **Workflow** | Transition rules, assignment, approvals, reopen, closure, status history, and SLA timing. Compare the actions shown in the UI with API decisions, and review success, conflict, and retry paths. [Workflow rules](../../../backend/app/modules/tickets/workflow.py), [ticket detail](../../../frontend/src/pages/TicketDetailPage.tsx). |
| 4 | **System functions** | Administration settings, feature policies, master data, role and permission management, and scheduled maintenance. Check defaults, policy precedence, audit history, and what each affected screen does when a setting changes. [Configuration API](../../../backend/app/modules/configuration/routes.py), [policy service](../../../backend/app/modules/configuration/policy_service.py), [IAM API](../../../backend/app/modules/iam/routes.py). |
| 5 | **Client Workspace** | Overview, lifecycle, activity and SLA, hours, Work Plan, meeting agenda, and shared reports. Verify scope, date semantics, totals, paging, legacy snapshots, and ticket links. [Workspace UI](../../../frontend/src/pages/ClientWorkspace.tsx), [workspace API](../../../backend/app/modules/clients/workspace.py). |
| 6 | **Tickets page** | Grid and card views, filtering, grouping, sorting, saved views, paging, bulk actions, and navigation into ticket detail. Check whether counts, selected rows, exported results, and detail return links agree. [Tickets page](../../../frontend/src/pages/TicketsPage.tsx), [ticket API](../../../backend/app/modules/tickets/routes.py). |
| 7 | **Support Now widgets and drill-downs** | Inventory each widget. Trace its data source, permissions, date and status filters, formula, empty/error states, refresh behavior, and destination. Verify that the records opened by a drill-down match the widget total or have a documented reason for the difference. [Support Now UI](../../../frontend/src/pages/HomePage.tsx), [home API](../../../backend/app/modules/home/routes.py). |
| 8 | **Client Portal** | Dashboard, ticket creation and tracking, comments and attachments, documentation, change requests, client profile, and UAT. Review role and client/branch scope, internal versus client-visible status and text, accessibility, retries, and shared links. [Portal dashboard](../../../frontend/src/pages/PortalDashboardPage.tsx), [portal tickets](../../../frontend/src/pages/PortalTicketsPage.tsx), [portal API](../../../backend/app/modules/client_portal/routes.py). |

## Code and API checks across every area

- **Bugs and flawed logic.** Trace normal, empty, error, retry, and concurrent paths. Verify that conditions, status changes, calculations, defaults, and fallbacks match the business rules.
- **Duplicate code.** Compare repeated validation, permissions, filters, queries, calculations, and UI actions. Record where behavior diverges and identify what can safely share an implementation.
- **API code.** Map each screen or action to its endpoint and service. Review request and response contracts, validation, backend authorization, pagination, error handling, transaction ownership, and potentially redundant calls.
- **UI/UX.** Check navigation, role-specific visibility, keyboard and touch use, Arabic and English labels, loading and error feedback, and return paths after completing or cancelling a task.

Capture each verified issue with its source location, affected roles, impact, priority, and acceptance check. Record unverified risks separately and link the evidence back to [Findings and priorities](Findings.md) and the [review template](Review_Template.md).
