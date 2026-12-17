# Internal Operations

**MOD-internal_operations** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/internal-operations · **list_operations** · API-914fd57219d3 · [backend/app/modules/internal_operations/routes.py:411](../../../../backend/app/modules/internal_operations/routes.py#L411)
- POST /api/v1/internal-operations · **create_operation** · API-b7567c6d9e7f · [backend/app/modules/internal_operations/routes.py:438](../../../../backend/app/modules/internal_operations/routes.py#L438)
- GET /api/v1/internal-operations/clients · **operation_clients** · API-8859317f7479 · [backend/app/modules/internal_operations/routes.py:222](../../../../backend/app/modules/internal_operations/routes.py#L222)
- GET /api/v1/internal-operations/engineers · **engineers** · API-ddea3d2ad8d6 · [backend/app/modules/internal_operations/routes.py:208](../../../../backend/app/modules/internal_operations/routes.py#L208)
- POST /api/v1/internal-operations/generator/apply · **apply_operation_generator** · API-cd9ad76bbba9 · [backend/app/modules/internal_operations/routes.py:351](../../../../backend/app/modules/internal_operations/routes.py#L351)
- POST /api/v1/internal-operations/generator/preview · **preview_operation_generator** · API-dd927eb529fd · [backend/app/modules/internal_operations/routes.py:341](../../../../backend/app/modules/internal_operations/routes.py#L341)
- GET /api/v1/internal-operations/templates · **operation_templates** · API-5c5a4e8e817c · [backend/app/modules/internal_operations/routes.py:257](../../../../backend/app/modules/internal_operations/routes.py#L257)
- POST /api/v1/internal-operations/templates · **create_operation_template** · API-11001224984a · [backend/app/modules/internal_operations/routes.py:262](../../../../backend/app/modules/internal_operations/routes.py#L262)
- DELETE /api/v1/internal-operations/templates/{template_id} · **delete_operation_template** · API-e1f348f14998 · [backend/app/modules/internal_operations/routes.py:282](../../../../backend/app/modules/internal_operations/routes.py#L282)
- PATCH /api/v1/internal-operations/templates/{template_id} · **update_operation_template** · API-679c2c83b184 · [backend/app/modules/internal_operations/routes.py:270](../../../../backend/app/modules/internal_operations/routes.py#L270)
- POST /api/v1/internal-operations/templates/{template_id}/apply-month · **apply_operation_template** · API-1454c9ca30ee · [backend/app/modules/internal_operations/routes.py:289](../../../../backend/app/modules/internal_operations/routes.py#L289)
- GET /api/v1/internal-operations/types · **operation_types** · API-eb8f59eda454 · [backend/app/modules/internal_operations/routes.py:228](../../../../backend/app/modules/internal_operations/routes.py#L228)
- POST /api/v1/internal-operations/types · **create_operation_type** · API-a4181bcffc0c · [backend/app/modules/internal_operations/routes.py:234](../../../../backend/app/modules/internal_operations/routes.py#L234)
- DELETE /api/v1/internal-operations/types/{type_id} · **delete_operation_type** · API-c8407c015895 · [backend/app/modules/internal_operations/routes.py:248](../../../../backend/app/modules/internal_operations/routes.py#L248)
- PATCH /api/v1/internal-operations/types/{type_id} · **update_operation_type** · API-6b0079486feb · [backend/app/modules/internal_operations/routes.py:239](../../../../backend/app/modules/internal_operations/routes.py#L239)
- GET /api/v1/internal-operations/{operation_id} · **get_operation** · API-823babea6953 · [backend/app/modules/internal_operations/routes.py:470](../../../../backend/app/modules/internal_operations/routes.py#L470)
- PATCH /api/v1/internal-operations/{operation_id} · **update_operation** · API-3ae6e55c1fa7 · [backend/app/modules/internal_operations/routes.py:479](../../../../backend/app/modules/internal_operations/routes.py#L479)
- POST /api/v1/internal-operations/{operation_id}/comments · **add_comment** · API-17eedf52a69d · [backend/app/modules/internal_operations/routes.py:553](../../../../backend/app/modules/internal_operations/routes.py#L553)
- POST /api/v1/internal-operations/{operation_id}/documents · **upload_document** · API-5f4eb7337c89 · [backend/app/modules/internal_operations/routes.py:568](../../../../backend/app/modules/internal_operations/routes.py#L568)
- GET /api/v1/internal-operations/{operation_id}/documents/{document_id}/download · **download_document** · API-234008ed38b8 · [backend/app/modules/internal_operations/routes.py:584](../../../../backend/app/modules/internal_operations/routes.py#L584)
- PATCH /api/v1/internal-operations/{operation_id}/schedule · **schedule_internal_operation** · API-9ea16ebce2ac · [backend/app/modules/internal_operations/routes.py:532](../../../../backend/app/modules/internal_operations/routes.py#L532)
- POST /api/v1/internal-operations/{operation_id}/transition · **transition_internal_operation** · API-2fca2c56d43e · [backend/app/modules/internal_operations/routes.py:518](../../../../backend/app/modules/internal_operations/routes.py#L518)

## Data ownership and dependencies

- Tables: DB-internal_operation_types, DB-internal_operation_templates, DB-internal_operations, DB-internal_operation_assignees, DB-internal_operation_comments, DB-internal_operation_documents
- Imports from: MOD-clients, MOD-contracts, MOD-iam, MOD-shifts, MOD-tickets, MOD-visits
- Imported by: MOD-clients, MOD-dashboards, MOD-home, MOD-kpis, MOD-platform, MOD-reports, MOD-shifts, MOD-visits, MOD-work_assignments

## Source index

- [backend/app/modules/internal_operations/__init__.py](../../../../backend/app/modules/internal_operations/__init__.py)
- [backend/app/modules/internal_operations/attachments.py](../../../../backend/app/modules/internal_operations/attachments.py)
- [backend/app/modules/internal_operations/generator.py](../../../../backend/app/modules/internal_operations/generator.py)
- [backend/app/modules/internal_operations/lifecycle.py](../../../../backend/app/modules/internal_operations/lifecycle.py)
- [backend/app/modules/internal_operations/models.py](../../../../backend/app/modules/internal_operations/models.py)
- [backend/app/modules/internal_operations/routes.py](../../../../backend/app/modules/internal_operations/routes.py)
- [backend/app/modules/internal_operations/schemas.py](../../../../backend/app/modules/internal_operations/schemas.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 22. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: internal_operation.comment, internal_operation.create, internal_operation.document.download, internal_operation.document.upload, internal_operation.manage, internal_operation.schedule, internal_operation.template.manage, internal_operation.transition, internal_operation.type.manage, internal_operation.view
- Browser consumers linked by request template: [frontend/src/components/HomeOperations.tsx](../../../../frontend/src/components/HomeOperations.tsx), [frontend/src/components/QuickActions.tsx](../../../../frontend/src/components/QuickActions.tsx), [frontend/src/pages/InternalOperationsPage.tsx](../../../../frontend/src/pages/InternalOperationsPage.tsx), [frontend/src/pages/MyWorkspacePage.tsx](../../../../frontend/src/pages/MyWorkspacePage.tsx), [frontend/src/pages/OperationTemplatesPanel.tsx](../../../../frontend/src/pages/OperationTemplatesPanel.tsx), [frontend/src/pages/OperationTypesPanel.tsx](../../../../frontend/src/pages/OperationTypesPanel.tsx), [frontend/src/pages/SchedulingOverviewPage.tsx](../../../../frontend/src/pages/SchedulingOverviewPage.tsx), [frontend/src/pages/ShiftsPage.tsx](../../../../frontend/src/pages/ShiftsPage.tsx), [frontend/src/pages/SmartOperationBuilder.tsx](../../../../frontend/src/pages/SmartOperationBuilder.tsx), [frontend/src/pages/VisitTypesPanel.tsx](../../../../frontend/src/pages/VisitTypesPanel.tsx)
- Selected workflow traces: WF-OPERATION, WF-GENERATE
- Test filename matches for review: [backend/app/tests/test_internal_operations_sqlserver_schema.py](../../../../backend/app/tests/test_internal_operations_sqlserver_schema.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-internal_operation_assignees | 4 | MOD-clients, MOD-dashboards, MOD-home, MOD-internal_operations, MOD-kpis, MOD-reports, MOD-shifts | [backend/app/modules/internal_operations/models.py:116](../../../../backend/app/modules/internal_operations/models.py#L116) |
| DB-internal_operation_comments | 6 | MOD-internal_operations | [backend/app/modules/internal_operations/models.py:125](../../../../backend/app/modules/internal_operations/models.py#L125) |
| DB-internal_operation_documents | 8 | MOD-internal_operations | [backend/app/modules/internal_operations/models.py:135](../../../../backend/app/modules/internal_operations/models.py#L135) |
| DB-internal_operation_templates | 21 | MOD-internal_operations | [backend/app/modules/internal_operations/models.py:43](../../../../backend/app/modules/internal_operations/models.py#L43) |
| DB-internal_operation_types | 15 | MOD-internal_operations, MOD-visits | [backend/app/modules/internal_operations/models.py:24](../../../../backend/app/modules/internal_operations/models.py#L24) |
| DB-internal_operations | 26 | MOD-clients, MOD-dashboards, MOD-home, MOD-internal_operations, MOD-kpis, MOD-reports, MOD-shifts, MOD-visits, MOD-work_assignments | [backend/app/modules/internal_operations/models.py:76](../../../../backend/app/modules/internal_operations/models.py#L76) |
