# IIS and deployment

Validate active application bindings, runtime package identity, configured timeout ceilings, application pool identity, recycle and maintenance ownership in staging. Use packaged rollback and database-compatible transitions. Never use production as a load or restore rehearsal.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-21A | PARTIALLY_IMPLEMENTED · Frozen backend entry point, HttpPlatform settings and release tooling exist. Measure worker lifecycle under staging recycle and validate reproducible package, rollback and backup restore. | [backend/web.config:27](../../../backend/web.config#L27) [backend/supporthub_runtime.py:36](../../../backend/supporthub_runtime.py#L36) [scripts/Build-SupportHubRelease.ps1:51](../../../scripts/Build-SupportHubRelease.ps1#L51) |

Backlog: [ENG-03](30_IMPLEMENTATION_BACKLOG.md#eng-03), [ENG-04](30_IMPLEMENTATION_BACKLOG.md#eng-04), [ENG-05](30_IMPLEMENTATION_BACKLOG.md#eng-05).
