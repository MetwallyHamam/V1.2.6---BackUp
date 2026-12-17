# Project Handovers

**MOD-project_handovers** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/project-handovers · **list_handovers** · API-df1a0cf93b3e · [backend/app/modules/project_handovers/routes.py:390](../../../../backend/app/modules/project_handovers/routes.py#L390)
- POST /api/v1/project-handovers · **create_handover** · API-b7122a47cfb6 · [backend/app/modules/project_handovers/routes.py:416](../../../../backend/app/modules/project_handovers/routes.py#L416)
- POST /api/v1/project-handovers/clients/{client_id}/access · **delivery_create_access** · API-eb8f88631e24 · [backend/app/modules/project_handovers/routes.py:256](../../../../backend/app/modules/project_handovers/routes.py#L256)
- POST /api/v1/project-handovers/clients/{client_id}/contacts · **delivery_create_contact** · API-3f859b852298 · [backend/app/modules/project_handovers/routes.py:246](../../../../backend/app/modules/project_handovers/routes.py#L246)
- POST /api/v1/project-handovers/onboard-client · **delivery_onboard_client** · API-66c0234499a5 · [backend/app/modules/project_handovers/routes.py:225](../../../../backend/app/modules/project_handovers/routes.py#L225)
- GET /api/v1/project-handovers/onboarding/options · **delivery_onboarding_options** · API-51df5a41036b · [backend/app/modules/project_handovers/routes.py:208](../../../../backend/app/modules/project_handovers/routes.py#L208)
- GET /api/v1/project-handovers/options/clients · **delivery_clients** · API-66db0c04c4c2 · [backend/app/modules/project_handovers/routes.py:108](../../../../backend/app/modules/project_handovers/routes.py#L108)
- GET /api/v1/project-handovers/options/engineers · **delivery_engineers** · API-efc262c29533 · [backend/app/modules/project_handovers/routes.py:155](../../../../backend/app/modules/project_handovers/routes.py#L155)
- GET /api/v1/project-handovers/options/products · **delivery_products** · API-9675bac7609b · [backend/app/modules/project_handovers/routes.py:177](../../../../backend/app/modules/project_handovers/routes.py#L177)
- GET /api/v1/project-handovers/options/project-managers · **delivery_project_managers** · API-3dce8e084f8b · [backend/app/modules/project_handovers/routes.py:167](../../../../backend/app/modules/project_handovers/routes.py#L167)
- GET /api/v1/project-handovers/options/scope-catalog · **delivery_scope_catalog** · API-e22442b54737 · [backend/app/modules/project_handovers/routes.py:185](../../../../backend/app/modules/project_handovers/routes.py#L185)
- GET /api/v1/project-handovers/options/templates/{template_id}/scope · **delivery_template_scope** · API-af9edd04db37 · [backend/app/modules/project_handovers/routes.py:199](../../../../backend/app/modules/project_handovers/routes.py#L199)
- GET /api/v1/project-handovers/options/warranty-terms · **delivery_warranty_terms** · API-36300f97049e · [backend/app/modules/project_handovers/routes.py:81](../../../../backend/app/modules/project_handovers/routes.py#L81)
- POST /api/v1/project-handovers/project-managers · **create_project_manager** · API-6f70a41e5507 · [backend/app/modules/project_handovers/routes.py:409](../../../../backend/app/modules/project_handovers/routes.py#L409)
- GET /api/v1/project-handovers/project-managers/options · **list_project_managers** · API-ccdc4515b702 · [backend/app/modules/project_handovers/routes.py:404](../../../../backend/app/modules/project_handovers/routes.py#L404)
- DELETE /api/v1/project-handovers/{handover_id} · **delete_handover** · API-419fa12e82a1 · [backend/app/modules/project_handovers/routes.py:595](../../../../backend/app/modules/project_handovers/routes.py#L595)
- GET /api/v1/project-handovers/{handover_id} · **get_handover** · API-d34f9d6ae730 · [backend/app/modules/project_handovers/routes.py:637](../../../../backend/app/modules/project_handovers/routes.py#L637)
- PATCH /api/v1/project-handovers/{handover_id} · **update_handover** · API-163c63b3ea3b · [backend/app/modules/project_handovers/routes.py:457](../../../../backend/app/modules/project_handovers/routes.py#L457)
- POST /api/v1/project-handovers/{handover_id}/comments · **comment** · API-6e4fc008db3d · [backend/app/modules/project_handovers/routes.py:645](../../../../backend/app/modules/project_handovers/routes.py#L645)
- POST /api/v1/project-handovers/{handover_id}/documents · **upload_doc** · API-2ed597296a36 · [backend/app/modules/project_handovers/routes.py:652](../../../../backend/app/modules/project_handovers/routes.py#L652)
- GET /api/v1/project-handovers/{handover_id}/documents/{document_id}/download · **download_doc** · API-e0aa03d37b2e · [backend/app/modules/project_handovers/routes.py:659](../../../../backend/app/modules/project_handovers/routes.py#L659)
- POST /api/v1/project-handovers/{handover_id}/review · **review_handover** · API-ba1d4e43e308 · [backend/app/modules/project_handovers/routes.py:553](../../../../backend/app/modules/project_handovers/routes.py#L553)

## Data ownership and dependencies

- Tables: DB-project_handovers, DB-project_managers, DB-project_handover_recipients, DB-project_handover_source_templates, DB-project_handover_products, DB-project_handover_pending_points, DB-project_handover_comments, DB-project_handover_documents
- Imports from: MOD-clients, MOD-contracts, MOD-iam, MOD-projects
- Imported by: MOD-dashboards, MOD-imports, MOD-platform, MOD-projects, MOD-reports

## Source index

- [backend/app/modules/project_handovers/__init__.py](../../../../backend/app/modules/project_handovers/__init__.py)
- [backend/app/modules/project_handovers/models.py](../../../../backend/app/modules/project_handovers/models.py)
- [backend/app/modules/project_handovers/routes.py](../../../../backend/app/modules/project_handovers/routes.py)
- [backend/app/modules/project_handovers/schemas.py](../../../../backend/app/modules/project_handovers/schemas.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 22. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: project_handover.client.create, project_handover.client.lookup, project_handover.client_access.create, project_handover.contact.create, project_handover.contract_template.apply, project_handover.delete, project_handover.edit_pending, project_handover.engineer.lookup, project_handover.manage, project_handover.review, project_handover.submit, project_handover.view
- Browser consumers linked by request template: [frontend/src/pages/ProjectHandoversPage.tsx](../../../../frontend/src/pages/ProjectHandoversPage.tsx), [frontend/src/pages/QuickCreateClientDialog.tsx](../../../../frontend/src/pages/QuickCreateClientDialog.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [frontend/src/test/ProjectHandoverList.test.tsx](../../../../frontend/src/test/ProjectHandoverList.test.tsx), [frontend/src/test/ProjectHandoversWizard.test.tsx](../../../../frontend/src/test/ProjectHandoversWizard.test.tsx)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-project_handover_comments | 5 | MOD-project_handovers | [backend/app/modules/project_handovers/models.py:106](../../../../backend/app/modules/project_handovers/models.py#L106) |
| DB-project_handover_documents | 8 | MOD-project_handovers | [backend/app/modules/project_handovers/models.py:114](../../../../backend/app/modules/project_handovers/models.py#L114) |
| DB-project_handover_pending_points | 8 | MOD-dashboards, MOD-project_handovers | [backend/app/modules/project_handovers/models.py:94](../../../../backend/app/modules/project_handovers/models.py#L94) |
| DB-project_handover_products | 10 | MOD-dashboards, MOD-project_handovers, MOD-reports | [backend/app/modules/project_handovers/models.py:80](../../../../backend/app/modules/project_handovers/models.py#L80) |
| DB-project_handover_recipients | 4 | MOD-dashboards, MOD-imports, MOD-project_handovers | [backend/app/modules/project_handovers/models.py:60](../../../../backend/app/modules/project_handovers/models.py#L60) |
| DB-project_handover_source_templates | 4 | MOD-project_handovers | [backend/app/modules/project_handovers/models.py:69](../../../../backend/app/modules/project_handovers/models.py#L69) |
| DB-project_handovers | 22 | MOD-dashboards, MOD-imports, MOD-project_handovers, MOD-projects, MOD-reports | [backend/app/modules/project_handovers/models.py:23](../../../../backend/app/modules/project_handovers/models.py#L23) |
| DB-project_managers | 7 | MOD-project_handovers | [backend/app/modules/project_handovers/models.py:49](../../../../backend/app/modules/project_handovers/models.py#L49) |
