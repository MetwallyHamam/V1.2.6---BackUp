# SUPPORT HUB
## Enterprise Project Management, Implementation and Service Delivery Enhancement

### 1. Your role

Act as a Senior Enterprise Solution Architect, Project Management System Specialist, Business Analyst, Database Architect, Senior Full-Stack Developer and QA Engineer.

Your responsibility is to transform the existing Support Hub Project Management module into a comprehensive Enterprise Project Management and Service Delivery Management system, fully integrated with the existing Implementation, Support, Customer Management, Resource Management, UAT, Deployment and Handover modules.

This is an enhancement of an existing operational system, not a greenfield development project.

---

# 2. Mandatory initial assessment

Before implementing any changes, inspect the current repository and review the existing discovery documentation, particularly:

- `docs/discovery/`
- `docs/discovery/phase2/`
- `docs/Planned/Colbrating/PROJECT_MANAGEMENT_IMPLEMENTATION_TRACKER.md`
- Existing database models and Alembic migrations.
- Existing backend services and API endpoints.
- Existing frontend pages, components and navigation.
- Existing permissions and authorization mechanisms.
- Existing workflow engines and status transitions.
- Existing notification and escalation services.
- Existing project, implementation, UAT, deployment and handover functionality.
- Existing uncommitted development changes.

For every requested capability, classify the current implementation as:

- Fully implemented.
- Partially implemented.
- Implemented but requires enhancement.
- Implemented but disconnected from related modules.
- Missing.
- Duplicated or conflicting.
- Requires runtime verification.

Do not create new modules, tables, APIs or frontend pages when equivalent functionality already exists and can be enhanced.

Produce a detailed gap analysis before implementation.

---

# 3. Confirmed business requirements

The following requirements have already been approved by the product owner and must be respected.

## 3.1 Customer Management

- Multiple authorized departments can create customers.
- Account and Organization are mandatory for customer records.
- Maintain the Account → Organization → Client → Branch hierarchy.
- A single project can cover multiple accounts, organizations, clients and branches.
- Internal projects without customers must be supported.
- Existing customers can have multiple simultaneous projects.
- New projects must not interrupt existing Support operations.
- Partial implementation, deployment and Support handover must be supported.
- Maintain a comprehensive customer technical infrastructure inventory.
- Provide a centralized Customer 360° workspace.
- Customer projects can be created as drafts without an approved contract, but execution requires approved contractual authorization.
- Support shared, independent, centralized, distributed and hybrid technical environments.

## 3.2 Project Management

- Configurable project types and workflows.
- Authorized departments can submit project requests.
- Project Management approves requests and creates official projects.
- Configurable project approval workflows.
- Multiple project ownership roles.
- Multiple participating departments.
- Hierarchical Work Breakdown Structure.
- Reusable project templates.
- Advanced scheduling and planning.
- Configurable departmental resource assignment authority.
- Mandatory Change Requests for significant changes.
- Comprehensive project governance.
- Multidimensional project progress.
- Configurable project closure approval.

## 3.3 Implementation Management

- Configurable Implementation intake approval.
- Accept, reject, return, propose alternatives and partially accept project scope.
- Configurable technical feasibility assessment.
- Mandatory resource availability validation before delivery commitment.
- Multiple teams and departments per delivery scope.
- Shared project plan with detailed technical execution planning.
- Permission-based task creation and assignment.
- On-site, remote and hybrid execution.
- Configurable dependency enforcement.
- Worklogs, timers, blockers, comments and evidence.
- Configurable technical task review.
- Controlled unplanned activities.
- Mandatory documentation based on task type.
- Shared customer communication history.
- Blocker ownership, escalation and dependency impact.
- Configurable technical and project delivery approval.
- Partial delivery by client, branch, product, module or environment.
- Dedicated Manager, Team Leader and Engineer workspaces.
- Comprehensive Implementation performance indicators.
- Completion based on tasks, evidence, reviews, testing and approved exceptions.

These approved requirements must not be replaced by alternative business behavior without product owner approval.

Additional requirements in this prompt are proposed enhancements. Make them configurable wherever appropriate and document any significant business decisions requiring approval.

---

# 4. Target enterprise architecture

Enhance Support Hub to support five interconnected management layers:

1. Strategic and Portfolio Management.
2. Project Management.
3. Implementation and Resource Management.
4. Quality Assurance and Release Management.
5. Support and Service Management.

All layers must share existing common services:

- Customer master data.
- Product and module catalog.
- Technical infrastructure inventory.
- Identity and access management.
- Department and employee management.
- Resource calendars.
- Workflow and approval mechanisms.
- Notifications.
- Documents and attachments.
- Audit history.
- Reporting and analytics.

Avoid creating independent data silos.

---

# 5. Project Demand Management

Introduce or enhance a centralized Project Request Center.

Support project requests originating from:

- Sales.
- Support.
- Implementation.
- Development.
- Top Management.
- Customers.
- Existing Support tickets.
- Internal business initiatives.

Each request should support:

- Request reference.
- Requesting department.
- Requester.
- Customer scope.
- Requested project type.
- Business justification.
- Business objectives.
- Expected benefits.
- Preliminary scope.
- Requested delivery dates.
- Estimated effort.
- Priority.
- Technical feasibility.
- Commercial requirements.
- Supporting documents.
- Approval history.
- Related tickets and customer requests.

