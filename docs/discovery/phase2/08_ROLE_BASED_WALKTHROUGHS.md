# Daily role walkthroughs

These are source-inferred workflows. Effective user permissions depend on profiles, user grants and data scope. No actual user's access was tested.

| Role | Starting point and work | Decision and scope |
|---|---|---|
| Top Management | Executive dashboards and portfolio drilldown | View authorized aggregates; no approval inferred from title. |
| Project Manager | Project Workspace/My Work → portfolio, plan, intake and handover | Manage assigned projects, request intake, coordinate delivery; separate plan decision when required. |
| Project Coordinator | No dedicated coordinator profile verified | Treat as a business role awaiting assignment mapping. |
| Implementation Manager | Implementation Workspace → intake, team delivery, capacity and attention | Intake decisions for requested department; assignment and review per grants. |
| Implementation Team Leader | Team delivery and project execution | Own-team task coordination and review where authorized. |
| Implementation Engineer | My assigned tasks → task execution, timer, evidence and blockers | Own/assigned work per task scope, hand off review. |
| Support Manager | Tickets, dashboards and Support inbox where granted | Support scope applies; review, accept and activate require distinct permissions. |
| Support Team Leader | Team queue, assignments and visit/shift operations where granted | Team-scoped daily coordination; do not infer company-wide approval. |
| Support Engineer | Ticket queue/detail and permitted implementation history | Ticket visibility and history permission both matter. |
| QA/UAT Reviewer | /uat cycle and sign-off queues | Technical decision capability comes from uat.signoff.*. |
| Customer Representative | /portal/uat and /portal/tickets | Client participation/approval and authorized portal records only. |
| System Administrator | IAM, configuration, project and operational screens | Broad seeded grants still pass endpoint and applicable scope logic. |

Seeded SUPPORT_HANDOVER_REVIEWER includes acceptance in the inspected seed. Use an explicitly review-only grant to verify denial. See backend/app/modules/iam/{seed,service}.py, projects/access.py, frontend/src/{App.tsx,layouts/AppLayout.tsx,auth/projectWorkspaceAccess.ts}.

Verification basis: static source inspection. Signed-in behavior and live data remain unverified.

