# Visits

**MOD-visits** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- POST /api/v1/visits/bulk · **create_bulk_visits** · API-f5fc03dc840f · [backend/app/modules/visits/routes.py:1499](../../../../backend/app/modules/visits/routes.py#L1499)
- GET /api/v1/visits/entitlements · **list_entitlements** · API-090eecd7bf03 · [backend/app/modules/visits/routes.py:640](../../../../backend/app/modules/visits/routes.py#L640)
- POST /api/v1/visits/entitlements · **create_entitlement** · API-f30bdba42584 · [backend/app/modules/visits/routes.py:606](../../../../backend/app/modules/visits/routes.py#L606)
- POST /api/v1/visits/entitlements/bulk · **create_entitlements_bulk** · API-da97c1004d55 · [backend/app/modules/visits/routes.py:618](../../../../backend/app/modules/visits/routes.py#L618)
- GET /api/v1/visits/entitlements/{entitlement_id} · **read_entitlement** · API-1390b59e5ecd · [backend/app/modules/visits/routes.py:662](../../../../backend/app/modules/visits/routes.py#L662)
- POST /api/v1/visits/entitlements/{entitlement_id}/generate · **generate_occurrences** · API-7c1ad2479f87 · [backend/app/modules/visits/routes.py:730](../../../../backend/app/modules/visits/routes.py#L730)
- POST /api/v1/visits/entitlements/{entitlement_id}/ledger · **add_ledger_entry** · API-35f6a2fcd370 · [backend/app/modules/visits/routes.py:674](../../../../backend/app/modules/visits/routes.py#L674)
- GET /api/v1/visits/entitlements/{entitlement_id}/occurrences · **list_occurrences** · API-d29b29c3f8f6 · [backend/app/modules/visits/routes.py:807](../../../../backend/app/modules/visits/routes.py#L807)
- GET /api/v1/visits/entitlements/{entitlement_id}/summary · **entitlement_summary** · API-104751c48a37 · [backend/app/modules/visits/routes.py:1160](../../../../backend/app/modules/visits/routes.py#L1160)
- POST /api/v1/visits/field-request · **create_self_field_visit** · API-556aafab4555 · [backend/app/modules/visits/routes.py:133](../../../../backend/app/modules/visits/routes.py#L133)
- GET /api/v1/visits/field-request/clients · **field_visit_clients** · API-3f147cd8f3f0 · [backend/app/modules/visits/routes.py:111](../../../../backend/app/modules/visits/routes.py#L111)
- GET /api/v1/visits/field-request/mine · **my_field_visits** · API-3f137dfebe03 · [backend/app/modules/visits/routes.py:236](../../../../backend/app/modules/visits/routes.py#L236)
- GET /api/v1/visits/generation-exceptions · **list_generation_exceptions** · API-f965334a8404 · [backend/app/modules/visits/routes.py:1172](../../../../backend/app/modules/visits/routes.py#L1172)
- POST /api/v1/visits/occurrences/{occurrence_id}/cancel · **cancel_occurrence** · API-c4179abfcfb5 · [backend/app/modules/visits/routes.py:1013](../../../../backend/app/modules/visits/routes.py#L1013)
- POST /api/v1/visits/occurrences/{occurrence_id}/complete · **complete_occurrence** · API-2f45cda47e8f · [backend/app/modules/visits/routes.py:824](../../../../backend/app/modules/visits/routes.py#L824)
- GET /api/v1/visits/occurrences/{occurrence_id}/documents · **list_visit_documents** · API-b6f5c73fc5c1 · [backend/app/modules/visits/routes.py:1058](../../../../backend/app/modules/visits/routes.py#L1058)
- POST /api/v1/visits/occurrences/{occurrence_id}/documents · **upload_visit_document** · API-3f171025eabb · [backend/app/modules/visits/routes.py:1075](../../../../backend/app/modules/visits/routes.py#L1075)
- GET /api/v1/visits/occurrences/{occurrence_id}/documents/{document_id}/download · **download_visit_document** · API-c7ff63e349b8 · [backend/app/modules/visits/routes.py:1136](../../../../backend/app/modules/visits/routes.py#L1136)
- POST /api/v1/visits/occurrences/{occurrence_id}/reopen · **reopen_occurrence** · API-249e6d2105b6 · [backend/app/modules/visits/routes.py:923](../../../../backend/app/modules/visits/routes.py#L923)
- POST /api/v1/visits/occurrences/{occurrence_id}/schedule · **schedule_occurrence** · API-623efeec9c5c · [backend/app/modules/visits/routes.py:1301](../../../../backend/app/modules/visits/routes.py#L1301)
- POST /api/v1/visits/occurrences/{occurrence_id}/start · **start_occurrence** · API-67e5d8f60dd1 · [backend/app/modules/visits/routes.py:977](../../../../backend/app/modules/visits/routes.py#L977)
- GET /api/v1/visits/planner · **visit_planner** · API-8e8e3fd9795e · [backend/app/modules/visits/routes.py:1648](../../../../backend/app/modules/visits/routes.py#L1648)
- GET /api/v1/visits/planner/engineers · **visit_planner_engineers** · API-a368c095d192 · [backend/app/modules/visits/routes.py:97](../../../../backend/app/modules/visits/routes.py#L97)
- GET /api/v1/visits/planner/workload · **planner_workload** · API-f288ee828dbf · [backend/app/modules/visits/routes.py:1820](../../../../backend/app/modules/visits/routes.py#L1820)
- GET /api/v1/visits/summary-cards · **visit_summary_cards** · API-7d3a1cc926ad · [backend/app/modules/visits/routes.py:1755](../../../../backend/app/modules/visits/routes.py#L1755)
- GET /api/v1/visits/types · **list_visit_types** · API-b7f39f1ed55f · [backend/app/modules/visits/routes.py:446](../../../../backend/app/modules/visits/routes.py#L446)
- POST /api/v1/visits/types · **create_visit_type** · API-b75bdbd01061 · [backend/app/modules/visits/routes.py:475](../../../../backend/app/modules/visits/routes.py#L475)
- PUT /api/v1/visits/types/{visit_type_id} · **update_visit_type** · API-87f63f8096d1 · [backend/app/modules/visits/routes.py:499](../../../../backend/app/modules/visits/routes.py#L499)

## Data ownership and dependencies

- Tables: DB-visit_types, DB-client_visit_entitlements, DB-visit_entitlement_ledger_entries, DB-client_visit_occurrences, DB-visit_generation_exceptions, DB-client_visit_assignments, DB-visit_completion_evidence, DB-visit_documents
- Imports from: MOD-clients, MOD-contracts, MOD-iam, MOD-internal_operations, MOD-notifications, MOD-shifts, MOD-tickets
- Imported by: MOD-clients, MOD-contracts, MOD-home, MOD-iam, MOD-internal_operations, MOD-platform, MOD-reports, MOD-shifts, MOD-work_assignments

## Source index

- [backend/app/modules/visits/__init__.py](../../../../backend/app/modules/visits/__init__.py)
- [backend/app/modules/visits/attachments.py](../../../../backend/app/modules/visits/attachments.py)
- [backend/app/modules/visits/models.py](../../../../backend/app/modules/visits/models.py)
- [backend/app/modules/visits/routes.py](../../../../backend/app/modules/visits/routes.py)
- [backend/app/modules/visits/schemas.py](../../../../backend/app/modules/visits/schemas.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 28. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: visit.assign, visit.document.download, visit.entitlement.manage, visit.entitlement.view, visit.field.create.self, visit.occurrence.complete, visit.occurrence.generate, visit.schedule
- Browser consumers linked by request template: [frontend/src/components/QuickActions.tsx](../../../../frontend/src/components/QuickActions.tsx), [frontend/src/pages/ContractTemplatesPage.tsx](../../../../frontend/src/pages/ContractTemplatesPage.tsx), [frontend/src/pages/ContractVisitsPanel.tsx](../../../../frontend/src/pages/ContractVisitsPanel.tsx), [frontend/src/pages/MyFieldVisitsPage.tsx](../../../../frontend/src/pages/MyFieldVisitsPage.tsx), [frontend/src/pages/MyWorkspacePage.tsx](../../../../frontend/src/pages/MyWorkspacePage.tsx), [frontend/src/pages/SchedulingOverviewPage.tsx](../../../../frontend/src/pages/SchedulingOverviewPage.tsx), [frontend/src/pages/ShiftsPage.tsx](../../../../frontend/src/pages/ShiftsPage.tsx), [frontend/src/pages/VisitBulkPanel.tsx](../../../../frontend/src/pages/VisitBulkPanel.tsx), [frontend/src/pages/VisitOperationsPage.tsx](../../../../frontend/src/pages/VisitOperationsPage.tsx), [frontend/src/pages/VisitPlannerPanel.tsx](../../../../frontend/src/pages/VisitPlannerPanel.tsx), [frontend/src/pages/VisitTypesPanel.tsx](../../../../frontend/src/pages/VisitTypesPanel.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_visit_entitlements.py](../../../../backend/app/tests/test_visit_entitlements.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-client_visit_assignments | 14 | MOD-home, MOD-internal_operations, MOD-reports, MOD-shifts, MOD-visits | [backend/app/modules/visits/models.py:122](../../../../backend/app/modules/visits/models.py#L122) |
| DB-client_visit_entitlements | 20 | MOD-contracts, MOD-internal_operations, MOD-reports, MOD-visits | [backend/app/modules/visits/models.py:30](../../../../backend/app/modules/visits/models.py#L30) |
| DB-client_visit_occurrences | 34 | MOD-clients, MOD-contracts, MOD-home, MOD-internal_operations, MOD-reports, MOD-visits, MOD-work_assignments | [backend/app/modules/visits/models.py:71](../../../../backend/app/modules/visits/models.py#L71) |
| DB-visit_completion_evidence | 14 | MOD-visits | [backend/app/modules/visits/models.py:144](../../../../backend/app/modules/visits/models.py#L144) |
| DB-visit_documents | 13 | MOD-visits | [backend/app/modules/visits/models.py:163](../../../../backend/app/modules/visits/models.py#L163) |
| DB-visit_entitlement_ledger_entries | 11 | MOD-contracts, MOD-internal_operations, MOD-reports, MOD-visits | [backend/app/modules/visits/models.py:55](../../../../backend/app/modules/visits/models.py#L55) |
| DB-visit_generation_exceptions | 7 | MOD-reports, MOD-visits | [backend/app/modules/visits/models.py:110](../../../../backend/app/modules/visits/models.py#L110) |
| DB-visit_types | 5 | MOD-contracts, MOD-iam, MOD-internal_operations, MOD-visits | [backend/app/modules/visits/models.py:21](../../../../backend/app/modules/visits/models.py#L21) |
