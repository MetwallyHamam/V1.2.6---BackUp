# SupportHub role-based workspaces implementation plan

## Goal

Give Implementation, Projects, Sales, and Development their own entry points and workflows while they share SupportHub identity, customer data, and audit history. Start with Implementation. Use the existing Client Portal for external customer access and retain a single employee account across authorized workspaces.

## Phase 1. Implementation entry and role-based landing

**Status:** Deployed to local SupportHub on 13 December 2026. The entry is `/SupportHub/implementation` and the dedicated sign-in is `/SupportHub/implementation/login`. Role routing and the password-change destination passed the frontend tests. The deployed entry and the links between both sign-in pages passed a browser smoke check.

- Add a dedicated Implementation sign-in URL that uses the existing authentication, password reset, and session controls.
- Allow entry only to employees with the Implementation workspace permission. Employees keep their existing profiles and department, team, client, and project scopes.
- Land engineers on their assigned work, team leaders on Team Delivery, and managers on the intake queue. Keep Capacity one tab away.
- Return users to the Implementation entry after a required password change and preserve the sign-in path when an Implementation session expires.
- Release behind the existing workspace permission with no database migration. Verify engineer, team leader, manager, unauthorized employee, and Client Portal journeys.

## Phase 2. Dedicated Implementation navigation

- Introduce an Implementation shell with Overview, My Work, Intake, Team Delivery, Capacity, and Project Handovers. Show links according to permissions and keep the workspace switcher available to multi-role employees.
- Retain deep links from project records, notifications, and customer handovers. Roll out to one Implementation team so they can validate navigation and day-to-day work before broader release.
- Add a role-specific onboarding checklist for account administrators and confirm that a team leader can see only the teams assigned to them.

## Phase 3. Complete the Implementation workflow

| Stage | Responsible profile | Completion evidence |
|---|---|---|
| Intake and scheduling | Implementation Manager | Accepted assignment, delivery team, dates, and accountable owner |
| Execution | Implementation Engineer and Team Leader | Assigned tasks, worklogs, blockers, and deployment evidence |
| Validation | Implementation Engineer and authorized UAT participants | UAT results and recorded outstanding items |
| Handover submission | Implementation | Project details and reported product delivery |
| Delivery confirmation | Support Handover Reviewer or System Administrator | Independent product decisions and an audited confirmation or return |
| Support transition | Support and contracts owners | Confirmed scope, client and branch, assigned coverage, and applicable warranty |

Use existing project, UAT, deployment, and handover records where available. Add ownership, missing evidence, and waiting-for-review indicators at each handoff. Keep one project number across teams and link contracts at the delivery scope when branches have different coverage.

## Phase 4. Bring in Projects, Sales, and Development

1. **Projects** receives its own entry, portfolio, risk register, and milestone approvals. Project Managers own overall project health and request work from other teams.
2. **Sales** receives opportunity and commercial handoff workflows. An approved handoff supplies the client, scope, and contract reference for project intake.
3. **Development** receives change intake, engineering tasks, release evidence, and handback to Implementation or Support.

For each workspace, agree on its intake record, owner, statuses, exit criteria, and the data the next team needs. Add its entry and access boundaries before expanding its workflow.

## Verification and rollout

- Test navigation and API access for users with one profile, several profiles, restricted teams, and a disabled profile. Confirm external accounts retain customer scope.
- Rehearse a project through intake, implementation, UAT, independent handover confirmation, and warranty coverage. Confirm existing tickets, worklogs, and audit history still link to the same project and client.
- Roll out one phase at a time. Retain the previous frontend build and existing sign-in URL so the entry-point release can be rolled back without changing data.