Proposed workflow:

Draft → Submitted → Under Review → Feasibility Assessment → Approved → Scheduled → Converted to Project.

Alternative outcomes:

- Returned for clarification.
- Rejected.
- Deferred.
- Cancelled.

Approved requests must be convertible into official projects without duplicate data entry.

Maintain complete traceability between the originating request and resulting project.

---

# 6. Project Portfolio and Program Management

Implement or enhance enterprise-level Portfolio Management.

Support the hierarchy:

Portfolio → Program → Project → Delivery Scope → Work Packages → Tasks.

Required capabilities:

- Multiple portfolios.
- Multiple programs.
- Related project grouping.
- Strategic objectives.
- Project prioritization.
- Portfolio roadmap.
- Portfolio-level resource demand.
- Cross-project dependencies.
- Portfolio risk exposure.
- Project health monitoring.
- Financial summaries.
- Program milestones.
- Portfolio progress.
- Project comparison.
- Executive dashboards.

Provide visibility into all active, planned, delayed, suspended and completed projects according to user permissions.

---

# 7. Configurable project lifecycle

Enhance the existing project lifecycle using configurable stage-gate management.

The proposed lifecycle is:

1. Project Request.
2. Project Initiation.
3. Scope Definition.
4. Project Planning.
5. Implementation Intake.
6. Readiness Assessment.
7. Implementation Execution.
8. Internal Quality Assurance.
9. Customer UAT.
10. Go-Live Readiness.
11. Production Deployment.
12. Hypercare.
13. Support Handover.
14. Project Closure.
15. Post-Implementation Review.

Each stage must support:

- Entry criteria.
- Exit criteria.
- Responsible department.
- Responsible roles.
- Mandatory deliverables.
- Required documents.
- Approval requirements.
- Mandatory checklist items.
- Dependencies.
- Planned and actual dates.
- Completion percentage.
- Exception handling.
- Escalation rules.

Do not hardcode a single lifecycle for all project types.

Preserve existing lifecycle statuses and historical records. Determine whether configurable stages should be mapped to existing states or require a controlled workflow extension.

Support parallel stages and partial delivery. Do not force an entire multi-branch project to wait for all branches before an eligible branch can progress.

---

# 8. Project type configuration

Support configurable project types, including:

- New Implementation.
- System Upgrade.
- New Branch Expansion.
- New Product Implementation.
- Third-Party Integration.
- Data Migration.
- Infrastructure Migration.
- Customer Enhancement.
- Professional Services.
- System Optimization.
- Internal Project.
- Research and Development.
- Proof of Concept.

Each project type should define:

- Applicable lifecycle stages.
- Default project template.
- Required approvals.
- Contract requirements.
- Required documentation.
- Default participating departments.
- Technical feasibility requirements.
- Mandatory UAT requirements.
- Deployment requirements.
- Hypercare requirements.
- Support handover requirements.
- Closure criteria.

Authorized administrators must be able to configure these requirements without modifying source code.

---

# 9. Enhanced project creation wizard

Review and enhance the existing project creation wizard rather than replacing it unnecessarily.

The target wizard should cover:

Step 1 — Project Request and Project Type.

Step 2 — Customer Scope:
- Accounts.
- Organizations.
- Clients.
- Branches.
- Internal project option.

Step 3 — Products and Technical Scope:
- Products.
- Modules.
- Installations.
- Technical environments.
- Integration scope.
- Existing or new installations.

Step 4 — Commercial and Contractual Scope.

Step 5 — Project Ownership and Participating Departments.

Step 6 — Project Objectives, Requirements and Deliverables.

Step 7 — Project Template and Work Breakdown Structure.

Step 8 — Schedule, Milestones and Dependencies.

Step 9 — Preliminary Resource Requirements.

Step 10 — Customer Readiness and Prerequisites.

Step 11 — Risks, Assumptions and Constraints.

Step 12 — Required Documents.

Step 13 — Review and Validation.

Step 14 — Save Draft or Submit for Approval.

Support:

- Automatic draft saving.
- Resume draft.
- Step-level validation.
- Template selection.
- Template customization.
- Duplicate prevention.
- Conditional fields.
- Internal projects.
- Multi-account projects.
- Existing customer projects.
- Project request conversion.
- Approval submission.

Do not require unnecessary steps for simple project types.

---

# 10. Project delivery scope architecture

Introduce or enhance a reusable delivery-scope model.

A project must support multiple independently manageable delivery scopes.

Each scope should identify, where applicable:

- Account.
- Organization.
- Client.
- Branch.
- Product.
- Module.
- Installation.
- Technical environment.
- Project activity type.
- Responsible department.
- Responsible team.
- Planned dates.
- Committed dates.
- Actual dates.
- Scope status.
- Implementation progress.
- QA progress.
- UAT status.
- Deployment status.
- Hypercare status.
- Support handover status.

Example:

Project: Healthcare Group Digital Transformation.

Delivery Scope 01:
Client A / Cairo Branch / MiClinic / Upgrade.

Delivery Scope 02:
Client A / Giza Branch / PACS / New Implementation.

Delivery Scope 03:
Client B / Main Branch / Patient Portal / Integration.

Each scope must support independent planning, execution, testing, deployment and Support handover.

The parent project must aggregate scope-level progress without incorrectly changing unrelated customer operational statuses.

