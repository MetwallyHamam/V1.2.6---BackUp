# MIHUB performance review

17 December 2026 · Production database catalog and application source review

**Start with ticket list queries and notification traffic.** Test a narrowly scoped active-ticket index against the actual queue plans, remove avoidable request fan-out, and pilot cursor pagination on one ticket queue. Extend cursor paging to other growing lists as each screen's sorting, filtering, and bulk actions are verified.

The live SQL Server database reported revision `0320_personal_card_style`. The review used read-only catalog and DMV queries, plus source inspection. Query Store is off. Request waterfalls, representative execution plans, API latency percentiles, and a full business-cycle index usage baseline are still needed before approving index DDL. The SQL Server counters used here started on 15 December. No application, schema, or database configuration changes were applied.

## Database indexes

| Workload | Evidence | Decision |
| --- | --- | --- |
| Active tickets | About 24,129 tickets. The top 20 missing-index suggestions all involved `archived_at`, often alongside `status_id` or `ticket_type_id`; one also involved `created_at`. The leading suggestions recorded up to 329 seeks. | Test a narrow active-row index for the main sort and a status-leading variant for queue filters. For created-date lists, evaluate `(created_at, id)` or `(status_id, created_at, id)` with `WHERE archived_at IS NULL` and any required filter-column coverage. Choose from actual plans and logical reads. Evaluate a separate ticket-type index only if its workload independently benefits. |
| Existing ticket indexes | Live has `(status_id, created_at)`, `(status_id, priority, created_at)`, `(client_id, created_at)`, and `(assigned_user_id, status_id)`, among others. The status/date index registered 1,141 reads in the snapshot. | Keep these while comparing overlapping keys, includes, filters, and read/write cost. Capture representative plans for default queues, escalation counts, the archive, and ticket search before consolidating anything. |
| Notifications | About 347 rows. The primary key and recipient/read/date index each reported about 11.7 million cumulative read operations in the short DMV window. The code already indexes recipient, read state, and creation time. | Attribute the activity to actual callers first. The DMV counters measure index operations. Use request and worker telemetry to establish how much comes from WebSocket snapshots, HTTP fallback, or other callers. Recheck the list and unread-count plans after reducing repeated work. |
| SLA and worklogs | About 45,941 SLA clocks and 22,296 worklogs. Existing indexes cover clock lookup by ticket/type, SLA outcome snapshots, worklog lookup by ticket/status, and user/date access. | Profile report and queue requests by logical reads. In particular, the breached-ticket path computes SLA results for matching candidates before returning a page. Treat that as a query-design problem alongside indexing. |
| Clients and personal cards | About 421 clients and one row each for personal notes and to-dos at capture. Client name/status and personal owner/view indexes are present. | Keep the existing indexes. Revisit client search only if actual timing or growth supports it. Verify notes and to-do ordering with larger test data before changing their indexes. |

