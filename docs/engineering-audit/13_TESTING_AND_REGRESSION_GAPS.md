# Testing and regression gaps

CI defines quality checks, a primary Pytest suite, frontend tooling and a SQL Server migration/smoke lane. SQLite fixtures create the mapped schema directly with StaticPool. Coverage rates and actual CI outcomes require published CI results. The audit did not execute the application or test suites.

| Scope | Identified coverage | Gap to establish |
|---|---|---|
| Ticket settings | API configuration and enforcement test | Browser journeys by employee permission and Assistant entry |
| SQL Server | Migration, seed and smoke job | Concurrent claims, actual deployment upgrade path, collation and type semantics |
| Shifts | Backend shift tests and frontend time-state test | Roster omissions, overnight shifts, time zones and concurrent apply |
| Reporting | Client reporting sources and SQL filters | Scoped XLSX, PDF and DOCX parity plus load budgets |
| Recovery | Backup code and deployment runbooks | Timed restore evidence and coordinated rollback |

[CI configuration](../../.github/workflows/ci.yml) · [SQLite fixtures](../../backend/app/tests/conftest.py) [MIH-003](15_TECHNICAL_DEBT_REGISTER.md#mih-003) [MIH-010](15_TECHNICAL_DEBT_REGISTER.md#mih-010)