Support shared project activities that apply to multiple delivery scopes.

---

# 11. Advanced Work Breakdown Structure

Enhance the existing project planning functionality to support hierarchical WBS.

Proposed structure:

Project → Phase → Workstream → Work Package → Deliverable → Task → Subtask.

Support:

- Hierarchical work items.
- WBS numbering.
- Drag-and-drop organization.
- Parent-child relationships.
- Task hierarchy.
- Milestones.
- Summary tasks.
- Department ownership.
- Delivery scope assignment.
- Estimated effort.
- Estimated duration.
- Planned dates.
- Actual dates.
- Remaining effort.
- Progress aggregation.
- Required evidence.
- Acceptance criteria.
- Dependencies.
- Priority.
- Task templates.
- Recurring activities.

Prevent circular dependencies and invalid parent-child relationships.

Ensure progress aggregation does not count the same work twice.

---

# 12. Advanced project scheduling

Provide an integrated project scheduling engine supporting:

- Gantt Chart.
- Kanban Board.
- Calendar View.
- Timeline View.
- Milestone View.
- Dependency View.
- Critical Path.
- Schedule Float.
- Lead and Lag.
- Working calendars.
- Holidays.
- Customer working restrictions.
- Resource availability.
- Planned versus actual dates.
- Forecast dates.
- Schedule baselines.
- Schedule revisions.
- Resource leveling.
- Schedule recovery plans.
- Scenario planning.

Support dependency types:

- Finish-to-Start.
- Start-to-Start.
- Finish-to-Finish.
- Start-to-Finish.

Changes to task dates must identify affected dependencies and milestones.

Provide impact previews before applying significant schedule changes.

Do not silently overwrite approved baseline dates.

Advanced simulation and automated resource leveling may be implemented in later phases.

---

# 13. Project commitment management

Implement a formal commitment management mechanism.

Distinguish between:

- Customer Requested Date.
- Project Manager Requested Date.
- Estimated Date.
- Department Proposed Date.
- Department Committed Date.
- Customer Promised Date.
- Approved Baseline Date.
- Current Forecast Date.
- Actual Completion Date.

Support:

- Initial commitment request.
- Capacity validation.
- Department acceptance.
- Alternative date proposal.
- Partial commitment.
- Commitment approval.
- Commitment revision.
- Commitment history.
- Missed commitment detection.
- Delay reasons.
- Responsible party.
- Escalation.
- Customer communication authorization.

A department must not commit delivery dates without the required resource availability validation.

Changes to approved commitments must preserve historical dates and approval records.

---

# 14. Customer readiness management

Introduce a Customer Readiness workspace integrated with project delivery scopes.

Support configurable readiness categories:

- Commercial readiness.
- Infrastructure readiness.
- Server readiness.
- SQL Server readiness.
- IIS readiness.
- Network connectivity.
- Security and access.
- VPN availability.
- DNS and certificates.
- Master data readiness.
- Data migration readiness.
- Customer workflow approval.
- Integration prerequisites.
- Third-party dependencies.
- Customer personnel availability.
- Training readiness.
- Site readiness.
- Production readiness.

Each readiness item must include:

- Responsible party.
- Internal or external ownership.
- Required completion date.
- Current status.
- Related delivery scope.
- Related tasks.
- Evidence.
- Validation requirements.
- Approval.
- Blocking or non-blocking classification.
- Delay impact.
- Escalation history.

Distinguish between delays caused by:

- Internal departments.
- Customers.
- Vendors.
- Third parties.
- Infrastructure.
- Commercial restrictions.
- Resource shortages.

Prevent progression through mandatory readiness gates unless an authorized exception is approved.

---

# 15. Project governance and RAID management

Enhance existing project governance functionality to provide a centralized register for:

- Risks.
- Assumptions.
- Issues.
- Dependencies.
- Decisions.
- Actions.
- Constraints.

Each record should support:

- Unique reference.
- Category.
- Description.
- Owner.
- Responsible department.
- Related project and delivery scope.
- Severity.
- Probability.
- Impact.
- Mitigation plan.
- Contingency plan.
- Target resolution date.
- Current status.
- Escalation level.
- Supporting documents.
- Related tasks and tickets.
- History.

Provide:

- Risk matrix.
- Risk exposure summary.
- Overdue issue tracking.
- Critical blocker dashboard.
- Escalation management.
- Dependency impact analysis.
- Management decision tracking.

Reuse existing project registers wherever possible.

---

# 16. Formal change management

Implement or enhance controlled project Change Requests.

Support changes affecting:

- Project scope.
- Customer scope.
- Products and modules.
- Deliverables.
- Requirements.
- Schedule.
- Commitments.
- Resources.
- Cost.
- Technical architecture.
- Acceptance criteria.

Proposed workflow:

Draft → Submitted → Impact Assessment → Approval → Approved → Implementation → Validation → Closed.

Alternative outcomes:

- Returned.
- Rejected.
- Deferred.
- Cancelled.

Impact assessment must consider:

- Schedule impact.
- Resource impact.
- Cost impact.
- Risk impact.
- Contractual impact.
- Customer impact.
- Technical impact.
- Support operational impact.

Approved changes must create controlled revisions to affected project records.

Preserve original approved scope and baselines.

---

# 17. Resource and capacity management

