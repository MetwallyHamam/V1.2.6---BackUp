# Backend assessment

The composition root registers feature routers, error middleware and lifecycle jobs. Pydantic schemas coexist with route-local response dictionaries. SQLAlchemy access appears both in route files and services. Treat validation order, commit ownership, exception shapes and side effects as observable behavior.

| Trace | Source and next verification |
| --- | --- |
| Ticket creation | [Ticket service](../../backend/app/modules/tickets/service.py) validates the configured form, applies assignment and checks entitlement. Compare employee, portal, import and Assistant inputs. |
| Ticket visibility | [Ticket service](../../backend/app/modules/tickets/service.py) owns a reusable query predicate. Compare read, transition, export and sharing use. |
| Reports | [Client report](../../backend/app/modules/reports/client_ticket_activity.py) enforces permission, scope, date validation and export audit before returning a file. |
| Jobs | Escalation and maintenance own distinct scheduler services with database lock logic. Confirm retries, restart handling and idempotency per side effect. |
 
[MIH-002](15_TECHNICAL_DEBT_REGISTER.md#mih-002) [MIH-004](15_TECHNICAL_DEBT_REGISTER.md#mih-004) [MIH-006](15_TECHNICAL_DEBT_REGISTER.md#mih-006) [MIH-007](15_TECHNICAL_DEBT_REGISTER.md#mih-007) [MIH-008](15_TECHNICAL_DEBT_REGISTER.md#mih-008)
