# Observability

Use IIS and application logs, correlation IDs, health and run history to obtain baseline latency, error, pool and recovery indicators. Document sampling and redaction. Add distributed tracing only where existing telemetry does not attribute measured latency.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-15A | PARTIALLY_IMPLEMENTED · Correlation and structured errors exist alongside health routes and maintenance history. Baseline route latency, job age, pool waits and IIS WebSocket failures using existing telemetry first. | [backend/app/main.py:183](../../../backend/app/main.py#L183) [backend/app/api/health.py:9](../../../backend/app/api/health.py#L9) [backend/app/modules/maintenance/routes.py:54](../../../backend/app/modules/maintenance/routes.py#L54) |

Backlog: [ENG-01](30_IMPLEMENTATION_BACKLOG.md#eng-01), [ENG-03](30_IMPLEMENTATION_BACKLOG.md#eng-03).
