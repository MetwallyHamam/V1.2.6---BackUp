# SQLAlchemy assessment

Measure query counts per handler and pool usage per IIS worker. Review session/transaction ownership on lifecycle writes. Defer loading strategy and pool-size changes until measured results distinguish session overhead, blocking, query shape and serialization.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-07A | PARTIALLY_IMPLEMENTED · Engine options include pre-ping, pool size, overflow, timeout and recycling. Measure per-worker connection budget and saturation. Retain sync ORM unless profiling demonstrates a reason to change. | [backend/app/db/session.py:22](../../../backend/app/db/session.py#L22) [backend/app/core/config.py:16](../../../backend/app/core/config.py#L16) |
| CTL-07B | NOT_VERIFIED · Resolution evidence is assembled by a batch helper. Ticket list operations include offset and limit. Capture query counts, statement duration and page cardinality under representative data. No N+1 finding is claimed from declarations alone. | [backend/app/modules/sla/service.py:199](../../../backend/app/modules/sla/service.py#L199) [backend/app/modules/tickets/routes.py:975](../../../backend/app/modules/tickets/routes.py#L975) |

Backlog: [ENG-01](30_IMPLEMENTATION_BACKLOG.md#eng-01), [ENG-06](30_IMPLEMENTATION_BACKLOG.md#eng-06), [ENG-07](30_IMPLEMENTATION_BACKLOG.md#eng-07).
