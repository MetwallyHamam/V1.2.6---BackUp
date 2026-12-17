# Background jobs

Scheduled execution and manual requests do not share the same evidenced execution wrapper. Rehearse overlap, crash recovery and lock release. Use existing persistent schedule/run data for observability and coordination. A dedicated process becomes a decision only if IIS recycling or throughput tests show the in-process design cannot meet recovery requirements.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-13A | PARTIALLY_IMPLEMENTED · Scheduler obtains SQL application lock and dispatches with asyncio.to_thread. Manual runner has a process-local lock. Verify shared ownership for manual and scheduled work, heartbeat/recovery, and durable handling of IIS recycling. | [backend/app/modules/maintenance/scheduler.py:21](../../../backend/app/modules/maintenance/scheduler.py#L21) [backend/app/modules/maintenance/service.py:116](../../../backend/app/modules/maintenance/service.py#L116) |
| CTL-13B | NOT_VERIFIED · The import confirmation route references FastAPI BackgroundTasks. Verify what remains after interruption and whether a retry can duplicate writes. Extend persisted state where business recovery requires it. | [backend/app/modules/imports/routes.py:108](../../../backend/app/modules/imports/routes.py#L108) |

Backlog: [ENG-03](30_IMPLEMENTATION_BACKLOG.md#eng-03), [ENG-05](30_IMPLEMENTATION_BACKLOG.md#eng-05).
