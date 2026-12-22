# Regression test plan

| Suite | Minimum coverage | Expected result |
| --- | --- | --- |
| Authentication | Sign-in, logout, renewal, main and Assistant landing, role changes. | Sessions and permissions reflect user state and expiry. |
| Scope and public resources | Two organizations, client hierarchy, branch-only role, revoked and expired shares. | Every read, mutation and export enforces the intended access policy. |
| Tickets and SLA | Create, configured defaults, mandatory engineer, claim/start, assignment, transitions, approvals and audit. | Existing statuses, durations, actors and notifications are preserved. |
| Schedule | Overnight shift, eligibility, overlaps, date boundaries, repeat apply. | Preview and commit agree and duplicates are prevented or explained. |
| Reporting | Client and branch scope, XLSX/PDF/DOCX, large permitted ranges. | Content and counts agree with source and resource budgets. |
| Operations | Previous schema upgrade, empty schema CI, IIS recycle, restored database and attachments. | Integrity, delivery idempotency and recovery meet approved targets. |

Run fast tests and frontend checks on every approved slice. Gate production-facing changes with SQL Server and packaged IIS-compatible staging. Use synthetic fixtures and freeze time where workflow semantics depend on server time.
