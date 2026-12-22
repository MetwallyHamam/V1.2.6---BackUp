# Code quality assessment

Large source files are review and ownership candidates. Size alone does not establish a bug or a deletion candidate.

| Source | Lines |
|---|---|
| `frontend/src/pages/TicketsPage.tsx` | 8211 |
| `frontend/src/pages/TicketDetailPage.tsx` | 5688 |
| `backend/app/modules/tickets/routes.py` | 5069 |
| `backend/app/modules/contracts/routes.py` | 4948 |
| `frontend/src/pages/SupportWorkspacePage.tsx` | 3987 |
| `frontend/src/pages/CrmCatalogsPage.tsx` | 3604 |
| `backend/app/modules/dashboards/routes.py` | 3557 |
| `backend/app/modules/service_checklists/routes.py` | 3113 |
| `backend/app/modules/uat/deployment_routes.py` | 2977 |
| `frontend/src/pages/OnboardingPage.tsx` | 2919 |
| `backend/app/modules/tickets/service.py` | 2873 |
| `backend/app/modules/uat/routes.py` | 2693 |
| `frontend/src/pages/DashboardPage.tsx` | 2612 |
| `backend/app/modules/clients/routes.py` | 2550 |
| `frontend/src/pages/ContractsPage.tsx` | 2545 |

The ticket router accumulated unrelated workflows. The weekly planner contains request assembly and substantial inline rendering. Prefer extracting stable workflow behavior with tests before reorganizing layout. The scanner found 0 explicit leading TODO/FIXME/HACK/XXX comments. References are in the inventory. Unused imports and dead paths are not verified. Classifying them requires existing lint results and call-site evidence, including dynamic imports and external consumers. [MIH-001](15_TECHNICAL_DEBT_REGISTER.md#mih-001) [MIH-004](15_TECHNICAL_DEBT_REGISTER.md#mih-004) [MIH-007](15_TECHNICAL_DEBT_REGISTER.md#mih-007) [MIH-009](15_TECHNICAL_DEBT_REGISTER.md#mih-009)