Integrate Project Management with existing Support Hub resource planning capabilities.

Replace nominal capacity assumptions with actual availability calculations where reliable data exists.

Capacity must consider:

- Employee working calendars.
- Department calendars.
- Holidays.
- Approved leave.
- Support shifts.
- Existing project allocations.
- Customer visits.
- Maintenance activities.
- Training.
- Internal meetings.
- Operational responsibilities.
- Other confirmed commitments.

Prevent duplicate deductions for overlapping commitments.

Support:

- Resource profiles.
- Product expertise.
- Skills matrix.
- Proficiency levels.
- Resource requests.
- Tentative reservations.
- Confirmed allocations.
- Partial allocations.
- Multiple project assignments.
- Department approvals.
- Allocation conflicts.
- Capacity forecasts.
- Resource release.
- Estimated and actual effort.
- Timesheets.
- Resource utilization.
- External resources.
- Restricted resource costing.

Protect minimum Support operational coverage.

Do not allow Project Management resource allocation to silently disrupt existing Support shifts or SLA obligations.

---

# 18. Cross-department collaboration

Enhance the existing collaboration request mechanism into a structured internal service request workflow.

Support request types such as:

- Resource Request.
- Technical Assistance.
- Infrastructure Preparation.
- Database Assistance.
- Development Request.
- Defect Resolution.
- Integration Assistance.
- Commercial Approval.
- Quality Validation.
- Customer Training.
- Deployment Assistance.
- Support Readiness Review.

Proposed workflow:

Draft → Submitted → Department Review → Accepted → Assigned → In Progress → Submitted for Validation → Accepted by Requester → Closed.

Alternative outcomes:

- Returned.
- Rejected.
- Alternative Proposed.
- Rework Required.
- Cancelled.

Support:

- Requesting department.
- Receiving department.
- Responsible manager.
- Assigned engineer.
- Priority.
- Required completion date.
- Committed completion date.
- Estimated effort.
- Actual effort.
- Related project and delivery scope.
- Related task.
- Related ticket.
- Dependencies.
- Attachments.
- Worklogs.
- Completion evidence.
- Requester acceptance.
- Escalation.
- Audit history.

Introduce configurable internal Operational Level Agreements (OLAs).

Internal OLAs must remain separate from customer Support SLAs.

Do not automatically create customer-facing Support tickets for every internal request.

---

# 19. Requirements traceability management

Implement end-to-end requirement traceability.

Maintain relationships between:

Customer Requirement → Business Requirement → Functional Requirement → Deliverable → Implementation Task → Test Case → UAT Result → Customer Acceptance → Deployment → Support Handover.

Each requirement should support:

- Unique identifier.
- Requirement source.
- Description.
- Priority.
- Customer scope.
- Product scope.
- Acceptance criteria.
- Responsible owner.
- Approval status.
- Implementation status.
- Testing status.
- Customer acceptance status.
- Deployment status.
- Change history.
- Related documents.

Provide a Requirements Traceability Matrix.

Identify:

- Requirements without implementation tasks.
- Requirements without test cases.
- Implemented requirements without acceptance.
- Failed requirements.
- Approved requirements not deployed.
- Requirements affected by Change Requests.

---

# 20. Deliverable and acceptance management

Introduce formal deliverable management.

Each deliverable must include:

- Deliverable reference.
- Description.
- Delivery scope.
- Responsible department.
- Responsible owner.
- Planned completion date.
- Committed completion date.
- Actual completion date.
- Acceptance criteria.
- Required evidence.
- Related requirements.
- Related tasks.
- Related test cases.
- Approval authority.
- Acceptance status.
- Rejection and rework history.

Support partial acceptance and conditional acceptance.

Task completion alone must not automatically imply deliverable acceptance.

---

# 21. Project communication management

Implement or enhance:

- Stakeholder register.
- Communication plan.
- Meeting management.
- Minutes of Meeting.
- Meeting decisions.
- Meeting action items.
- Customer communication history.
- Internal communication history.
- Weekly status reports.
- Executive status reports.
- Customer progress reports.
- Escalation communications.
- Document sharing.

Allow meeting action items to become project tasks or collaboration requests.

Provide configurable communication visibility.

Do not expose internal risks, costs, employee information or confidential notes to customers without authorization.

---

# 22. QA and UAT integration

Reuse the existing UAT module.

Integrate UAT cycles with:

- Projects.
- Delivery scopes.
- Requirements.
- Deliverables.
- Products and modules.
- Implementation tasks.
- Deployment records.

Support:

- Internal technical testing.
- Customer UAT.
- Test templates.
- Test cases.
- Test execution.
- Evidence.
- Defects.
- Retesting.
- Internal approval.
- Customer sign-off.
- Conditional acceptance.
- Approved exceptions.

Failed mandatory test cases must prevent unauthorized progression to deployment.

Support configurable UAT requirements by project type and delivery scope.

Do not create a duplicate UAT system.

---

# 23. Deployment and release management

Enhance the existing Deployment module.

Integrate deployment records with project delivery scopes and applicable UAT approvals.

Support:

- Deployment planning.
- Release versions.
- Deployment windows.
- Change authorization.
- Go-live readiness checklist.
- Backup verification.
- Rollback plan.
- Technical prerequisites.
- Deployment execution steps.
- Responsible engineers.
- Deployment evidence.
- Production validation.
- Deployment issues.
- Rollback execution.
- Deployment approval.
- Partial deployment.

