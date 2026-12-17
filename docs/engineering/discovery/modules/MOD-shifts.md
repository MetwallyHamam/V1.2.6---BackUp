# Shifts

**MOD-shifts** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/assignment-rotations · **list_assignment_rotations** · API-b3175cb4d5d5 · [backend/app/modules/shifts/routes.py:342](../../../../backend/app/modules/shifts/routes.py#L342)
- POST /api/v1/assignment-rotations · **create_assignment_rotation** · API-8d10e0b15533 · [backend/app/modules/shifts/routes.py:347](../../../../backend/app/modules/shifts/routes.py#L347)
- DELETE /api/v1/assignment-rotations/{rotation_id} · **delete_assignment_rotation** · API-0eb62db9e10b · [backend/app/modules/shifts/routes.py:365](../../../../backend/app/modules/shifts/routes.py#L365)
- PUT /api/v1/assignment-rotations/{rotation_id} · **update_assignment_rotation** · API-dc4a104e283b · [backend/app/modules/shifts/routes.py:355](../../../../backend/app/modules/shifts/routes.py#L355)
- GET /api/v1/schedule-recipes · **list_schedule_recipes** · API-0d3c2d17af7d · [backend/app/modules/shifts/routes.py:389](../../../../backend/app/modules/shifts/routes.py#L389)
- POST /api/v1/schedule-recipes · **create_schedule_recipe** · API-43695ac36a13 · [backend/app/modules/shifts/routes.py:394](../../../../backend/app/modules/shifts/routes.py#L394)
- DELETE /api/v1/schedule-recipes/{recipe_id} · **delete_schedule_recipe** · API-8f866fc53846 · [backend/app/modules/shifts/routes.py:411](../../../../backend/app/modules/shifts/routes.py#L411)
- PUT /api/v1/schedule-recipes/{recipe_id} · **update_schedule_recipe** · API-cf9fb7b558b2 · [backend/app/modules/shifts/routes.py:402](../../../../backend/app/modules/shifts/routes.py#L402)
- GET /api/v1/scheduling/availability · **get_scheduling_availability** · API-6dd528c3fa21 · [backend/app/modules/shifts/routes.py:89](../../../../backend/app/modules/shifts/routes.py#L89)
- GET /api/v1/scheduling/workload · **get_scheduling_workload** · API-2bc8e01a5a7b · [backend/app/modules/shifts/routes.py:95](../../../../backend/app/modules/shifts/routes.py#L95)
- GET /api/v1/shift-calendar · **shift_calendar** · API-faf30b2bfc4c · [backend/app/modules/shifts/routes.py:846](../../../../backend/app/modules/shifts/routes.py#L846)
- GET /api/v1/shift-coverage-slots · **list_shift_coverage_slots** · API-3900b3c2dcc4 · [backend/app/modules/shifts/routes.py:232](../../../../backend/app/modules/shifts/routes.py#L232)
- POST /api/v1/shift-coverage-slots · **create_shift_coverage_slot** · API-ea7ec13f1244 · [backend/app/modules/shifts/routes.py:250](../../../../backend/app/modules/shifts/routes.py#L250)
- POST /api/v1/shift-coverage-slots/bulk-delete · **bulk_delete_shift_coverage_slots** · API-ce9ff8e67745 · [backend/app/modules/shifts/routes.py:288](../../../../backend/app/modules/shifts/routes.py#L288)
- DELETE /api/v1/shift-coverage-slots/{slot_id} · **delete_shift_coverage_slot** · API-58c2af781571 · [backend/app/modules/shifts/routes.py:280](../../../../backend/app/modules/shifts/routes.py#L280)
- PATCH /api/v1/shift-coverage-slots/{slot_id} · **update_shift_coverage_slot** · API-5060436ce57c · [backend/app/modules/shifts/routes.py:270](../../../../backend/app/modules/shifts/routes.py#L270)
- GET /api/v1/shift-coverage-summary · **shift_coverage_summary** · API-63386eefead0 · [backend/app/modules/shifts/routes.py:316](../../../../backend/app/modules/shifts/routes.py#L316)
- GET /api/v1/shift-eligibilities · **list_shift_eligibilities** · API-8d33c0db46b8 · [backend/app/modules/shifts/routes.py:453](../../../../backend/app/modules/shifts/routes.py#L453)
- PUT /api/v1/shift-eligibilities · **save_shift_eligibilities** · API-92ca4f6fde6d · [backend/app/modules/shifts/routes.py:470](../../../../backend/app/modules/shifts/routes.py#L470)
- GET /api/v1/shift-employees · **shift_employees** · API-eb676c62a2bb · [backend/app/modules/shifts/routes.py:890](../../../../backend/app/modules/shifts/routes.py#L890)
- GET /api/v1/shift-patterns · **list_shift_patterns** · API-5b48addce783 · [backend/app/modules/shifts/routes.py:561](../../../../backend/app/modules/shifts/routes.py#L561)
- POST /api/v1/shift-patterns · **create_shift_pattern** · API-952804eeb684 · [backend/app/modules/shifts/routes.py:571](../../../../backend/app/modules/shifts/routes.py#L571)
- DELETE /api/v1/shift-patterns/{pattern_id} · **delete_shift_pattern** · API-ad54a6692630 · [backend/app/modules/shifts/routes.py:592](../../../../backend/app/modules/shifts/routes.py#L592)
- PATCH /api/v1/shift-patterns/{pattern_id} · **update_shift_pattern** · API-7725608a2135 · [backend/app/modules/shifts/routes.py:603](../../../../backend/app/modules/shifts/routes.py#L603)
- POST /api/v1/shift-patterns/{pattern_id}/apply · **apply_shift_pattern** · API-6fbeeb5aa9e9 · [backend/app/modules/shifts/routes.py:659](../../../../backend/app/modules/shifts/routes.py#L659)
- POST /api/v1/shift-patterns/{pattern_id}/apply-month · **apply_shift_pattern** · API-ca2af76d466c · [backend/app/modules/shifts/routes.py:660](../../../../backend/app/modules/shifts/routes.py#L660)
- GET /api/v1/shift-roster-templates · **list_shift_rosters** · API-e2263426c305 · [backend/app/modules/shifts/routes.py:740](../../../../backend/app/modules/shifts/routes.py#L740)
- POST /api/v1/shift-roster-templates · **create_shift_roster** · API-6224404d865a · [backend/app/modules/shifts/routes.py:745](../../../../backend/app/modules/shifts/routes.py#L745)
- DELETE /api/v1/shift-roster-templates/{template_id} · **delete_shift_roster** · API-d5fa96951783 · [backend/app/modules/shifts/routes.py:764](../../../../backend/app/modules/shifts/routes.py#L764)
- PATCH /api/v1/shift-roster-templates/{template_id} · **update_shift_roster** · API-906bc51fad8e · [backend/app/modules/shifts/routes.py:753](../../../../backend/app/modules/shifts/routes.py#L753)
- POST /api/v1/shift-roster-templates/{template_id}/apply-month · **apply_shift_roster** · API-7d41d28fc97f · [backend/app/modules/shifts/routes.py:777](../../../../backend/app/modules/shifts/routes.py#L777)
- GET /api/v1/shift-types · **shift_types** · API-f7c3abfcd196 · [backend/app/modules/shifts/routes.py:516](../../../../backend/app/modules/shifts/routes.py#L516)
- POST /api/v1/shift-types · **create_shift_type** · API-1fca55c349c5 · [backend/app/modules/shifts/routes.py:521](../../../../backend/app/modules/shifts/routes.py#L521)
- DELETE /api/v1/shift-types/{shift_type_id} · **delete_shift_type** · API-896df712006e · [backend/app/modules/shifts/routes.py:552](../../../../backend/app/modules/shifts/routes.py#L552)
- PATCH /api/v1/shift-types/{shift_type_id} · **update_shift_type** · API-39082367a786 · [backend/app/modules/shifts/routes.py:538](../../../../backend/app/modules/shifts/routes.py#L538)
- GET /api/v1/shifts · **list_shifts** · API-1b44a6af9df7 · [backend/app/modules/shifts/routes.py:828](../../../../backend/app/modules/shifts/routes.py#L828)
- POST /api/v1/shifts · **create_shift** · API-650eea54579c · [backend/app/modules/shifts/routes.py:907](../../../../backend/app/modules/shifts/routes.py#L907)
- POST /api/v1/shifts/bulk-delete · **bulk_delete_shifts** · API-bcadfd3ef420 · [backend/app/modules/shifts/routes.py:1119](../../../../backend/app/modules/shifts/routes.py#L1119)
- POST /api/v1/shifts/bulk-delete/preview · **preview_bulk_delete_shifts** · API-4bf555b16fe6 · [backend/app/modules/shifts/routes.py:1110](../../../../backend/app/modules/shifts/routes.py#L1110)
- POST /api/v1/shifts/duplicate-week · **duplicate_shift_week** · API-62544a514b54 · [backend/app/modules/shifts/routes.py:1088](../../../../backend/app/modules/shifts/routes.py#L1088)
- POST /api/v1/shifts/duplicate-week/preview · **preview_duplicate_shift_week** · API-5402054558ef · [backend/app/modules/shifts/routes.py:1080](../../../../backend/app/modules/shifts/routes.py#L1080)
- POST /api/v1/shifts/generator/apply · **apply_shift_generator** · API-7d0ade40e863 · [backend/app/modules/shifts/routes.py:423](../../../../backend/app/modules/shifts/routes.py#L423)
- POST /api/v1/shifts/generator/preview · **preview_shift_generator** · API-3d0553ec53e1 · [backend/app/modules/shifts/routes.py:418](../../../../backend/app/modules/shifts/routes.py#L418)
- POST /api/v1/shifts/quick · **create_quick_shift** · API-6954b8a5a84e · [backend/app/modules/shifts/routes.py:929](../../../../backend/app/modules/shifts/routes.py#L929)
- GET /api/v1/shifts/quick-context · **quick_shift_context** · API-ec993a88eb79 · [backend/app/modules/shifts/routes.py:1024](../../../../backend/app/modules/shifts/routes.py#L1024)
- DELETE /api/v1/shifts/{shift_id} · **delete_shift** · API-c3b68b811f09 · [backend/app/modules/shifts/routes.py:1175](../../../../backend/app/modules/shifts/routes.py#L1175)
- PATCH /api/v1/shifts/{shift_id} · **update_shift** · API-58527e4aac5e · [backend/app/modules/shifts/routes.py:1136](../../../../backend/app/modules/shifts/routes.py#L1136)
- POST /api/v1/shifts/{shift_id}/status · **update_shift_status** · API-d9bfe45712eb · [backend/app/modules/shifts/routes.py:1158](../../../../backend/app/modules/shifts/routes.py#L1158)

## Data ownership and dependencies

- Tables: DB-shift_types, DB-shift_patterns, DB-shift_roster_templates, DB-shift_roster_rows, DB-shift_roster_row_assignees, DB-employee_shift_eligibilities, DB-shift_coverage_slots, DB-assignment_rotations, DB-assignment_rotation_members, DB-schedule_recipes, DB-schedule_recipe_rows, DB-schedule_generation_batches, DB-shifts, DB-handovers
- Imports from: MOD-clients, MOD-iam, MOD-internal_operations, MOD-notifications, MOD-visits
- Imported by: MOD-dashboards, MOD-home, MOD-iam, MOD-imports, MOD-internal_operations, MOD-platform, MOD-reports, MOD-visits

## Source index

- [backend/app/modules/shifts/__init__.py](../../../../backend/app/modules/shifts/__init__.py)
- [backend/app/modules/shifts/availability.py](../../../../backend/app/modules/shifts/availability.py)
- [backend/app/modules/shifts/copy_week.py](../../../../backend/app/modules/shifts/copy_week.py)
- [backend/app/modules/shifts/generator.py](../../../../backend/app/modules/shifts/generator.py)
- [backend/app/modules/shifts/models.py](../../../../backend/app/modules/shifts/models.py)
- [backend/app/modules/shifts/routes.py](../../../../backend/app/modules/shifts/routes.py)
- [backend/app/modules/shifts/schemas.py](../../../../backend/app/modules/shifts/schemas.py)
- [backend/app/modules/shifts/workload.py](../../../../backend/app/modules/shifts/workload.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 48. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: shift.manage, shift.view
- Browser consumers linked by request template: [frontend/src/components/HomeOperations.tsx](../../../../frontend/src/components/HomeOperations.tsx), [frontend/src/pages/AssignmentRotationsPanel.tsx](../../../../frontend/src/pages/AssignmentRotationsPanel.tsx), [frontend/src/pages/CoverageGapQueue.tsx](../../../../frontend/src/pages/CoverageGapQueue.tsx), [frontend/src/pages/EmployeeShiftEligibilityPanel.tsx](../../../../frontend/src/pages/EmployeeShiftEligibilityPanel.tsx), [frontend/src/pages/MyWorkspacePage.tsx](../../../../frontend/src/pages/MyWorkspacePage.tsx), [frontend/src/pages/QuickShiftDialog.tsx](../../../../frontend/src/pages/QuickShiftDialog.tsx), [frontend/src/pages/ScheduleRecipesPanel.tsx](../../../../frontend/src/pages/ScheduleRecipesPanel.tsx), [frontend/src/pages/SchedulingOverviewPage.tsx](../../../../frontend/src/pages/SchedulingOverviewPage.tsx), [frontend/src/pages/SchedulingWorkloadPage.tsx](../../../../frontend/src/pages/SchedulingWorkloadPage.tsx), [frontend/src/pages/ShiftMastersPanel.tsx](../../../../frontend/src/pages/ShiftMastersPanel.tsx), [frontend/src/pages/ShiftPaintMode.tsx](../../../../frontend/src/pages/ShiftPaintMode.tsx), [frontend/src/pages/ShiftRosterTemplatesPanel.tsx](../../../../frontend/src/pages/ShiftRosterTemplatesPanel.tsx), [frontend/src/pages/ShiftTypesPanel.tsx](../../../../frontend/src/pages/ShiftTypesPanel.tsx), [frontend/src/pages/ShiftsPage.tsx](../../../../frontend/src/pages/ShiftsPage.tsx), [frontend/src/pages/SmartOperationBuilder.tsx](../../../../frontend/src/pages/SmartOperationBuilder.tsx), [frontend/src/pages/SmartScheduleBuilder.tsx](../../../../frontend/src/pages/SmartScheduleBuilder.tsx), [frontend/src/pages/WeeklyPlannerDialog.tsx](../../../../frontend/src/pages/WeeklyPlannerDialog.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_shift_handovers.py](../../../../backend/app/tests/test_shift_handovers.py), [backend/app/tests/test_shifts.py](../../../../backend/app/tests/test_shifts.py), [frontend/src/test/HomeOperationsShiftState.test.ts](../../../../frontend/src/test/HomeOperationsShiftState.test.ts), [frontend/src/test/QuickShiftDialog.test.tsx](../../../../frontend/src/test/QuickShiftDialog.test.tsx), [frontend/src/test/ShiftDateSelection.test.ts](../../../../frontend/src/test/ShiftDateSelection.test.ts)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-assignment_rotation_members | 5 | MOD-internal_operations, MOD-shifts | [backend/app/modules/shifts/models.py:164](../../../../backend/app/modules/shifts/models.py#L164) |
| DB-assignment_rotations | 9 | MOD-internal_operations, MOD-shifts | [backend/app/modules/shifts/models.py:150](../../../../backend/app/modules/shifts/models.py#L150) |
| DB-employee_shift_eligibilities | 7 | MOD-shifts | [backend/app/modules/shifts/models.py:113](../../../../backend/app/modules/shifts/models.py#L113) |
| DB-handovers | 5 | No other model import resolved | [backend/app/modules/shifts/models.py:251](../../../../backend/app/modules/shifts/models.py#L251) |
| DB-schedule_generation_batches | 17 | MOD-internal_operations, MOD-shifts | [backend/app/modules/shifts/models.py:210](../../../../backend/app/modules/shifts/models.py#L210) |
| DB-schedule_recipe_rows | 13 | MOD-shifts | [backend/app/modules/shifts/models.py:193](../../../../backend/app/modules/shifts/models.py#L193) |
| DB-schedule_recipes | 14 | MOD-shifts | [backend/app/modules/shifts/models.py:174](../../../../backend/app/modules/shifts/models.py#L174) |
| DB-shift_coverage_slots | 14 | MOD-shifts | [backend/app/modules/shifts/models.py:128](../../../../backend/app/modules/shifts/models.py#L128) |
| DB-shift_patterns | 14 | MOD-shifts | [backend/app/modules/shifts/models.py:46](../../../../backend/app/modules/shifts/models.py#L46) |
| DB-shift_roster_row_assignees | 3 | MOD-shifts | [backend/app/modules/shifts/models.py:105](../../../../backend/app/modules/shifts/models.py#L105) |
| DB-shift_roster_rows | 11 | MOD-shifts | [backend/app/modules/shifts/models.py:86](../../../../backend/app/modules/shifts/models.py#L86) |
| DB-shift_roster_templates | 8 | MOD-shifts | [backend/app/modules/shifts/models.py:73](../../../../backend/app/modules/shifts/models.py#L73) |
| DB-shift_types | 14 | MOD-dashboards, MOD-iam, MOD-imports, MOD-shifts, MOD-visits | [backend/app/modules/shifts/models.py:24](../../../../backend/app/modules/shifts/models.py#L24) |
| DB-shifts | 15 | MOD-dashboards, MOD-home, MOD-imports, MOD-internal_operations, MOD-reports, MOD-shifts, MOD-visits | [backend/app/modules/shifts/models.py:231](../../../../backend/app/modules/shifts/models.py#L231) |
