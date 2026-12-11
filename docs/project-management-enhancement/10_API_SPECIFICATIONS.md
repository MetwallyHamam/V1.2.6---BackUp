# API specifications (proposed)

All endpoints are additive under `/api/v1`, paginated where collections can grow, and protected by backend contextual authorization. Exact schemas require design approval.

| Resource | Representative operations |
|---|---|
| Project requests | `GET/POST /project-requests`, `POST /{id}/submit`, `/decision`, `/convert` |
| Delivery scopes | `GET/POST /projects/{id}/delivery-scopes`, `PATCH /delivery-scopes/{id}` |
| Lifecycle/gates | `GET /projects/{id}/capabilities`, `POST /{id}/commands/{command}`, `GET /{id}/gates` |
| Commitments | `GET/POST /projects/{id}/commitments`, `POST /commitments/{id}/decision` |
| Readiness | `GET/POST /delivery-scopes/{id}/readiness`, `POST /readiness/{id}/decision` |
| Capacity | `GET /capacity/forecast`, `POST /resource-allocations`, `POST /{id}/decision` |
| Governance | CRUD/commands for RAID, changes, meetings, actions and decisions under project |
| Traceability | CRUD requirements/deliverables/trace-links; coverage report |
| Quality/release | Extend UAT/deployment create/read with `project_delivery_scope_id`; gate evaluation commands |
| Transition | Scope hypercare/handover commands and residual-item operations |
| Health/attention | `GET /projects/{id}/health`, `/attention`; portfolio queues with drill-down |

## Common contracts

- Mutation requests accept `Idempotency-Key` for consequential commands and an expected version.
- Conflict returns HTTP 409 with current version and safe recovery guidance.
- Validation returns structured field/domain errors; authorization returns no sensitive existence detail.
- List requests use stable cursor or page/size conventions consistent with existing APIs, allow bounded sort fields and return total only where affordable.
- Responses use UTC ISO timestamps, stable IDs and server-calculated allowed actions/reasons.
- Exports apply identical filters and permissions to interactive views.

## Compatibility

Existing project, UAT, deployment and handover routes remain available during migration. New links are optional first; deprecation requires usage telemetry, release notice and a versioned compatibility window.