SQL Server missing-index estimates can overlap and usage counters reset. Evaluate index candidates with production-like parameters, compare logical reads, CPU and elapsed time, and review write overhead before shipping an Alembic migration. [Microsoft SQL Server index design guide](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-index-design-guide) · [Missing-index suggestions](https://learn.microsoft.com/en-us/sql/relational-databases/indexes/tune-nonclustered-missing-index-suggestions) · [Index usage counters](https://learn.microsoft.com/en-us/sql/relational-databases/system-dynamic-management-views/sys-dm-db-index-usage-stats-transact-sql)

## API request deduplication

MIHUB already uses a shared TanStack Query client and clears its cache when the authenticated session changes. Identical requests can share one in-flight query when they use the same key. The current client has no application-wide freshness defaults. Pages choose their own polling and freshness.

| Priority | Finding | Change |
| --- | --- | --- |
| P0 | Each notifications WebSocket polls a database snapshot every minute, with two aggregate queries per connection. The browser also fetches an unread list every five minutes and polls mentions every minute. Socket events invalidate all notification queries and Support Workspace lists/counts. | Use the socket's unread count for the badge and a cheap count/summary fallback when disconnected. Invalidate ticket queues only for relevant event types. Instrument socket connections, open tabs and fallback traffic. If per-tab snapshot work is material, share the snapshot per user within the deployment topology or publish committed events while retaining reconnect reconciliation. |
| P1 | Ticket escalation tabs request one ticket page per escalation queue just to read its total header. Each list request counts results and can load row evidence. | Add a count-only aggregate using the same access rules and filters. Verify each badge matches the corresponding queue. |
| P1 | My Workspace polls both ticket tabs every minute, including the hidden tab. | Fetch list rows for the active tab and use a lighter summary for badges where needed. Keep explicitly requested prefetch separate from recurring polling. |
| P1 | `/projects/options` and `/clients/ticket-options` have consumers with different cache keys. The all-pages picker helper is used in 24 frontend TSX files. Work Assignments also loops over 200-row pages. | Share typed query definitions for equivalent URL, parameters and scope. Use query-specific freshness for catalog reads, pass cancellation through the lookup flow, and search large pickers on demand. Preserve full-set behavior for workflows that genuinely require it, using a dedicated endpoint if necessary. |

Capture request counts and response bytes for page open, tab change, focus/reconnect, search typing and notifications. Compare browser requests, server request IDs and database query counts. Deduplicate equivalent reads, including the read-only advanced search POST where appropriate. Keep resource mutations and distinct permission/filter scopes independent.

## Cursor pagination rollout

| Surface | Existing behavior | Rollout |
| --- | --- | --- |
| Tickets and Support Assistant queues | Offset plus exact count. Standard ticket sorting already ends in ID. Some Assistant queues put reopened tickets first. Advanced search sorts on a single column. | Pilot the default ticket sort, then add supported sorts, reopened ordering, advanced search and archive. Include every sort component and an ID tiebreaker in the opaque cursor. Define null placement for resolved dates. |
| My Workspace ticket lists and portal tickets | Offset-based, with separate views and totals. My Workspace prioritizes due dates and has multiple tie-breakers. | Use the actual overdue/due ordering tuple, preserve portal account visibility, and separate list rows from totals. |
| Notifications | The list returns at most 100 rows in creation order. | Add a continuation using `(created_at, id)` and retain recipient, acknowledgement and date filters. Keep unread count independent of list paging. |
| Clients and larger lookups | Clients has server sorting, offsets and totals. Some lookup consumers walk all pages. | Start with bounded searches. For the client list, match the current language-specific ordering and null rules before offering a cursor. Preserve numbered jumps where the workflow needs them. |
| Work Assignments, projects, contracts, activity history and related records | A mix of offset, bounded responses and collections filtered by the client. Project delivery scope already uses an `after_id` seek. | Inventory each view and move access-scoped filtering and board lane totals to the server before paging. Use cursors for growing histories and lists, including personal notes and to-dos as volume warrants. |
| Fixed catalogs, grouped dashboards and exports | Complete finite choices, aggregates, or full filtered outputs. | Keep small catalogs complete. Page drill-down lists. Keep exports and whole-filter bulk operations operating on the full authorized filter set. |

Add an opt-in cursor contract alongside existing offset responses. Return items and a continuation after reading one extra row. Bind the opaque token to the endpoint, sort, filters and authorization scope, and reapply authorization on every request. Reset navigation when filters, sort or page size change. Use a cursor stack for Previous. Establish an explicit refresh policy for queues sorted by mutable fields, since rows can move between requests.

## Implementation order and acceptance

1. **Baseline.** Capture API request counts, p50/p95 latency, response bytes and SQL logical reads for Tickets, escalation queues, Support Assistant, Clients, Notifications and My Workspace. Compare first and deep pages and cover representative employee and portal access scopes. Treat enabling Query Store as a separate production configuration decision.
2. **Reduce repeated work.** Standardize the first shared option queries, remove hidden-tab list polling, add an escalation count-only path, and reduce notification fallback and invalidation traffic. Verify badge counts, mentions, reconnect behavior and role isolation.
3. **Pilot the ticket cursor and index together.** Preserve the offset path during migration. Compare representative plans and the same result set under both modes. Verify tied values, null dates, forward/back, filters, sorting, concurrent inserts, existing exports and bulk actions. Require a measurable improvement in logical reads or latency before shipping a candidate index.
4. **Expand by measured workload.** Continue with portal and workspace tickets, notifications, clients and large histories. Track each view's approved paging behavior and regression coverage. Use old/new parity checks before removing offset support for any caller.

## Source inspected

- Ticket list and advanced search in `backend/app/modules/tickets/routes.py`, escalation counts in `frontend/src/pages/TicketsPage.tsx`, and workspace polling in `frontend/src/pages/MyWorkspacePage.tsx`.
- Notification snapshots and list in `backend/app/modules/notifications/routes.py`, with fallback and event invalidation in `frontend/src/layouts/AppLayout.tsx`.
- Query defaults in `frontend/src/queryClient.ts`, session clearing in `frontend/src/auth/AuthContext.tsx`, and whole-list lookup loading in `frontend/src/api/optionPages.ts`.
- Client list paging in `backend/app/modules/clients/routes.py`, existing project delivery-scope seek in `backend/app/modules/projects/routes.py`, and checked-in ticket-scale indexes in `backend/alembic/versions/0145_ticket_scale_indexes.py`.

## First implementation pass

- Added an opt-in cursor for the standard Tickets list in updated-date descending order, preserving the existing ID tiebreaker and exact total. Other sorts, cards, special queues, and existing API callers retain their current paging. The SQL Server cursor preserves all seven timestamp decimal places.
- Changed escalation badges and the inactive My Workspace ticket tab to count-only requests. Added a compact notification summary, combined the database snapshot queries, and shared selected catalog query keys.
- A read-only SQL Server test at a 1,000-row boundary returned 26 rows in both modes. The isolated offset query used 5,040 logical reads and the cursor query used 4,791. This test covers the ordering and archive predicate only. It excludes application permissions, filters, counts, and evidence hydration.
- The live table has 24,126 active rows out of 24,129 and 1,215 update timestamps with precision beyond Python microseconds. An archive-filtered index would include nearly every row. Compare an unfiltered updated-date/id index with a covering active variant on a production-like copy before choosing DDL. No index migration is included in this pass.
