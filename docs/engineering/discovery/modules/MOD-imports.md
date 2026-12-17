# Imports

**MOD-imports** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/imports · **jobs** · API-c60da7d01660 · [backend/app/modules/imports/routes.py:45](../../../../backend/app/modules/imports/routes.py#L45)
- GET /api/v1/imports/templates/{template_type} · **download_template** · API-f1f3d1342d56 · [backend/app/modules/imports/routes.py:50](../../../../backend/app/modules/imports/routes.py#L50)
- GET /api/v1/imports/{job_id} · **get_job** · API-0bc67692344c · [backend/app/modules/imports/routes.py:67](../../../../backend/app/modules/imports/routes.py#L67)
- POST /api/v1/imports/{job_id}/confirm · **confirm** · API-774e07f55c97 · [backend/app/modules/imports/routes.py:107](../../../../backend/app/modules/imports/routes.py#L107)
- GET /api/v1/imports/{job_id}/errors · **errors** · API-2637e9796a99 · [backend/app/modules/imports/routes.py:92](../../../../backend/app/modules/imports/routes.py#L92)
- GET /api/v1/imports/{job_id}/errors/export · **export_errors** · API-604bf4e58a21 · [backend/app/modules/imports/routes.py:97](../../../../backend/app/modules/imports/routes.py#L97)
- GET /api/v1/imports/{job_id}/itop-preview · **itop_preview** · API-9521408257c5 · [backend/app/modules/imports/routes.py:75](../../../../backend/app/modules/imports/routes.py#L75)
- POST /api/v1/imports/{template_type}/upload · **upload** · API-a09afe605901 · [backend/app/modules/imports/routes.py:56](../../../../backend/app/modules/imports/routes.py#L56)

## Data ownership and dependencies

- Tables: DB-import_jobs, DB-import_rows, DB-import_errors
- Imports from: MOD-clients, MOD-contracts, MOD-iam, MOD-project_handovers, MOD-shifts, MOD-tickets
- Imported by: MOD-platform

## Source index

- [backend/app/modules/imports/__init__.py](../../../../backend/app/modules/imports/__init__.py)
- [backend/app/modules/imports/models.py](../../../../backend/app/modules/imports/models.py)
- [backend/app/modules/imports/routes.py](../../../../backend/app/modules/imports/routes.py)
- [backend/app/modules/imports/schemas.py](../../../../backend/app/modules/imports/schemas.py)
- [backend/app/modules/imports/service.py](../../../../backend/app/modules/imports/service.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 8. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: data_migration.manage
- Browser consumers linked by request template: [frontend/src/pages/ImportsPage.tsx](../../../../frontend/src/pages/ImportsPage.tsx)
- Selected workflow traces: WF-IMPORT
- Test filename matches for review: [backend/app/tests/test_imports.py](../../../../backend/app/tests/test_imports.py), [backend/app/tests/test_uat_import.py](../../../../backend/app/tests/test_uat_import.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-import_errors | 6 | MOD-imports | [backend/app/modules/imports/models.py:40](../../../../backend/app/modules/imports/models.py#L40) |
| DB-import_jobs | 14 | MOD-imports | [backend/app/modules/imports/models.py:11](../../../../backend/app/modules/imports/models.py#L11) |
| DB-import_rows | 6 | MOD-imports | [backend/app/modules/imports/models.py:30](../../../../backend/app/modules/imports/models.py#L30) |
