# UAT and deployment

UAT has a test library, checklist templates/versions, cycles, participants, cycle tests, attempts, evidence, comments, defect links and technical/client sign-offs. UAT users create and manage cycles in /uat under the relevant cycle/library grants. Participants execute tests against the cycle; attempts preserve retest history. Defects reuse ticket IDs through test links and uat_defect_links. Customer participation uses /portal/uat or authorized share flows and a separate customer sign-off record. Internal sign-off has request, approve and reject permissions. Review the action inventory for exact paths and verify sign-off prerequisites with representative cycle data.

UAT and deployment are client-centric. No direct company_projects foreign key is evidenced in their primary rows. A common client or product is insufficient to prove two records belong to the same project or branch. No UAT approval → project progress/transition hook was located in the inspected lifecycle. Inspect test-case data and linked deployment products independently for environment and site context.

DeploymentTracker is the staff deployment interface in the UAT area. POST /deployments requires uat.cycle.manage, a valid client/owner, and active products when supplied. The payload contains planned dates, description, rollback plan, approved software version, visibility, products and ordered steps. The API creates DEP- plus the zero-padded ID and persists products and step rows. UAT cycle is optional; if provided it must belong to the client and have an APPROVED client sign-off. Thus a deployment can be created with no approved UAT linked. No independent project go-live approval is evidenced.

PUT /deployments/{plan_id}/status accepts READY, ACTIVE or CANCELLED, directly writes status and stamps first activation. Starting a step can also set ACTIVE. Completion has a separate action and records COMPLETED. A status allowlist on a setter does not imply a prior-state graph. Deployment issues have their own transition/history and may sync linked tickets. Rollback plan text is supported; an enforced backup/restore gate is unverified. No automatic project or customer operational status change is established by the inspected plan creation/status handlers.

Sources: backend/app/modules/uat/{models,routes,deployment_routes,deployment_ticket_sync}.py; frontend/src/pages/{UatPage,DeploymentTracker}.tsx.

Verification basis: static source inspection. Signed-in behavior and live data remain unverified.

