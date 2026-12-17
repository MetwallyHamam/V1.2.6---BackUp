# Escalations

**MOD-escalations** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

No endpoint binding established. Inspect the source references and incoming dependencies.

## Data ownership and dependencies

- Tables: DB-escalation_rules, DB-escalation_events, DB-escalation_work_items
- Imports from: MOD-clients, MOD-configuration, MOD-contracts, MOD-iam, MOD-notifications, MOD-outlook_email, MOD-tickets, MOD-uat
- Imported by: MOD-configuration, MOD-dashboards, MOD-iam, MOD-notifications, MOD-platform, MOD-tickets

## Source index

- [backend/app/modules/escalations/__init__.py](../../../../backend/app/modules/escalations/__init__.py)
- [backend/app/modules/escalations/models.py](../../../../backend/app/modules/escalations/models.py)
- [backend/app/modules/escalations/scheduler.py](../../../../backend/app/modules/escalations/scheduler.py)
- [backend/app/modules/escalations/service.py](../../../../backend/app/modules/escalations/service.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 0. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: None extracted. Review router scope and dependency guards.
- Browser consumers linked by request template: No direct inline match. Wrapper and external consumers remain possible.
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_escalations.py](../../../../backend/app/tests/test_escalations.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-escalation_events | 6 | MOD-dashboards, MOD-escalations, MOD-tickets | [backend/app/modules/escalations/models.py:43](../../../../backend/app/modules/escalations/models.py#L43) |
| DB-escalation_rules | 13 | MOD-escalations, MOD-iam, MOD-notifications | [backend/app/modules/escalations/models.py:26](../../../../backend/app/modules/escalations/models.py#L26) |
| DB-escalation_work_items | 12 | MOD-configuration, MOD-escalations | [backend/app/modules/escalations/models.py:57](../../../../backend/app/modules/escalations/models.py#L57) |