Maintain traceability between approved requirements, deployed versions and affected installations.

Prevent unauthorized deployment when mandatory gates have failed.

---

# 24. Hypercare management

Introduce or enhance configurable post-go-live stabilization.

Support:

- Hypercare period.
- Responsible department.
- Implementation and Support participation.
- Monitoring activities.
- Production issues.
- Known defects.
- Residual tasks.
- Customer feedback.
- Daily status reports.
- Incident escalation.
- Stability indicators.
- Exit criteria.
- Extension approval.
- Partial stabilization.

Support configurable pre-handover and post-handover stabilization models.

Clearly define operational ownership at every stage.

Do not leave production installations without an accountable owner.

---

# 25. Support handover integration

Review existing formal and legacy handover functionality.

Enhance and consolidate the user experience without deleting historical records or losing existing onboarding capabilities.

Support handover by:

- Project.
- Client.
- Branch.
- Product.
- Module.
- Installation.
- Technical environment.
- Delivery scope.

Required handover information should include:

- Delivered scope.
- Installed products and versions.
- Technical architecture.
- Server inventory.
- Database inventory.
- IIS configuration.
- Windows services.
- Integration configuration.
- Monitoring requirements.
- Backup information.
- Troubleshooting documentation.
- Customer contacts.
- Contract and SLA information.
- Known issues.
- Residual tasks.
- Escalation contacts.
- Training records.
- UAT approval.
- Deployment validation.
- Operational documentation.

Proposed workflow:

Preparation → Submitted to Support → Support Review → Accepted / Conditionally Accepted / Returned → Support Activation → Stabilization Completion.

Support partial handover while remaining project scopes continue under Implementation.

Do not activate Support coverage without applicable contractual authorization and operational acceptance.

Do not deactivate existing Support coverage when an existing installation enters an upgrade project.

---

# 26. Project closure and post-implementation review

Implement configurable project closure requirements.

Validate:

- Approved scope delivered.
- Mandatory tasks completed.
- Deliverables accepted.
- Required UAT approved.
- Deployment validated.
- Hypercare requirements satisfied.
- Support handover completed where applicable.
- Outstanding issues resolved or formally transferred.
- Required documentation completed.
- Customer acceptance recorded.
- Financial closure completed where applicable.
- Resource allocations released.

Support:

- Closure request.
- Closure checklist.
- Closure approval.
- Conditional closure.
- Residual work transfer.
- Final project report.
- Lessons learned.
- Customer satisfaction assessment.
- Post-implementation review.
- Benefits realization assessment.

Project closure must not automatically close unrelated Support tickets.

---

# 27. Financial and commercial management

Provide configurable financial tracking with restricted visibility.

Support:

- Approved project budget.
- Estimated cost.
- Planned cost.
- Actual cost.
- Forecast cost.
- Resource cost.
- Customer visit expenses.
- Travel expenses.
- Vendor costs.
- Change Request costs.
- Billing milestones.
- Cost variance.
- Schedule variance.
- Earned Value Management.
- Project profitability.

Integrate with existing commercial or ERP functionality where available.

Do not create a duplicate accounting system.

Financial management should be optional according to project type and organizational policy.

---

# 28. Project Control Center

Introduce a proactive Project Control Center.

Automatically detect:

- Delayed critical activities.
- Missed milestones.
- Overdue customer prerequisites.
- Resource shortages.
- Resource over-allocation.
- Missed departmental commitments.
- Failed UAT.
- Upcoming deployment with unresolved blockers.
- Missing contractual authorization.
- Missing documentation.
- Incomplete Support handover.
- Inactive projects.
- Unapproved scope changes.
- Forecast completion exceeding committed dates.
- Budget threshold violations.
- Overdue approvals.
- Unassigned critical activities.

Each detected exception should support:

- Severity.
- Affected project.
- Affected delivery scope.
- Responsible owner.
- Detection date.
- Root cause.
- Recommended action.
- Escalation status.
- Resolution status.
- Related records.

Provide a unified management attention queue.

Prevent duplicate alerts for the same unresolved condition.

---

# 29. Project progress and health monitoring

Do not calculate project progress exclusively from completed tasks.

Support independent progress dimensions:

- Planning.
- Customer Readiness.
- Implementation.
- Technical Testing.
- Customer UAT.
- Deployment.
- Hypercare.
- Support Handover.
- Overall Delivery.

Support configurable weighting and progress calculation.

Distinguish between:

- Progress percentage.
- Schedule performance.
- Project health.
- Delivery readiness.
- Customer acceptance.
- Operational readiness.

Introduce a configurable Project Health Score.

Proposed default dimensions:

- Schedule performance: 25%.
- Scope stability: 15%.
- Resource availability: 15%.
- Risk and issue exposure: 15%.
- Quality performance: 15%.
- Financial performance: 10%.
- Customer satisfaction: 5%.

Proposed classifications:

- Healthy: 85–100%.
- At Risk: 70–84%.
- Critical: 50–69%.
- Severe: Below 50%.

These weights and thresholds must be configurable.

Handle unavailable metrics explicitly. Do not treat missing data as successful performance.

Critical gate failures must override misleading health classifications.

Provide transparent explanations of calculated scores.

---

