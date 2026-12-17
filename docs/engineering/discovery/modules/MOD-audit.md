# Audit

**MOD-audit** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/audit-logs · **audit_logs** · API-b38924da908e · [backend/app/modules/audit/routes.py:30](../../../../backend/app/modules/audit/routes.py#L30)

## Data ownership and dependencies

- Tables: No mapped table identified.
- Imports from: MOD-iam
- Imported by: MOD-platform

## Source index

- [backend/app/modules/audit/__init__.py](../../../../backend/app/modules/audit/__init__.py)
- [backend/app/modules/audit/routes.py](../../../../backend/app/modules/audit/routes.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 1. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: audit.view
- Browser consumers linked by request template: [frontend/src/pages/AuditLogsPage.tsx](../../../../frontend/src/pages/AuditLogsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_audit.py](../../../../backend/app/tests/test_audit.py)
