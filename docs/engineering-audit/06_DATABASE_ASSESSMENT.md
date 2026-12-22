# Database assessment

The source graph identifies **343 mapped declarations**, **324 revisions**, and head **0324_shift_type_icons**. Model records include direct foreign keys and table-level constraint literals. Dialect-specific behavior in schema migrations and live indexes requires SQL Server inspection. Use metadata only with approved access and representative workload evidence.

- [Connection management](../../backend/app/db/session.py) configures pool pre-ping, pool size and timeouts for pooled connections. Verify saturation and connection reset behavior in IIS.
- [Ticket persistence](../../backend/app/modules/tickets/service.py) supports explicit commit options. Audit transaction boundaries across side effects, approvals and scheduler activity before moving writes.
- [Client ticket activity](../../backend/app/modules/reports/client_ticket_activity.py) uses scoped filtering, event-date predicates and grouped counts. Measure execution plans rather than proposing indexes from syntax alone.
- Inspect uniqueness, nullable relationships, delete behavior, lock isolation and hot-table access on SQL Server with sanitized fixtures. No removal of indexes or tables is recommended.
- Compare live schema metadata with Alembic history only after access approval. [MIH-002](15_TECHNICAL_DEBT_REGISTER.md#mih-002) [MIH-003](15_TECHNICAL_DEBT_REGISTER.md#mih-003) [MIH-011](15_TECHNICAL_DEBT_REGISTER.md#mih-011)
