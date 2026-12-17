# MIHUB engineering assessment and implementation plan


**Recommendation: authorize measurement and staged reliability work first.** Keep the current React, FastAPI, SQL Server, Alembic and IIS design. The source already has query caching, authorization dependencies, pooling, schema compatibility checks, verified SQL backups, run history and quality gates. The priority is to verify how these mechanisms behave together and improve gaps in place.

| Decision | Work |
| --- | --- |
| Keep and reuse | React/MUI, TanStack Query, Axios, FastAPI, SQLAlchemy, SQL Server, Alembic, IIS, existing CI and backup verification |
| First implementation candidates | Maintenance ownership and recovery, attachment cutover controls, role and object-scope regression checks, SQL read consistency and restore rehearsal |
| Optimize after measurement | Ticket and dashboard queries, page request counts, payloads, reporting aggregation and WebSocket recovery |
| Defer | Redis, Celery, Kafka, Kubernetes, microservice rewrite, global async conversion, blanket cursor pagination and speculative indexes |

The most immediate **confirmed source behaviors** are the synchronous manual maintenance request, SQL Server read isolation setting and admin-only storage configuration boundary. They merit scoped validation. No P0 security incident was confirmed. No production performance figures or compliance score were calculated.

Read the [prioritized roadmap](29_PRIORITIZED_IMPROVEMENT_ROADMAP.md), [implementation backlog](30_IMPLEMENTATION_BACKLOG.md) and [control-fit matrix](03_ENGINEERING_COMPLIANCE_MATRIX.md). Recommendations are proposals for approval. No application or runtime changes were made.