# 30. Project Manager Assistant

Extend existing assistant capabilities to support Project Management.

The assistant should provide:

- Project status summaries.
- Weekly report generation.
- Delay analysis.
- Risk analysis.
- Missing prerequisite detection.
- Resource recommendations.
- Schedule recovery recommendations.
- Meeting minutes summarization.
- Action item extraction.
- WBS recommendations.
- Historical project comparisons.
- Forecast completion analysis.
- Go-live readiness assessment.
- Handover documentation assessment.
- Customer communication drafts.

The assistant must respect existing user permissions.

Clearly distinguish verified system information from generated recommendations.

The assistant must not automatically approve projects, change commitments, allocate resources or authorize deployment without explicit authorized user action.

---

# 31. Target navigation and workspaces

Review the existing navigation and enhance it to provide the following logical capabilities.

PROJECT MANAGEMENT

Executive Management:
- Executive Overview.
- Project Control Center.
- Portfolio Management.
- Programs.
- Strategic Roadmap.

Project Operations:
- Project Requests.
- Projects.
- My Projects.
- My Work.
- Approvals.

Planning:
- WBS.
- Gantt Chart.
- Kanban Board.
- Milestones.
- Project Calendar.
- Resource Planner.
- Capacity Management.

Delivery Control:
- Implementation Intake.
- Customer Readiness.
- Requirements.
- Deliverables.
- Commitments.
- Department Requests.

Governance:
- RAID Register.
- Change Requests.
- Decisions.
- Meetings and MOM.
- Stakeholders.
- Documents.

Quality and Release:
- QA and UAT.
- Deployment.
- Hypercare.
- Support Handover.
- Project Closure.

Management:
- Financial Management.
- Reports and Analytics.
- Project Manager Assistant.

Configuration:
- Project Types.
- Project Templates.
- Workflow Configuration.
- Approval Policies.
- Readiness Templates.
- Project Calendars.
- KPI Configuration.

Avoid excessive navigation complexity.

Where appropriate, use tabs within a unified project workspace instead of creating separate pages for every capability.

Preserve the existing frontend design system and user experience conventions.

---

# 32. Unified project workspace

Create or enhance a centralized Project 360° workspace.

The workspace should provide:

- Project overview.
- Customer scope.
- Project charter.
- Ownership and stakeholders.
- Lifecycle and current stage.
- WBS.
- Schedule.
- Milestones.
- Resources.
- Implementation progress.
- Requirements.
- Deliverables.
- Customer readiness.
- Commitments.
- Collaboration requests.
- Risks and issues.
- Change Requests.
- Meetings.
- Documents.
- QA and UAT.
- Deployment.
- Hypercare.
- Support handover.
- Financial information.
- Activity history.
- Project health.
- Closure information.

Provide role-specific actions and visibility.

All related information must be accessible from the project workspace without requiring users to manually search unrelated modules.

---

# 33. Roles, permissions and approvals

Reuse the existing IAM and RBAC architecture.

Support configurable responsibilities for:

- Top Management.
- Project Sponsor.
- Project Management Manager.
- Project Manager.
- Project Coordinator.
- Implementation Manager.
- Implementation Team Leader.
- Implementation Engineer.
- Support Manager.
- Support Team Leader.
- Support Engineer.
- QA Manager.
- QA Engineer.
- Development Manager.
- Developer.
- Infrastructure Engineer.
- Finance.
- Sales.
- Customer Representative.
- External Vendor.
- System Administrator.

Enforce authorization at the backend, not only through frontend visibility.

Validate:

- Department scope.
- Project membership.
- Customer access.
- Delivery scope access.
- Assignment ownership.
- Approval authority.
- Financial visibility.
- Document visibility.
- Customer portal restrictions.

Support configurable approval policies and separation of duties.

Review existing seeded roles and effective permissions before introducing new permission codes.

---

# 34. Notifications, escalation and automation

Reuse the existing notification infrastructure.

Support configurable notifications for:

- Project requests.
- Approval requests.
- Implementation intake.
- Commitment changes.
- Resource requests.
- Task assignments.
- Approaching deadlines.
- Overdue activities.
- Blockers.
- Readiness failures.
- UAT failures.
- Deployment approvals.
- Hypercare issues.
- Support handover.
- Project closure.

Support notification preferences, escalation levels, reminders and deduplication.

Automated actions must be auditable and idempotent.

Avoid notification flooding.

---

# 35. Dashboards and KPIs

Provide role-specific dashboards.

## Top Management Dashboard

- Total project portfolio.
- Projects by lifecycle stage.
- Healthy and at-risk projects.
- Critical projects.
- Portfolio delivery performance.
- Resource demand versus capacity.
- Financial performance.
- Customer delivery performance.
- Strategic objectives.

## Project Management Dashboard

- Active projects.
- Upcoming milestones.
- Overdue commitments.
- Schedule variance.
- Customer readiness.
- Pending approvals.
- Risks and blockers.
- Forecast completion.
- Deliverable acceptance.
- Project health.

## Implementation Dashboard

- Pending intake requests.
- Accepted commitments.
- Team workload.
- Implementation progress.
- Delayed activities.
- Resource utilization.
- Estimated versus actual effort.
- Technical quality.
- Pending reviews.

## Support Dashboard

