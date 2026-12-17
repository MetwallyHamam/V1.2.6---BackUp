# Maintenance

**MOD-maintenance** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- POST /api/v1/maintenance/run · **manual_run** · API-de05d23ec219 · [backend/app/modules/maintenance/routes.py:58](../../../../backend/app/modules/maintenance/routes.py#L58)
- GET /api/v1/maintenance/runs · **list_runs** · API-94d160cade28 · [backend/app/modules/maintenance/routes.py:53](../../../../backend/app/modules/maintenance/routes.py#L53)
- GET /api/v1/maintenance/schedules · **list_schedules** · API-ee90d04b9652 · [backend/app/modules/maintenance/routes.py:26](../../../../backend/app/modules/maintenance/routes.py#L26)
- POST /api/v1/maintenance/schedules · **create_schedule** · API-87e98a52754d · [backend/app/modules/maintenance/routes.py:31](../../../../backend/app/modules/maintenance/routes.py#L31)
- PUT /api/v1/maintenance/schedules/{schedule_id} · **update_schedule** · API-049d795cab66 · [backend/app/modules/maintenance/routes.py:41](../../../../backend/app/modules/maintenance/routes.py#L41)

## Data ownership and dependencies

- Tables: DB-maintenance_schedules, DB-maintenance_runs
- Imports from: MOD-configuration, MOD-iam
- Imported by: MOD-platform

## Source index

- [backend/app/modules/maintenance/__init__.py](../../../../backend/app/modules/maintenance/__init__.py)
- [backend/app/modules/maintenance/models.py](../../../../backend/app/modules/maintenance/models.py)
- [backend/app/modules/maintenance/routes.py](../../../../backend/app/modules/maintenance/routes.py)
- [backend/app/modules/maintenance/scheduler.py](../../../../backend/app/modules/maintenance/scheduler.py)
- [backend/app/modules/maintenance/schemas.py](../../../../backend/app/modules/maintenance/schemas.py)
- [backend/app/modules/maintenance/service.py](../../../../backend/app/modules/maintenance/service.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 5. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: maintenance.manage, maintenance.run, maintenance.view
- Browser consumers linked by request template: [frontend/src/pages/MaintenancePage.tsx](../../../../frontend/src/pages/MaintenancePage.tsx)
- Selected workflow traces: WF-BACKUP
- Test filename matches for review: [backend/app/tests/test_maintenance.py](../../../../backend/app/tests/test_maintenance.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-maintenance_runs | 14 | MOD-maintenance | [backend/app/modules/maintenance/models.py:33](../../../../backend/app/modules/maintenance/models.py#L33) |
| DB-maintenance_schedules | 17 | MOD-maintenance | [backend/app/modules/maintenance/models.py:11](../../../../backend/app/modules/maintenance/models.py#L11) |
