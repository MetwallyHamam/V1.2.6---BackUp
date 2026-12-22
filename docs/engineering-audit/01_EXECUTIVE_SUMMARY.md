# Executive summary

MIHUB is a modular monolith with a FastAPI API, a React SPA and Support Assistant frontend, a SQLAlchemy persistence layer, and a SQL Server deployment under IIS. Scheduled work also runs within the backend process. Static extraction identified **43 backend module directories**, **2,634 files structurally reviewed**, **343 mapped class declarations**, and **324 migration revisions**.

The inventory scanned **98.1%** of the 2,684 enumerated paths before planned exclusions and all inventoried eligible text paths. Detailed workflow coverage is lower and remains open. See the [coverage register](22_AUDIT_COVERAGE_REPORT.md).

**11 confirmed observations** are in the register, including existing controls. The 13 entries by priority are P0 0, P1 6, P2 7, P3 0. No P0 was established in this batch. The absence of a P0 finding remains provisional until object-level permission, production response, and recovery checks are complete.

| Module | Entries |
|---|---|
| configuration | 2 |
| home | 1 |
| iam | 1 |
| maintenance | 1 |
| platform | 4 |
| reports | 1 |
| shifts | 1 |
| tickets | 2 |

The priority work is to strengthen SQL Server regression coverage, measure broad exports, verify scheduler recovery through IIS recycling, rehearse restores and review session renewal. Ticket routing and assignment ownership are the largest consolidation candidates. Keep the monolith and establish stable workflow boundaries around tickets, IAM, reporting and operations. Quick wins include explicit planner omissions and reproducible discovery snapshots. High-risk work includes session architecture, cross-module ticket extraction and changes to schema or index definitions.

Baseline business regression tests should cover sign-in and logout, ticket creation and lifecycle, customer and branch isolation, approvals, SLA transitions, overnight shifts, report exports and rollback. Obtain approval for runtime testing, recovery rehearsals, changes to production data or schema, session redesign and business policy changes. Review evidence and regression gates before authorizing implementation. [MIH-002](15_TECHNICAL_DEBT_REGISTER.md#mih-002) [MIH-003](15_TECHNICAL_DEBT_REGISTER.md#mih-003) [MIH-004](15_TECHNICAL_DEBT_REGISTER.md#mih-004) [MIH-005](15_TECHNICAL_DEBT_REGISTER.md#mih-005) [MIH-006](15_TECHNICAL_DEBT_REGISTER.md#mih-006) [MIH-010](15_TECHNICAL_DEBT_REGISTER.md#mih-010)
