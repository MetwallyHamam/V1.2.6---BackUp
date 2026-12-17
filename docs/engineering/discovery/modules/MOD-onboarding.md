# Onboarding

**MOD-onboarding** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/onboarding/approvals · **pending_approvals** · API-6f4cc89b0746 · [backend/app/modules/onboarding/routes.py:896](../../../../backend/app/modules/onboarding/routes.py#L896)
- POST /api/v1/onboarding/assign · **assign** · API-b2c502f24c21 · [backend/app/modules/onboarding/routes.py:1000](../../../../backend/app/modules/onboarding/routes.py#L1000)
- GET /api/v1/onboarding/bundles · **bundles** · API-ba26e219884c · [backend/app/modules/onboarding/routes.py:698](../../../../backend/app/modules/onboarding/routes.py#L698)
- POST /api/v1/onboarding/bundles · **create_bundle** · API-81a774080b5a · [backend/app/modules/onboarding/routes.py:732](../../../../backend/app/modules/onboarding/routes.py#L732)
- DELETE /api/v1/onboarding/bundles/{bundle_id} · **delete_bundle** · API-7b6e28d288f9 · [backend/app/modules/onboarding/routes.py:764](../../../../backend/app/modules/onboarding/routes.py#L764)
- PATCH /api/v1/onboarding/bundles/{bundle_id} · **update_bundle** · API-2e6084b96d06 · [backend/app/modules/onboarding/routes.py:746](../../../../backend/app/modules/onboarding/routes.py#L746)
- GET /api/v1/onboarding/catalogs · **onboarding_catalogs** · API-06afb99e5ddb · [backend/app/modules/onboarding/routes.py:674](../../../../backend/app/modules/onboarding/routes.py#L674)
- GET /api/v1/onboarding/employees · **onboarding_employees** · API-7dd50df85242 · [backend/app/modules/onboarding/routes.py:778](../../../../backend/app/modules/onboarding/routes.py#L778)
- GET /api/v1/onboarding/hierarchy · **hierarchy** · API-90441c131b59 · [backend/app/modules/onboarding/routes.py:568](../../../../backend/app/modules/onboarding/routes.py#L568)
- GET /api/v1/onboarding/material-categories · **material_categories** · API-29a1fdebd4d3 · [backend/app/modules/onboarding/routes.py:381](../../../../backend/app/modules/onboarding/routes.py#L381)
- POST /api/v1/onboarding/material-categories · **create_category** · API-3227c280fab7 · [backend/app/modules/onboarding/routes.py:400](../../../../backend/app/modules/onboarding/routes.py#L400)
- DELETE /api/v1/onboarding/material-categories/{category_id} · **delete_category** · API-89666947c864 · [backend/app/modules/onboarding/routes.py:438](../../../../backend/app/modules/onboarding/routes.py#L438)
- PATCH /api/v1/onboarding/material-categories/{category_id} · **update_category** · API-ee3cbcc74650 · [backend/app/modules/onboarding/routes.py:422](../../../../backend/app/modules/onboarding/routes.py#L422)
- DELETE /api/v1/onboarding/material-resources/{resource_id} · **delete_resource** · API-77d286fdc407 · [backend/app/modules/onboarding/routes.py:555](../../../../backend/app/modules/onboarding/routes.py#L555)
- PATCH /api/v1/onboarding/material-resources/{resource_id} · **update_resource** · API-dd383207b7f1 · [backend/app/modules/onboarding/routes.py:533](../../../../backend/app/modules/onboarding/routes.py#L533)
- GET /api/v1/onboarding/materials · **materials** · API-c9acecda28e8 · [backend/app/modules/onboarding/routes.py:337](../../../../backend/app/modules/onboarding/routes.py#L337)
- POST /api/v1/onboarding/materials · **create_material** · API-b3e653b3ec71 · [backend/app/modules/onboarding/routes.py:453](../../../../backend/app/modules/onboarding/routes.py#L453)
- DELETE /api/v1/onboarding/materials/{material_id} · **delete_material** · API-7b361e86e5e9 · [backend/app/modules/onboarding/routes.py:493](../../../../backend/app/modules/onboarding/routes.py#L493)
- PATCH /api/v1/onboarding/materials/{material_id} · **update_material** · API-c8e76752d056 · [backend/app/modules/onboarding/routes.py:470](../../../../backend/app/modules/onboarding/routes.py#L470)
- POST /api/v1/onboarding/materials/{material_id}/resources · **create_resource** · API-c5c5215f3489 · [backend/app/modules/onboarding/routes.py:507](../../../../backend/app/modules/onboarding/routes.py#L507)
- GET /api/v1/onboarding/me · **my_plan** · API-7b6ba481c459 · [backend/app/modules/onboarding/routes.py:283](../../../../backend/app/modules/onboarding/routes.py#L283)
- GET /api/v1/onboarding/mentor-candidates · **mentor_candidates** · API-71ef683aa9bd · [backend/app/modules/onboarding/routes.py:807](../../../../backend/app/modules/onboarding/routes.py#L807)
- GET /api/v1/onboarding/progress · **onboarding_progress** · API-ac09e9d682c1 · [backend/app/modules/onboarding/routes.py:830](../../../../backend/app/modules/onboarding/routes.py#L830)
- GET /api/v1/onboarding/templates · **templates** · API-8c30cafc2938 · [backend/app/modules/onboarding/routes.py:589](../../../../backend/app/modules/onboarding/routes.py#L589)
- POST /api/v1/onboarding/templates · **create_template** · API-8c3310092c13 · [backend/app/modules/onboarding/routes.py:600](../../../../backend/app/modules/onboarding/routes.py#L600)
- DELETE /api/v1/onboarding/templates/{template_id} · **deactivate_template** · API-8a6a0e65c44e · [backend/app/modules/onboarding/routes.py:632](../../../../backend/app/modules/onboarding/routes.py#L632)
- PATCH /api/v1/onboarding/templates/{template_id} · **update_template** · API-450b22c6e5d0 · [backend/app/modules/onboarding/routes.py:614](../../../../backend/app/modules/onboarding/routes.py#L614)
- PATCH /api/v1/onboarding/{plan_id}/items/{item_id} · **update_item** · API-c3e64ea58e0b · [backend/app/modules/onboarding/routes.py:296](../../../../backend/app/modules/onboarding/routes.py#L296)
- POST /api/v1/onboarding/{plan_id}/items/{item_id}/review · **review_item** · API-50255da9a2f5 · [backend/app/modules/onboarding/routes.py:931](../../../../backend/app/modules/onboarding/routes.py#L931)
- POST /api/v1/onboarding/{plan_id}/replace · **replace_assignment** · API-6c82db29e445 · [backend/app/modules/onboarding/routes.py:1145](../../../../backend/app/modules/onboarding/routes.py#L1145)
- POST /api/v1/onboarding/{plan_id}/unassign · **unassign** · API-c68461a2563d · [backend/app/modules/onboarding/routes.py:967](../../../../backend/app/modules/onboarding/routes.py#L967)

## Data ownership and dependencies

- Tables: DB-onboarding_material_categories, DB-onboarding_materials, DB-onboarding_material_resources, DB-onboarding_templates, DB-onboarding_template_items, DB-user_onboardings, DB-user_onboarding_items, DB-onboarding_task_types, DB-onboarding_completion_types, DB-onboarding_template_bundles, DB-onboarding_template_bundle_items
- Imports from: MOD-iam
- Imported by: MOD-client_portal, MOD-dashboards, MOD-platform

## Source index

- [backend/app/modules/onboarding/__init__.py](../../../../backend/app/modules/onboarding/__init__.py)
- [backend/app/modules/onboarding/models.py](../../../../backend/app/modules/onboarding/models.py)
- [backend/app/modules/onboarding/routes.py](../../../../backend/app/modules/onboarding/routes.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 31. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: onboarding.assign, onboarding.category.manage, onboarding.item.override, onboarding.material.manage, onboarding.progress.view.department, onboarding.progress.view.team, onboarding.template.manage
- Browser consumers linked by request template: [frontend/src/pages/KnowledgePage.tsx](../../../../frontend/src/pages/KnowledgePage.tsx), [frontend/src/pages/OnboardingPage.tsx](../../../../frontend/src/pages/OnboardingPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_contract_templates_onboarding.py](../../../../backend/app/tests/test_contract_templates_onboarding.py), [backend/app/tests/test_onboarding_administration.py](../../../../backend/app/tests/test_onboarding_administration.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-onboarding_completion_types | 3 | No other model import resolved | [backend/app/modules/onboarding/models.py:148](../../../../backend/app/modules/onboarding/models.py#L148) |
| DB-onboarding_material_categories | 6 | No other model import resolved | [backend/app/modules/onboarding/models.py:21](../../../../backend/app/modules/onboarding/models.py#L21) |
| DB-onboarding_material_resources | 7 | MOD-client_portal | [backend/app/modules/onboarding/models.py:46](../../../../backend/app/modules/onboarding/models.py#L46) |
| DB-onboarding_materials | 9 | MOD-client_portal | [backend/app/modules/onboarding/models.py:31](../../../../backend/app/modules/onboarding/models.py#L31) |
| DB-onboarding_task_types | 3 | No other model import resolved | [backend/app/modules/onboarding/models.py:141](../../../../backend/app/modules/onboarding/models.py#L141) |
| DB-onboarding_template_bundle_items | 6 | No other model import resolved | [backend/app/modules/onboarding/models.py:166](../../../../backend/app/modules/onboarding/models.py#L166) |
| DB-onboarding_template_bundles | 7 | No other model import resolved | [backend/app/modules/onboarding/models.py:155](../../../../backend/app/modules/onboarding/models.py#L155) |
| DB-onboarding_template_items | 13 | No other model import resolved | [backend/app/modules/onboarding/models.py:74](../../../../backend/app/modules/onboarding/models.py#L74) |
| DB-onboarding_templates | 9 | No other model import resolved | [backend/app/modules/onboarding/models.py:59](../../../../backend/app/modules/onboarding/models.py#L59) |
| DB-user_onboarding_items | 23 | No other model import resolved | [backend/app/modules/onboarding/models.py:111](../../../../backend/app/modules/onboarding/models.py#L111) |
| DB-user_onboardings | 12 | MOD-dashboards | [backend/app/modules/onboarding/models.py:93](../../../../backend/app/modules/onboarding/models.py#L93) |
