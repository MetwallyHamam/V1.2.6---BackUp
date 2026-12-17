# SQL Server assessment

Begin with isolation, ticket-list filters and sorts, SLA evidence and client-hours aggregation. Queries may differ by entitlement and scope. Collect baseline plans, logical reads and blocking. Index candidates require actual predicates, joins, ordering, selectivity, included columns, overlap and write costs. No index DDL is proposed.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-08A | NEEDS_IMPROVEMENT · SQL Server can use READ UNCOMMITTED and the source setting defaults to enabled. Verify the effective value and compare committed-read behavior in staging for SLA, finance and portal reports. An isolation change requires blocking and correctness results. | [backend/app/core/config.py:20](../../../backend/app/core/config.py#L20) [backend/app/db/session.py:29](../../../backend/app/db/session.py#L29) |
| CTL-08B | NOT_VERIFIED · ORM, migrations and SQL scripts provide index definitions. SQL execution plans and index usage were not collected. Tune one measured query at a time. Defer concrete indexes and cursor pagination until plans support them. | [backend/alembic/versions/0317_checklist_execution_draft.py:7](../../../backend/alembic/versions/0317_checklist_execution_draft.py#L7) [backend/app/modules/tickets/routes.py:975](../../../backend/app/modules/tickets/routes.py#L975) |

Backlog: [ENG-06](30_IMPLEMENTATION_BACKLOG.md#eng-06), [ENG-07](30_IMPLEMENTATION_BACKLOG.md#eng-07).
