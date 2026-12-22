# Audit coverage report

Inventory batch completed, detailed engineering assessment in progress. The structural scanner read **2,634 files** across included source and technical documentation and excluded **50 enumerated items**. The eligible corpus after these exclusions has 100% structural scan coverage. Deep review recorded selected references in **23 files**. This is not a claim of complete behavioral or line-by-line review. The backend count covers 43 module directories. Some existing discovery docs represent different conceptual boundaries, including platform and sidecars.

Whole trees excluded before enumeration include Git metadata, dependency installations, generated deployment output, build/rehearsal evidence, logs, database files, backups, uploaded data, and external release binaries. Enumerated exclusions include assets, vendor or generated files, unsupported formats, sensitive directories and unreadable files. Existing technical documentation was indexed by title and sampled substantively, including discovery summary, deployment notes and release context. Historical workbook, binary and generated exports were not read.

| Directory or module | Discovered eligible text | Structural review | Selected evidence files | Enumerated exclusions | Findings | Review status and remaining investigation |
|---|---|---|---|---|---|---|
| .github | 1 | 1 | 1 | 0 | 0 | Sampled; complete branch and permission traces |
| Start | 29 | 29 | 0 | 1 | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend | 50 | 50 | 1 | 6 | 0 | Sampled; complete branch and permission traces |
| backend/alembic/env.py | 1 | 1 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/alembic/versions | 324 | 324 | 1 | See inventory | 1 | Sampled; complete branch and permission traces |
| backend/app/__init__.py | 1 | 1 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/api | 2 | 2 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/core | 5 | 5 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/db | 4 | 4 | 1 | See inventory | 0 | Sampled; complete branch and permission traces |
| backend/app/main.py | 1 | 1 | 1 | See inventory | 2 | Sampled; complete branch and permission traces |
| backend/app/modules/audit | 2 | 2 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/client_portal | 3 | 3 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/clients | 9 | 9 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/complaints | 3 | 3 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/configuration | 8 | 8 | 2 | See inventory | 2 | Sampled; complete branch and permission traces |
| backend/app/modules/contacts | 1 | 1 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/contracts | 10 | 10 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/customer_structure | 4 | 4 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/customer_success | 2 | 2 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/dashboards | 6 | 6 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/entitlements | 7 | 7 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/escalations | 4 | 4 | 1 | See inventory | 0 | Sampled; complete branch and permission traces |
| backend/app/modules/finance | 4 | 4 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/home | 2 | 2 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/iam | 10 | 10 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/imports | 5 | 5 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/integrations | 13 | 13 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/internal_operations | 7 | 7 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/knowledge_base | 3 | 3 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/kpis | 5 | 5 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/local_ai | 4 | 4 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/maintenance | 6 | 6 | 1 | See inventory | 0 | Sampled; complete branch and permission traces |
| backend/app/modules/news | 3 | 3 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/notifications | 11 | 11 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/onboarding | 3 | 3 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/outlook_email | 7 | 7 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/personal_notes | 4 | 4 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/personal_todos | 5 | 5 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/pre_tickets | 4 | 4 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/project_handovers | 4 | 4 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/projects | 19 | 19 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/reports | 9 | 9 | 1 | See inventory | 1 | Sampled; complete branch and permission traces |
| backend/app/modules/service_checklists | 6 | 6 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/service_management | 6 | 6 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/shifts | 8 | 8 | 2 | See inventory | 0 | Sampled; complete branch and permission traces |
| backend/app/modules/sla | 2 | 2 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/ticket_flags | 4 | 4 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/ticket_reports | 3 | 3 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/tickets | 13 | 13 | 1 | See inventory | 1 | Sampled; complete branch and permission traces |
| backend/app/modules/uat | 13 | 13 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/users | 1 | 1 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/visits | 5 | 5 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/modules/work_assignments | 5 | 5 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| backend/app/tests | 116 | 116 | 1 | See inventory | 1 | Sampled; complete branch and permission traces |
| deploy | 710 | 710 | 1 | 16 | 0 | Sampled; complete branch and permission traces |
| docs | 691 | 691 | 2 | 10 | 1 | Sampled; complete branch and permission traces |
| frontend | 12 | 12 | 2 | 13 | 0 | Sampled; complete branch and permission traces |
| frontend/src/App.tsx | 1 | 1 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| frontend/src/api | 3 | 3 | 1 | See inventory | 1 | Sampled; complete branch and permission traces |
| frontend/src/auth | 8 | 8 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| frontend/src/components | 58 | 58 | 1 | See inventory | 1 | Sampled; complete branch and permission traces |
| frontend/src/docs | 1 | 1 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| frontend/src/i18n | 3 | 3 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| frontend/src/layouts | 1 | 1 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| frontend/src/locales | 2 | 2 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| frontend/src/main.tsx | 1 | 1 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| frontend/src/pages | 180 | 180 | 2 | See inventory | 2 | Sampled; complete branch and permission traces |
| frontend/src/queryClient.ts | 1 | 1 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| frontend/src/routes | 3 | 3 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| frontend/src/stylis.d.ts | 1 | 1 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| frontend/src/test | 95 | 95 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| frontend/src/theme | 2 | 2 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| frontend/src/types | 1 | 1 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| frontend/src/utils | 13 | 13 | 0 | See inventory | 0 | Inventory only; inspect runtime entry points and representative behavior |
| operations | 1 | 1 | 0 | 0 | 0 | Inventory only; inspect runtime entry points and representative behavior |
| root | 15 | 15 | 0 | 0 | 0 | Inventory only; inspect runtime entry points and representative behavior |
| scripts | 44 | 44 | 0 | 3 | 0 | Inventory only; inspect runtime entry points and representative behavior |

