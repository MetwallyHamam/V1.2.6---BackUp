# System-specific engineering audit scope

Proposed control scope from this discovery checkpoint. Priorities guide the next audit. No compliance scoring was performed.

| Control | Priority | Applicable modules and workflows | Expected evidence | Verification | Potential impact |
| --- | --- | --- | --- | --- | --- |
| Security and governance | Mandatory | IAM, portal, ticket access, integrations | Identity, role, resource scope and storage evidence | Validate synthetic access cases and credential handling | Cross-client or cross-organization exposure |
| Database engineering | Mandatory | Tickets, contracts, projects, core DB | Alembic, constraints, indexes and transaction traces | Compare metadata and inspect plans and locks in staging | Incorrect data or expensive queries |
| Reliability and automation | Mandatory | Maintenance, escalation, integration, imports | Schedule state, locks, run records and recovery evidence | Controlled retries, concurrency and restart scenarios | Skipped or duplicated processing |
| Disaster recovery and DevOps | Mandatory | SQL Server, storage, IIS, backups | Backup verification, rollback and restore evidence | Isolated restore and deployment rehearsal | Loss of system data or service |
| API and UI/UX | Recommended | Ticket lifecycle, portal and operations | Endpoint contracts, query invalidation and permission visibility | Visibility, accessibility, error behavior and integration contract review | Workflow disruption |
| Performance and scalability | Recommended | Reports, dashboards, client profile | Query plans, response distribution and browser cache evidence | Staging load and database profiling | Slow reporting and workflow response |
| Observability | Recommended | Core errors, audit and jobs | Correlation, structured logs, monitoring and operator visibility | Trace synthetic requests from UI through job and database events | Delayed diagnosis |
| Architecture and test coverage | Recommended | Shared services and business routers | Dependency matrix, affected workflows and regression suites | Per-module coverage mapping and dependency hot spot review | Cross-module regressions |
| Configuration and data retention | Mandatory | IIS, attachments, settings and logs | Environment precedence, scopes and storage retention evidence | Controlled config and lifecycle validation with sanitized fixtures | Inconsistent environment behavior or data access |

Start with the [capability inventory](26_EXISTING_ENGINEERING_CAPABILITIES.md), [workflow traces](07_BUSINESS_WORKFLOW_CATALOG.md), and open questions. [backend/app/main.py:1](../../../backend/app/main.py#L1) [backend/app/modules/iam/service.py:43](../../../backend/app/modules/iam/service.py#L43) [backend/app/modules/maintenance/service.py:113](../../../backend/app/modules/maintenance/service.py#L113) [backend/app/db/compatibility.py:1](../../../backend/app/db/compatibility.py#L1)
