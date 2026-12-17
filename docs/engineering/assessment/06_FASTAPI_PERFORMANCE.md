# FastAPI performance

Compare request time spent in dependencies, ORM, serialization and filesystem work. Treat manual backup as a concrete long-running candidate. Measure request fan-out before changing server async or pool settings. Review attachment and report streaming separately from ordinary JSON endpoints.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-06A | NEEDS_IMPROVEMENT · Manual maintenance calls the synchronous job runner before returning. The runtime has a bounded browser timeout. Use persisted run state to decouple long manual jobs if staging reproduces timeout and restart risks. | [backend/app/modules/maintenance/routes.py:59](../../../backend/app/modules/maintenance/routes.py#L59) [frontend/src/pages/MaintenancePage.tsx:23](../../../frontend/src/pages/MaintenancePage.tsx#L23) |
| CTL-06B | PARTIALLY_IMPLEMENTED · Request DB dependency refreshes server clock settings and closes the session. Measure repeated settings and permissions reads before adding process caching. Retain runtime timezone correctness. | [backend/app/db/session.py:146](../../../backend/app/db/session.py#L146) [backend/app/db/session.py:125](../../../backend/app/db/session.py#L125) |

Backlog: [ENG-01](30_IMPLEMENTATION_BACKLOG.md#eng-01), [ENG-03](30_IMPLEMENTATION_BACKLOG.md#eng-03), [ENG-07](30_IMPLEMENTATION_BACKLOG.md#eng-07).