## Resume checklist

1. Tickets, IAM, configuration and client boundaries. Close actor/permission/tenant matrices and compare application paths.
2. Contracts, finance, SLA, entitlements and customer success. Verify effective dates, approval legal states, and transactional outcomes with fixtures.
3. Shifts, operations, visits, project delivery, checklists, UAT and work assignments. Validate transitions, collision checks and concurrency.
4. Integrations, mail, portal, reporting, imports, notifications, remaining modules and engineering tooling. Record consumers, retries, object scope and rollback.
5. Read the remaining technical documents substantively by domain and compare claims against verified entry points. Record exclusions by owner.
6. With separate approval, collect runtime baselines, effective headers, production-shaped SQL plans, package versions and recovery timings. No database or production access was used for the audit batch.

The [source inventory](source-inventory.json) records paths and evidence types. [Detailed evidence files](#sampled-evidence-files) show where the next reviewer can resume.

## Sampled evidence files

- [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)
- [`backend/alembic/versions/0324_shift_type_icons.py`](../../backend/alembic/versions/0324_shift_type_icons.py)
- [`backend/app/db/session.py`](../../backend/app/db/session.py)
- [`backend/app/main.py`](../../backend/app/main.py)
- [`backend/app/modules/configuration/service.py`](../../backend/app/modules/configuration/service.py)
- [`backend/app/modules/configuration/ticket_form.py`](../../backend/app/modules/configuration/ticket_form.py)
- [`backend/app/modules/escalations/scheduler.py`](../../backend/app/modules/escalations/scheduler.py)
- [`backend/app/modules/maintenance/service.py`](../../backend/app/modules/maintenance/service.py)
- [`backend/app/modules/reports/client_ticket_activity.py`](../../backend/app/modules/reports/client_ticket_activity.py)
- [`backend/app/modules/shifts/generator.py`](../../backend/app/modules/shifts/generator.py)
- [`backend/app/modules/shifts/schemas.py`](../../backend/app/modules/shifts/schemas.py)
- [`backend/app/modules/tickets/routes.py`](../../backend/app/modules/tickets/routes.py)
- [`backend/app/tests/conftest.py`](../../backend/app/tests/conftest.py)
- [`backend/pyproject.toml`](../../backend/pyproject.toml)
- [`deploy/mihub/frontend/web.config`](../../deploy/mihub/frontend/web.config)
- [`docs/IIS_RELEASE_PROCESS.md`](../../docs/IIS_RELEASE_PROCESS.md)
- [`docs/engineering/discovery/summary_counts.json`](../../docs/engineering/discovery/summary_counts.json)
- [`frontend/package.json`](../../frontend/package.json)
- [`frontend/src/api/client.ts`](../../frontend/src/api/client.ts)
- [`frontend/src/components/HomeOperations.tsx`](../../frontend/src/components/HomeOperations.tsx)
- [`frontend/src/pages/CreateTicketPage.tsx`](../../frontend/src/pages/CreateTicketPage.tsx)
- [`frontend/src/pages/WeeklyPlannerDialog.tsx`](../../frontend/src/pages/WeeklyPlannerDialog.tsx)
- [`frontend/vite.config.ts`](../../frontend/vite.config.ts)
