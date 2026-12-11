# Verified source gaps and verification backlog

| ID | Severity | Classification and current behavior | Impact / affected roles | Source |
|---|---|---|---|---|
| G01 | High | Integration gap. UAT and deployment primary rows lack a direct project association. | QA and PM cannot rely on client identity to identify project acceptance. | uat/models.py |
| G02 | High | Policy decision. Deployment can be created without UAT; linked cycles require customer approval. | Release approver cannot rely on UAT as a universal gate. | uat/deployment_routes.py create |
| G03 | High | Policy decision. Formal project stabilization starts at Support activation. | Ownership between deployment and activation is unresolved. | projects/handover_routes.py activate_support |
| G04 | High | Calculation limitation. Forecast uses membership row counts and nominal hours, without calendars or actual competing commitments. | Implementation Manager may overestimate availability. | projects/execution_routes.py capacity_plan |
| G05 | Medium | Calculation defect for planning interpretation. Forecast effort is divided only over visible weeks and rounds each share up. | Team-week demand changes with forecast window even with unchanged task effort. | projects/execution_routes.py capacity_plan |
| G06 | Medium | Workflow gap. Completed collaboration requests have no requester rejection transition. | Requester cannot return completed resolution through the same transition handler. | projects/collaboration_routes.py respond |
| G07 | Medium | Policy decision. Two handover records and permission families remain active. | Support and legacy onboarding require a routing decision. | projects/handover_routes.py; project_handovers/routes.py |
| G08 | Medium | Permission discrepancy to verify. Reviewer profile includes accept while review and accept are distinct. | A seeded reviewer account can differ from the intended review-only operator. | iam/seed.py |
| G09 | Medium | Verification backlog. Post-acceptance team assignment from the unassigned queue and signed-in route checks remain open. | Implementation Manager cannot treat the capacity panel as proof of full assignment support. | ImplementationWorkspacePage.tsx; implementation tracker |

Source verified where stated. No live records or assigned users were inspected.

Verification basis: static source inspection. Signed-in behavior and live data remain unverified.

