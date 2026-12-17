# Platform

**MOD-platform** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/health · **health** · API-1efefc5c3ec6 · [backend/app/api/health.py:12](../../../../backend/app/api/health.py#L12)
- GET /api/v1/health/database · **database_health** · API-ba07dcfa958b · [backend/app/api/health.py:17](../../../../backend/app/api/health.py#L17)

## Data ownership and dependencies

- Tables: No mapped table identified.
- Imports from: MOD-audit, MOD-client_portal, MOD-clients, MOD-complaints, MOD-configuration, MOD-contracts, MOD-customer_structure, MOD-customer_success, MOD-dashboards, MOD-entitlements, MOD-escalations, MOD-finance, MOD-home, MOD-iam, MOD-imports, MOD-integrations, MOD-internal_operations, MOD-knowledge_base, MOD-kpis, MOD-local_ai, MOD-maintenance, MOD-news, MOD-notifications, MOD-onboarding, MOD-outlook_email, MOD-pre_tickets, MOD-project_handovers, MOD-projects, MOD-reports, MOD-service_checklists, MOD-service_management, MOD-shifts, MOD-ticket_flags, MOD-ticket_reports, MOD-tickets, MOD-uat, MOD-visits, MOD-work_assignments
- Imported by: None found by import scan.

## Source index

- [backend/app/__init__.py](../../../../backend/app/__init__.py)
- [backend/app/api/dependencies.py](../../../../backend/app/api/dependencies.py)
- [backend/app/api/health.py](../../../../backend/app/api/health.py)
- [backend/app/core/clock.py](../../../../backend/app/core/clock.py)
- [backend/app/core/config.py](../../../../backend/app/core/config.py)
- [backend/app/core/exceptions.py](../../../../backend/app/core/exceptions.py)
- [backend/app/core/logging.py](../../../../backend/app/core/logging.py)
- [backend/app/db/base.py](../../../../backend/app/db/base.py)
- [backend/app/db/compatibility.py](../../../../backend/app/db/compatibility.py)
- [backend/app/db/migration_helpers.py](../../../../backend/app/db/migration_helpers.py)
- [backend/app/db/session.py](../../../../backend/app/db/session.py)
- [backend/app/main.py](../../../../backend/app/main.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 2. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: None extracted. Review router scope and dependency guards.
- Browser consumers linked by request template: No direct inline match. Wrapper and external consumers remain possible.
- Selected workflow traces: WF-LOGIN, WF-OPERATION
- Test filename matches for review: No direct name match. This is not a coverage result.
