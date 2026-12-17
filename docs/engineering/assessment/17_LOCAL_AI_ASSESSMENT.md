# Local AI assessment

Confirm whether the feature and sidecar run in the target environment. If enabled, measure CPU, memory and provider failure effects with synthetic content. Review timeout, concurrency, data minimization and tenant context, and test graceful failure. Defer model and infrastructure changes without evidence.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-17A | NOT_VERIFIED · Local AI has its own service entry point and provider clients. Review deployed enablement, timeout, resource contention and minimization of customer data before any infrastructure or model changes. | [supporthub_local_ai_python/app/main.py:45](../../../supporthub_local_ai_python/app/main.py#L45) [supporthub_local_ai_python/app/main.py:65](../../../supporthub_local_ai_python/app/main.py#L65) |

Backlog: [ENG-10](30_IMPLEMENTATION_BACKLOG.md#eng-10).
