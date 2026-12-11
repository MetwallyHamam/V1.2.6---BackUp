# Fictional three-site rollout

North Alder Medical Center orders MiClinic, PACS and Patient Portal for East, West and Central, under North Alder Hospitals. This is a desk trace using fictional data.

| Owner and user entry | API and records | Result and integration |
|---|---|---|
| Customer administrator, Clients and catalog | POST /clients and /clients/{id}/branches; existing products, installations and contracts | Establish customer/site IDs and coverage. Existing contract workflow is separate from project creation. |
| PM, Projects wizard | POST /projects/wizard; company_projects and scope/plan rows | Save DRAFT or publish to AWAITING_IMPLEMENTATION_ACCEPTANCE with pending intake. |
| Implementation Manager, Intake | POST /projects/assignment-requests/{id}/respond | Accepted request and project READY_FOR_EXECUTION. If team was omitted, post-acceptance team assignment through the normal UI is unverified. |
| Team Leader and Engineer, Execution | PUT /project-tasks/{id}/owner and POST /project-tasks/{id}/actions/{action} | Assignment and start; project IN_EXECUTION. Record worklogs, blockers and evidence. |
| Implementation → Support, Collaboration tab | POST /projects/{id}/collaboration-requests and POST /collaboration-requests/{id}/respond | Request moves from PENDING to accepted/completed if scope and grants permit. Task blocker and ticket actions remain separate. |
| Reviewer, Execution | POST /project-tasks/{id}/reviews and POST /projects/{id}/delivery-submission | Finish work and submit with shared evidence at DELIVERY_REVIEW. No automatic UAT creation established. |
| QA and customer, UAT | /uat cycle, test, evidence and sign-off actions; uat_cycles, attempts and uat_defect_links | Resolve linked tickets, retest, sign off. Project-to-UAT identity and advancement require coordination. |
| Deployment owner, Deployment Tracker | POST /deployments, plan/step status and completion | Deploy products, track issues, record COMPLETED. Optional UAT reference. No dedicated pre-handover hypercare gate established. |
| Authorized preparer and Support, Handover | Initialize, submit, support-decision, activate-support; project_support_handovers | Support reviews, accepts and separately activates. Project enters STABILIZATION. Track residual items and use ordinary Support tickets, with project links as authorized. |
| Authorized stabilization exit owner, Handover | POST /projects/{id}/handover/complete-stabilization | Project COMPLETED once exit checks pass. A PM-only closure through this route is not evidenced. |

Every row is source-inferred and runtime-unverified. The main breaks are project-to-UAT, UAT-to-deployment when unlinked, deployment-to-project, pre-handover monitoring ownership, and authorization for final closure.

Verification basis: static source inspection. Signed-in behavior and live data remain unverified.