- Upcoming handovers.
- Pending Support reviews.
- New operational installations.
- Conditional handovers.
- Residual issues.
- Hypercare activities.
- Support readiness.
- Existing operational coverage.

Define every KPI with:

- Business definition.
- Calculation formula.
- Data source.
- Filters.
- Reporting period.
- Target.
- Threshold.
- Drill-down behavior.
- Permission requirements.

Do not introduce misleading or unverifiable KPI calculations.

---

# 36. Database and backend requirements

Use the existing Support Hub technology stack and architecture.

Review the current Python backend, SQLAlchemy models, Alembic migrations, SQL Server compatibility and API conventions.

Mandatory requirements:

- Reuse existing entities wherever possible.
- Maintain referential integrity.
- Preserve existing identifiers.
- Support multi-customer project scope.
- Implement transactional workflow transitions.
- Support optimistic concurrency where appropriate.
- Maintain audit history.
- Implement consistent validation.
- Prevent duplicate records.
- Implement pagination.
- Implement filtering and sorting.
- Optimize frequently used queries.
- Introduce appropriate indexes.
- Avoid N+1 queries.
- Maintain API compatibility.
- Provide safe migrations.
- Provide migration rollback procedures where feasible.
- Preserve historical project and Support data.

Do not use destructive migrations without explicit approval.

Do not hardcode customer IDs, department IDs, employee IDs, product IDs or approval authorities.

---

# 37. Frontend requirements

Reuse the existing frontend framework, components and design system.

Every new or enhanced workspace must support:

- Responsive layouts.
- Role-based actions.
- Search.
- Filtering.
- Sorting.
- Pagination.
- Status indicators.
- Loading states.
- Empty states.
- Error handling.
- Form validation.
- Confirmation dialogs.
- Accessible interactions.
- Consistent date and time handling.
- Export capabilities where appropriate.
- Drill-down navigation.

All production functionality must use real backend APIs.

Do not deliver mock data, placeholder screens or non-functional buttons as completed functionality.

---

# 38. Implementation roadmap

Implement incrementally using the following proposed phases.

## Phase 0 — Repository assessment and gap analysis

- Review existing discovery documentation.
- Inspect actual source code.
- Identify existing functionality.
- Identify technical dependencies.
- Identify conflicting or duplicate implementations.
- Validate migration status.
- Produce the detailed implementation plan.

## Phase 1 — Shared project foundation

- Customer hierarchy enhancements.
- Multi-customer delivery scope.
- Project type configuration.
- Project lifecycle and approval architecture.
- Existing data compatibility.
- Customer 360° integration.

## Phase 2 — Project initiation and planning

- Project Request Center.
- Enhanced project wizard.
- Project templates.
- WBS enhancements.
- Scheduling.
- Milestones.
- Baselines.
- Commitment management.

## Phase 3 — Implementation and resource integration

- Implementation intake enhancements.
- Technical feasibility.
- Resource capacity.
- Resource allocation.
- Customer readiness.
- Cross-department collaboration.
- Technical execution.

## Phase 4 — Project governance and delivery control

- RAID enhancements.
- Change management.
- Requirements traceability.
- Deliverable management.
- Communication management.
- Project Control Center.

## Phase 5 — Quality and deployment integration

- Project-linked QA and UAT.
- Go-live readiness.
- Deployment integration.
- Production validation.
- Partial delivery.

## Phase 6 — Operational transition

- Hypercare.
- Formal Support handover.
- Support activation.
- Residual work transfer.
- Project closure.
- Post-implementation review.

## Phase 7 — Enterprise management capabilities

- Portfolio Management.
- Programs.
- Financial Management.
- Advanced analytics.
- Project Health Score.
- Executive dashboards.
- Project Manager Assistant.

## Phase 8 — Testing, optimization and production readiness

- End-to-end testing.
- Security testing.
- Permission testing.
- Migration testing.
- Performance testing.
- Regression testing.
- User acceptance testing.
- Deployment documentation.
- Rollback documentation.

Do not implement all phases simultaneously.

Identify technical dependencies and adjust the phase sequence when justified by repository findings.

---

# 39. Required documentation

Create and maintain the following documentation under:

`docs/project-management-enhancement/`

Required files:

- `00_CURRENT_STATE_ASSESSMENT.md`
- `01_FUNCTIONAL_GAP_ANALYSIS.md`
- `02_BUSINESS_REQUIREMENTS.md`
- `03_FUNCTIONAL_REQUIREMENTS.md`
- `04_TARGET_ARCHITECTURE.md`
- `05_DATABASE_DESIGN.md`
- `06_WORKFLOW_AND_STATE_TRANSITIONS.md`
- `07_MODULE_INTEGRATION_MATRIX.md`
- `08_UI_UX_SPECIFICATIONS.md`
- `09_ROLES_AND_PERMISSIONS.md`
- `10_API_SPECIFICATIONS.md`
- `11_DEVELOPMENT_BACKLOG.md`
- `12_IMPLEMENTATION_ROADMAP.md`
- `13_TEST_AND_ACCEPTANCE_PLAN.md`
- `14_MIGRATION_AND_ROLLBACK_PLAN.md`
- `15_DECISION_REGISTER.md`
- `16_IMPLEMENTATION_PROGRESS.md`
- `17_KNOWN_ISSUES_AND_TECHNICAL_DEBT.md`
- `18_RELEASE_NOTES.md`

