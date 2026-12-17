# Kpis

**MOD-kpis** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/kpis/batches · **list_batches** · API-17b27b3e6d09 · [backend/app/modules/kpis/routes.py:389](../../../../backend/app/modules/kpis/routes.py#L389)
- POST /api/v1/kpis/batches/submit · **submit_batch** · API-25d6b53c8114 · [backend/app/modules/kpis/routes.py:397](../../../../backend/app/modules/kpis/routes.py#L397)
- GET /api/v1/kpis/comparisons · **comparisons** · API-e513ef3865d9 · [backend/app/modules/kpis/routes.py:450](../../../../backend/app/modules/kpis/routes.py#L450)
- GET /api/v1/kpis/comparisons.xlsx · **export_comparison** · API-6237334eb393 · [backend/app/modules/kpis/routes.py:736](../../../../backend/app/modules/kpis/routes.py#L736)
- GET /api/v1/kpis/cutoff · **get_cutoff** · API-9e107979ddd2 · [backend/app/modules/kpis/routes.py:196](../../../../backend/app/modules/kpis/routes.py#L196)
- PUT /api/v1/kpis/cutoff · **update_cutoff** · API-cac23aee7101 · [backend/app/modules/kpis/routes.py:202](../../../../backend/app/modules/kpis/routes.py#L202)
- GET /api/v1/kpis/employees · **employees** · API-36a5b0278d1e · [backend/app/modules/kpis/routes.py:184](../../../../backend/app/modules/kpis/routes.py#L184)
- GET /api/v1/kpis/finalized-reports.zip · **export_finalized_reports** · API-afb4d662b8b7 · [backend/app/modules/kpis/routes.py:656](../../../../backend/app/modules/kpis/routes.py#L656)
- GET /api/v1/kpis/reports.xlsx · **export_reports** · API-1c287d34f7fc · [backend/app/modules/kpis/routes.py:624](../../../../backend/app/modules/kpis/routes.py#L624)
- GET /api/v1/kpis/reviews · **reviews** · API-8869d7b50bc5 · [backend/app/modules/kpis/routes.py:230](../../../../backend/app/modules/kpis/routes.py#L230)
- POST /api/v1/kpis/reviews/generate · **generate** · API-71ffaf660d15 · [backend/app/modules/kpis/routes.py:219](../../../../backend/app/modules/kpis/routes.py#L219)
- GET /api/v1/kpis/reviews/submitted · **submitted_reviews** · API-478ec6442ef2 · [backend/app/modules/kpis/routes.py:340](../../../../backend/app/modules/kpis/routes.py#L340)
- DELETE /api/v1/kpis/reviews/{review_id} · **delete_draft_review** · API-594e216ca6bd · [backend/app/modules/kpis/routes.py:307](../../../../backend/app/modules/kpis/routes.py#L307)
- PATCH /api/v1/kpis/reviews/{review_id} · **update_review** · API-e5c221fa73b1 · [backend/app/modules/kpis/routes.py:246](../../../../backend/app/modules/kpis/routes.py#L246)
- POST /api/v1/kpis/reviews/{review_id}/hr-viewed · **acknowledge_hr_view** · API-6f68736716a1 · [backend/app/modules/kpis/routes.py:349](../../../../backend/app/modules/kpis/routes.py#L349)
- POST /api/v1/kpis/reviews/{review_id}/reopen · **reopen_review** · API-66aed2a454ce · [backend/app/modules/kpis/routes.py:366](../../../../backend/app/modules/kpis/routes.py#L366)
- GET /api/v1/kpis/reviews/{review_id}/report.xlsx · **export_submission** · API-39ec2eb9b83b · [backend/app/modules/kpis/routes.py:638](../../../../backend/app/modules/kpis/routes.py#L638)
- GET /api/v1/kpis/templates · **templates** · API-4a02f90286ae · [backend/app/modules/kpis/routes.py:178](../../../../backend/app/modules/kpis/routes.py#L178)

## Data ownership and dependencies

- Tables: DB-kpi_templates, DB-kpi_reviews, DB-kpi_review_revisions, DB-kpi_submission_batches, DB-kpi_submission_batch_items
- Imports from: MOD-clients, MOD-configuration, MOD-contracts, MOD-dashboards, MOD-iam, MOD-internal_operations, MOD-knowledge_base, MOD-notifications, MOD-tickets, MOD-work_assignments
- Imported by: MOD-dashboards, MOD-platform

## Source index

- [backend/app/modules/kpis/__init__.py](../../../../backend/app/modules/kpis/__init__.py)
- [backend/app/modules/kpis/models.py](../../../../backend/app/modules/kpis/models.py)
- [backend/app/modules/kpis/routes.py](../../../../backend/app/modules/kpis/routes.py)
- [backend/app/modules/kpis/schemas.py](../../../../backend/app/modules/kpis/schemas.py)
- [backend/app/modules/kpis/service.py](../../../../backend/app/modules/kpis/service.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 18. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: None extracted. Review router scope and dependency guards.
- Browser consumers linked by request template: [frontend/src/pages/KpiReviewsPage.tsx](../../../../frontend/src/pages/KpiReviewsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_kpis.py](../../../../backend/app/tests/test_kpis.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-kpi_review_revisions | 12 | MOD-kpis | [backend/app/modules/kpis/models.py:69](../../../../backend/app/modules/kpis/models.py#L69) |
| DB-kpi_reviews | 25 | MOD-dashboards, MOD-kpis | [backend/app/modules/kpis/models.py:36](../../../../backend/app/modules/kpis/models.py#L36) |
| DB-kpi_submission_batch_items | 4 | MOD-kpis | [backend/app/modules/kpis/models.py:104](../../../../backend/app/modules/kpis/models.py#L104) |
| DB-kpi_submission_batches | 10 | MOD-kpis | [backend/app/modules/kpis/models.py:89](../../../../backend/app/modules/kpis/models.py#L89) |
| DB-kpi_templates | 9 | MOD-kpis | [backend/app/modules/kpis/models.py:22](../../../../backend/app/modules/kpis/models.py#L22) |
