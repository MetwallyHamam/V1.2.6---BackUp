# Home

**MOD-home** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/home/attention · **unified_attention** · API-085cb1e64540 · [backend/app/modules/home/routes.py:158](../../../../backend/app/modules/home/routes.py#L158)
- GET /api/v1/home/attention/preferences · **get_attention_preferences** · API-7bbfd7194160 · [backend/app/modules/home/routes.py:105](../../../../backend/app/modules/home/routes.py#L105)
- PUT /api/v1/home/attention/preferences · **update_attention_preferences** · API-1dcae399d058 · [backend/app/modules/home/routes.py:113](../../../../backend/app/modules/home/routes.py#L113)
- POST /api/v1/home/attention/snooze · **snooze_attention_item** · API-a6b156146bfc · [backend/app/modules/home/routes.py:129](../../../../backend/app/modules/home/routes.py#L129)
- DELETE /api/v1/home/attention/snoozed · **clear_attention_snoozes** · API-86fee4340b24 · [backend/app/modules/home/routes.py:146](../../../../backend/app/modules/home/routes.py#L146)
- GET /api/v1/home/client-hours · **client_hours** · API-0245afde1683 · [backend/app/modules/home/routes.py:377](../../../../backend/app/modules/home/routes.py#L377)
- GET /api/v1/home/snapshot · **operational_snapshot** · API-3a4e23f99c5c · [backend/app/modules/home/routes.py:531](../../../../backend/app/modules/home/routes.py#L531)

## Data ownership and dependencies

- Tables: No mapped table identified.
- Imports from: MOD-clients, MOD-contracts, MOD-entitlements, MOD-iam, MOD-internal_operations, MOD-notifications, MOD-service_checklists, MOD-shifts, MOD-sla, MOD-tickets, MOD-visits
- Imported by: MOD-platform

## Source index

- [backend/app/modules/home/__init__.py](../../../../backend/app/modules/home/__init__.py)
- [backend/app/modules/home/routes.py](../../../../backend/app/modules/home/routes.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 7. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: None extracted. Review router scope and dependency guards.
- Browser consumers linked by request template: [frontend/src/components/AttentionCenter.tsx](../../../../frontend/src/components/AttentionCenter.tsx), [frontend/src/components/ClientHoursWidget.tsx](../../../../frontend/src/components/ClientHoursWidget.tsx), [frontend/src/pages/HomePage.tsx](../../../../frontend/src/pages/HomePage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_operational_home.py](../../../../backend/app/tests/test_operational_home.py), [frontend/src/test/HomeOperationsShiftState.test.ts](../../../../frontend/src/test/HomeOperationsShiftState.test.ts), [frontend/src/test/HomePage.test.tsx](../../../../frontend/src/test/HomePage.test.tsx)