Each requirement must have a unique identifier and traceability to:

- Business requirement.
- Functional requirement.
- Development epic.
- User story.
- Backend implementation.
- Frontend implementation.
- Database changes.
- Acceptance criteria.
- Test cases.
- Implementation status.

Maintain these documents throughout development.

---

# 40. Mandatory acceptance scenarios

The completed system must support at least the following scenarios:

1. Create an internal project without a customer.
2. Create a customer project covering multiple accounts.
3. Create a project covering multiple clients and branches.
4. Save and resume an incomplete project draft.
5. Convert an approved project request into an official project.
6. Prevent customer project execution without approved contractual authorization.
7. Create a project for an existing live customer without interrupting Support.
8. Apply a reusable project template.
9. Create hierarchical work packages and tasks.
10. Prevent circular task dependencies.
11. Establish an approved project baseline.
12. Submit a project to Implementation.
13. Partially accept Implementation scope.
14. Propose alternative delivery dates.
15. Validate resource capacity before commitment.
16. Protect existing Support operational coverage.
17. Request resources from another department.
18. Reject and resubmit a collaboration request.
19. Request rework after collaboration completion.
20. Track customer readiness prerequisites.
21. Identify customer-caused project delays.
22. Prevent execution of a blocked activity.
23. Approve and execute a significant Change Request.
24. Trace requirements to tasks and test cases.
25. Reject a deliverable that fails acceptance criteria.
26. Complete UAT for one delivery scope.
27. Prevent unauthorized deployment after failed mandatory UAT.
28. Deploy one branch while another remains under Implementation.
29. Execute a documented rollback.
30. Start configurable hypercare.
31. Transfer one installation to Support independently.
32. Conditionally accept a Support handover with residual tasks.
33. Preserve existing Support coverage during an upgrade.
34. Prevent project closure when mandatory gates remain incomplete.
35. Generate project health and progress calculations.
36. Detect missed commitments automatically.
37. Prevent unauthorized access to project financial information.
38. Prevent unauthorized customer portal data exposure.
39. Preserve existing historical records after migration.
40. Confirm existing Support ticketing and SLA functionality remains operational.

---

# 41. Definition of Done

A capability is considered completed only when:

- Business requirements are satisfied.
- Functional requirements are implemented.
- Database changes are applied and validated where required.
- Backend APIs are functional.
- Frontend functionality is connected to real APIs.
- Authorization is enforced.
- Workflow transitions are validated.
- Audit history is recorded.
- Notifications work where required.
- Error handling is implemented.
- Automated tests are passing.
- Acceptance criteria are verified.
- Documentation is updated.
- Existing functionality passes regression testing.

Do not report incomplete functionality as completed.

---

# 42. Development safeguards

Mandatory restrictions:

- Do not rebuild the existing system.
- Do not delete existing functional modules.
- Do not duplicate existing entities.
- Do not overwrite uncommitted user changes.
- Do not perform destructive database operations without approval.
- Do not reset existing migration history.
- Do not expose secrets or credentials.
- Do not introduce hardcoded business rules when configuration is required.
- Do not bypass permissions.
- Do not bypass workflow approval gates.
- Do not introduce breaking API changes without a compatibility plan.
- Do not deploy directly to production.
- Do not modify unrelated Support functionality.
- Do not introduce mock implementations as completed features.
- Do not assume source-level findings prove production runtime behavior.

Preserve existing customer, project, Implementation, ticketing, SLA, UAT, deployment and handover records.

---

# 43. Development progress reporting

At the end of every implementation phase, provide:

- Phase name.
- Completed requirements.
- Reused existing functionality.
- Enhanced functionality.
- Newly implemented functionality.
- Modified files.
- New database entities.
- Modified database entities.
- Migration revisions.
- API changes.
- Frontend changes.
- Permission changes.
- Tests executed.
- Test results.
- Known limitations.
- Outstanding decisions.
- Remaining work.
- Risks.
- Rollback instructions.
- Recommended next phase.

Update the implementation progress tracker.

Maintain sufficient documentation so another Codex session can continue development without losing context.

---

# 44. Initial execution instruction

Start with Phase 0 only.

Do not immediately implement all requested capabilities.

First:

1. Inspect the current Support Hub repository.
2. Review all previous discovery reports.
3. Review existing and uncommitted Project Management and Implementation changes.
4. Compare current functionality against every requirement in this prompt.
5. Identify functionality that should be reused.
6. Identify functionality that requires enhancement.
7. Identify genuinely missing functionality.
8. Identify database, workflow and architectural conflicts.
9. Identify business decisions that require product owner approval.
10. Produce the detailed gap analysis.
11. Produce the proposed target architecture.
12. Produce the prioritized implementation backlog.
13. Produce the migration and compatibility strategy.
14. Produce the proposed phase-by-phase development roadmap.

For every epic, provide:

- Epic identifier.
- Business objective.
- Current implementation status.
- Required enhancements.
- Affected modules.
- Database impact.
- API impact.
- Frontend impact.
- Dependencies.
- Estimated complexity.
- Risks.
- Acceptance criteria.
- Implementation priority.

Present the assessment and implementation plan for approval before modifying application code or database schemas.

The final objective is to evolve Support Hub into a unified Enterprise Project Management, Implementation and Service Delivery Management platform while preserving its existing operational stability.