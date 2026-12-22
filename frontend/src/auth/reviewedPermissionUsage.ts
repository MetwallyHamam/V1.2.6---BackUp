export type ReviewedPermissionUsage = {
  allows: string;
  locations: string[];
  scope?: string;
};

const changeLocations = ["Change Requests → Workflow actions", "Ticket details → Change Request workspace"];
const changeScope = "Requires change_request.view and access to the ticket. The current status, requested transition, and record version must be valid.";
const ticketLocations = ["Tickets → List and ticket details", "Support Workspace → Ticket queues"];
const shiftLocations = ["Shifts → Shift calendar and schedule", "API → Shift and shift-calendar lists"];
const assistantScope = "This filters tickets the user can already see under their ticket scope.";
const shiftScope = "The shift and calendar endpoints also require shift.view.";
const ticketEditLocations = ["Ticket details → Edit ticket"];
const ticketEditScope = "The user also needs ticket visibility and a current version. The ticket cannot be awaiting entitlement approval.";
const ticketField = (field: string): ReviewedPermissionUsage => ({
  allows: `Change ${field} on a ticket.`,
  locations: ticketEditLocations,
  scope: `Requires an applicable ticket edit scope. ${ticketEditScope}`,
});
const ticketEdit = (scope: string): ReviewedPermissionUsage => ({
  allows: `Edit ${scope}.`,
  locations: ticketEditLocations,
  scope: `${ticketEditScope} Each edited field must also be allowed by the applicable field permission.`,
});
const shiftEdit = (scope: string): ReviewedPermissionUsage => ({
  allows: `Edit ${scope}.`,
  locations: ["Shifts → Edit shift"],
  scope: "Published and approved shifts also require shift.edit.published. Shift eligibility and overlap checks still apply.",
});
const kpiScope = (scope: string): ReviewedPermissionUsage => ({
  allows: `Include ${scope} in the user's KPI reporting scope.`,
  locations: ["KPI Reviews → Employee and review selection"],
  scope: "The scope is restricted to active employees. Reviewing, submitting, and exporting are separate actions.",
});
const kpiExport: ReviewedPermissionUsage = {
  allows: "Export KPI reviews, comparisons, or finalized reports.",
  locations: ["KPI Reviews → Export", "API → KPI Excel and ZIP exports"],
  scope: "The export endpoints treat the three export grants as alternatives, then apply the user's separate KPI employee visibility scope.",
};
const usage = (allows: string, locations: string[], scope?: string): ReviewedPermissionUsage =>
  ({ allows, locations, scope });
const invoice = (allows: string, scope: string) =>
  usage(allows, ["Finance → Contract invoices"], scope);
const problem = (allows: string, scope = "Problem visibility and workflow rules still apply.") =>
  usage(allows, ["Problems → Problem workspace"], scope);
const incident = (allows: string, scope = "Incident visibility and workflow rules still apply.") =>
  usage(allows, ["Major Incidents → Incident workspace"], scope);
const operation = (allows: string, scope?: string) =>
  usage(allows, ["Internal Operations → Operation workspace"], scope);
const project = (allows: string, scope?: string) =>
  usage(allows, ["Projects → Project workspace"], scope);
const execution = (allows: string, scope = "Project and task access rules still apply.") =>
  usage(allows, ["Projects → Implementation execution"], scope);
const supportHandover = (allows: string, scope?: string) =>
  usage(allows, ["Projects → Support Handover"], scope);
const deliveryHandover = (allows: string, scope?: string) =>
  usage(allows, ["Project Handovers → Delivery onboarding"], scope);
const uat = (allows: string, scope?: string) =>
  usage(allows, ["UAT → Internal workspace"], scope);
const portalUat = (allows: string, scope = "Client and cycle access checks still apply.") =>
  usage(allows, ["Client Portal → UAT"], scope);
const onboarding = (allows: string, scope?: string) =>
  usage(allows, ["Onboarding"], scope);
const dashboard = (allows: string, scope?: string) =>
  usage(allows, ["Dashboards"], scope);
const analytics = (workspace: string, allows: string, scope = "Results are filtered by the matching analytics scope policy.") =>
  usage(allows, [workspace], scope);
const checklist = (allows: string, scope?: string) =>
  usage(allows, ["Service Checklists"], scope);
const shifts = (allows: string, scope?: string) =>
  usage(allows, ["Shifts"], scope);
const kpi = (allows: string, scope?: string) =>
  usage(allows, ["KPI Reviews"], scope);
const ticket = (allows: string, scope?: string) =>
  usage(allows, ["Tickets → Ticket details and actions"], scope);
const transition = (allows: string, scope?: string) =>
  ticket(allows, ["Ticket visibility, the base status permission, and workflow requirements still apply.", scope].filter(Boolean).join(" "));
const preTicket = (allows: string, scope?: string) =>
  usage(allows, ["Pre-Tickets"], scope);
const complaint = (allows: string, scope?: string) =>
  usage(allows, ["Complaints → Complaint workspace"], scope);
const assignment = (allows: string, scope?: string) =>
  usage(allows, ["Work Assignments"], scope);

export const reviewedPermissionUsage: Record<string, ReviewedPermissionUsage> = {
  "cross_department.history.view": {
    allows: "Read linked project details and implementation updates shared with Support.",
    locations: ["Tickets → Ticket details → Implementation history"],
    scope: "The user must have access to both the ticket and the linked project.",
  },
  "ticket.assign.team": {
    allows: "Assign or reassign team tickets, load eligible assignees, and update ticket followers.",
    locations: [
      "Tickets → Assignment and bulk assignment",
      "Ticket details → Assignment and followers",
      "Create Ticket → Assignee picker",
      "Support Workspace → Assignment controls",
    ],
    scope: "Ticket visibility, assignment eligibility, and workflow rules still apply.",
  },
  "visit.schedule": {
    allows: "Schedule or reschedule a visit with its current engineers or cancel a visit occurrence.",
    locations: ["Visit Operations → Visit Planner", "Visit Operations → Bulk visit actions"],
    scope: "Adding or changing engineers and creating assigned visits in bulk also requires visit.assign. Shift handling and conflict checks still apply.",
  },
  "visit.assign": {
    allows: "Assign, replace, or remove engineers while scheduling a visit, or create assigned visits in bulk.",
    locations: ["Visit Operations → Visit Planner → Engineer picker", "Visit Operations → Bulk visit actions"],
    scope: "Requires visit.schedule. Only active employee accounts can be assigned. Rescheduling with the same engineers does not require this grant.",
  },
  "ticket.assign.self": {
    allows: "Use Assign to me to claim a visible ticket, or take ownership when starting work from a shared assignment.",
    locations: ["Tickets → Assign to me", "Ticket details → Assign to me", "Support Workspace → Claim"],
    scope: "Claiming requires an active employee account. A ticket already assigned to another individual engineer cannot be taken through Claim.",
  },
  "visit.occurrence.complete": {
    allows: "Start, complete, or reopen a visit occurrence.",
    locations: ["Visit Operations → Visit Planner → Evidence and completion"],
    scope: "Completing a visit requires a valid visit document. Visit state, version, and entitlement balance can also affect completion.",
  },
  "entitlement_approval.view": {
    allows: "Read entitlement exception approval requests and use the approval reminder endpoint.",
    locations: ["Tickets → Approvals", "Home → Approval queue", "My Workspace → Pending approvals"],
    scope: "Recording a decision requires Approve or deny entitlement requests. My Workspace also checks that decision permission before loading the widget.",
  },
  "entitlement_approval.decide": {
    allows: "Approve or deny pending entitlement exceptions, revoke approvals, and expire overdue requests.",
    locations: ["Tickets → Approvals", "Home → Approval queue", "My Workspace → Pending approvals"],
    scope: "Viewing the approval list requires entitlement_approval.view. Decisions must be made before the deadline. Approval groups and separation of requester and approver apply, with a configuration administrator exception.",
  },
  "change_request.create": {
    allows: "Create the structured Change Request details for an eligible ticket.",
    locations: ["Ticket details → Change Request workspace → Create details"],
    scope: "Requires change_request.view and access to the ticket. Updating existing details uses change_request.assess.",
  },
  "change_request.plan": {
    allows: "Move a change to Planned or Pending Deployment.",
    locations: changeLocations,
    scope: `${changeScope} Planning requires implementation, rollback, and test plans plus dates. Pending Deployment requires a deployment environment.`,
  },
  "change_request.implement": {
    allows: "Move a change to Implementing or record the workflow status as Failed.",
    locations: changeLocations,
    scope: `${changeScope} When planned dates exist, the implementation window must end after it starts.`,
  },
  "change_request.validate": {
    allows: "Move a change to Validation.",
    locations: changeLocations,
    scope: changeScope,
  },
  "change_request.complete": {
    allows: "Move a change to Completed.",
    locations: changeLocations,
    scope: `${changeScope} Completion requires deployment requirements, readiness checks, a successful outcome, an implementation date, and validation results.`,
  },
  "change_request.rollback": {
    allows: "Record a change as Rolled Back in the workflow.",
    locations: changeLocations,
    scope: changeScope,
  },
  "complaint.view.all": {
    allows: "See all complaints in the complaint list, including items assigned to other people and teams.",
    locations: ["Complaints → Complaint list", "Ticket details → Linked complaint information"],
    scope: "Individual complaint details and actions still enforce handler or team membership unless the user has complaint.manage.",
  },
  "complaint.manage": {
    allows: "See all complaints and pass the complaint record-access check without being its handler or a member of its assigned team.",
    locations: ["Complaints → Complaint list and details", "Ticket details → Linked complaint information"],
    scope: "Posting updates, changing status, and sending tracking links still require their own action permissions.",
  },
  "complaint.update": {
    allows: "Add an internal note or a public update to a complaint.",
    locations: ["API → Add complaint activity"],
    scope: "The user must also be the handler, belong to the assigned team, or have complaint.manage.",
  },
  "complaint.status.change": {
    allows: "Move a complaint to another allowed status.",
    locations: ["Complaints → Complaint details → Status"],
    scope: "Complaint record access and the current record version are required. Closing or reopening requires a note.",
  },
  "implementation.private_history.view": {
    allows: "See private project events in addition to the shared events returned by the project collaboration panel.",
    locations: ["Projects → Project workspace → Collaboration"],
    scope: "Opening collaboration requires cross_department.request.create and access to the project. The ticket’s Implementation history panel still returns only Support-shared events.",
  },
  "cross_department.request.create": {
    allows: "Open the project collaboration panel, view its requests and shared history, and request action from another department.",
    locations: ["Projects → Project workspace → Collaboration → Request"],
    scope: "Requires project access. The requesting department must be the user's own unless they have project.manage, and the receiving department must be different.",
  },
  "cross_department.request.respond": {
    allows: "Accept, propose a response, return, reject, or complete a collaboration request according to its current state.",
    locations: ["API → Respond to a project collaboration request"],
    scope: "Requires project access and membership in the requested department unless the user has project.manage. An assigned owner must belong to the requested department.",
  },
  "cross_department.event.publish": {
    allows: "Publish a project timeline event with private, department-shared, or Support-shared visibility.",
    locations: ["Projects → Project workspace → Collaboration → Publish update"],
    scope: "Requires project access. A linked ticket must be visible to the user and belong to the same client as the project.",
  },
  "cross_department.ticket_link.manage": {
    allows: "Create an approved relationship between a project and a support ticket and record it in the collaboration history.",
    locations: ["Projects → Project workspace → Collaboration → Link ticket"],
    scope: "Requires access to both the project and the ticket. Both records must belong to the same client.",
  },
  "internal_operation.manage": {
    allows: "Access operations beyond personal assignments, perform manager-only edits and transitions, and preview or apply a schedule-generation batch.",
    locations: ["Internal Operations → Operation workspace", "Internal Operations → Schedule generator"],
    scope: "The operations API still checks the relevant view or transition permission and validates operation state and scheduling rules.",
  },
  "ticket.view.own": {
    allows: "See tickets the user created or is individually assigned to.",
    locations: ticketLocations,
    scope: "This scope combines with any further team or department scope granted to the employee.",
  },
  "ticket.view.team": {
    allows: "See tickets assigned or routed to active teams the user belongs to or leads.",
    locations: ticketLocations,
    scope: "Team membership or leadership is checked against active support teams.",
  },
  "ticket.view.department": {
    allows: "See tickets routed to the user's department.",
    locations: ticketLocations,
    scope: "This checks the ticket's routed department. Client ownership by the department does not grant access to its tickets through this permission.",
  },
  "ticket.view.all": {
    allows: "View tickets across teams and departments.",
    locations: ticketLocations,
    scope: "This bypasses the own, team, and department visibility filters in the shared ticket access check. List filters and action-specific permissions still apply.",
  },
  "support_assistant.queue.view": {
    allows: "Open the queue of visible open tickets without an individual assignee, including tickets assigned to the shared intake account.",
    locations: ["Support Workspace → Queue"],
    scope: assistantScope,
  },
  "support_assistant.mine.view": {
    allows: "Open My Tickets and Resolved, and query missing-resolution tickets. My Tickets and missing-resolution are limited to the current assignee; Resolved uses the user's broader ticket scope.",
    locations: ["Support Workspace → My Tickets and Resolved", "My Workspace → Support ticket counts"],
    scope: `${assistantScope} Some shortcuts apply additional filters or require more permissions.`,
  },
  "support_assistant.backlog.view": {
    allows: "Open the backlog of tickets assigned to the current user.",
    locations: ["Support Workspace → Backlog"],
    scope: `${assistantScope} The backlog defaults to open tickets when a status is not specified.`,
  },
  "support_assistant.sla_risk.view": {
    allows: "View open tickets with a running resolution SLA that has reached at least half of its target time.",
    locations: ["Support Workspace → SLA Risk", "My Workspace → Support ticket counts"],
    scope: assistantScope,
  },
  "support_assistant.follow_up.view": {
    allows: "View the open follow-up queue and mark or unmark a visible ticket for follow-up.",
    locations: ["Support Workspace → Follow-up queue and ticket follow-up control", "My Workspace → Support ticket counts"],
    scope: `${assistantScope} Changing the follow-up flag also requires the current ticket version.`,
  },
  "shift.view": {
    allows: "Open shift calendar and list endpoints and read scheduling reference data such as shift types, patterns, and rosters. It includes visibility of the user's own shifts.",
    locations: [...shiftLocations, "My Workspace → Upcoming shifts"],
    scope: "Additional view scopes can widen the calendar to team, department, or all shifts.",
  },
  "shift.view.own": {
    allows: "Include the user's own assigned shifts in visible shift results.",
    locations: shiftLocations,
    scope: `${shiftScope} The base permission already includes own shifts in those endpoints.`,
  },
  "shift.view.team": {
    allows: "Include shifts for members of support teams the user belongs to.",
    locations: shiftLocations,
    scope: `${shiftScope} The query uses support-team membership records.`,
  },
  "shift.view.department": {
    allows: "Include shifts for users whose department matches the current user's department.",
    locations: shiftLocations,
    scope: `${shiftScope} The user must have a department for this scope to apply.`,
  },
  "shift.view.all": {
    allows: "Include shifts across all teams and departments.",
    locations: shiftLocations,
    scope: `${shiftScope} Date and employee filters still narrow the calendar when selected.`,
  },
  "shift.presence.view": {
    allows: "See employee presence indicators derived from recent activity in the shift calendar.",
    locations: ["Shifts → Shift calendar → Presence indicators"],
    scope: "The calendar still requires shift.view and only includes presence for shifts visible under the user's shift scope.",
  },
  "work_assignment.claim": {
    allows: "Claim an unowned assignment in the user's department and become its owner.",
    locations: ["Work Assignments → Queue → Claim", "API → Claim assignment"],
    scope: "The assignment must be in Assigned status. Opening the Queue list also requires work_assignment.view.department.",
  },
  "work_assignment.view.department": {
    allows: "Read assignments in the user's department, including the Team and Queue lists.",
    locations: ["Work Assignments → Team and Queue", "Work Assignments → Assignment details"],
    scope: "Queue only lists unowned assignments in Assigned status. Claiming or changing assignments requires separate permissions.",
  },
  "work_assignment.view.all": {
    allows: "Read assignment details across departments and request the All assignment scope from the API.",
    locations: ["Work Assignments → Assignment details", "API → Work assignments with scope ALL"],
    scope: "The Team and Queue list options explicitly check work_assignment.view.department.",
  },
  "workspace.admin.access": {
    allows: "Open the Administration workspace and restrict the employee's navigation to its allowed sections.",
    locations: ["Administration workspace", "Employee navigation and login landing"],
    scope: "Each administration section checks its own permissions. Operational Attention and Support Now are blocked for this workspace.",
  },
  "ticket.delete.request": {
    allows: "Submit a ticket deletion request, including requests for multiple tickets in one action.",
    locations: ["Tickets → Bulk deletion request", "API → Ticket deletion requests"],
    scope: "The submitted tickets must be visible to the requester. Bulk requests cannot include archived tickets. Reviewing or approving deletion uses a separate permission.",
  },
  "ticket.delete.approve": {
    allows: "List deletion requests, approve them to move tickets to Trash, or reject them.",
    locations: ["Tickets → Approvals → Deletion requests"],
    scope: "The request list includes ticket numbers and subjects. To decide a request, the approver must be able to access the ticket and must be different from the requester.",
  },
  "ticket.trash.view": {
    allows: "Open the archived ticket list.",
    locations: ["Tickets → Trash"],
    scope: "The list is limited to tickets the user can already see. Restoring a ticket requires ticket.trash.restore.",
  },
  "ticket.trash.restore": {
    allows: "Restore an archived ticket from Trash to the regular ticket list.",
    locations: ["Tickets → Trash → Restore", "API → Restore archived ticket"],
    scope: "Requires access to the ticket and its current record version. Opening the Trash tab also requires ticket.trash.view.",
  },
  "profile.manage": {
    allows: "Create, edit, and clone profiles; change their permission lists; and assign or remove profiles for users.",
    locations: ["Administration → Profiles & Privileges", "User management → Profile assignments and effective access"],
    scope: "Changing a shared profile changes the profile grants for its assigned users. Active dates, overrides, and record scope still determine each user's effective access.",
  },
  "user.manage": {
    allows: "List and manage user accounts, reset user passwords, and manage departments, department memberships, and reporting lines.",
    locations: ["Administration → Users", "Administration → Hierarchy Configuration"],
    scope: "Profile assignment and permission changes are handled by profile.manage.",
  },
  "permission.grant.in_context": {
    allows: "Review access requests, approve a time-limited grant for an individual, deny a request, or authorize a grant directly to the requester's shared profile.",
    locations: ["Administration → Access Requests", "Permission lock → In-context grant"],
    scope: "Approvals require the approver to hold the requested permission and confirm their password. Self-approval and high-risk in-context grants are blocked. A direct profile grant affects other users assigned to that profile.",
  },
  "maintenance.view": {
    allows: "View configured maintenance schedules and recent maintenance job runs.",
    locations: ["Administration → Maintenance"],
    scope: "Creating schedules and running jobs have separate permissions.",
  },
  "maintenance.manage": {
    allows: "Create and update maintenance schedules, including job type, timing, enabled state, and retention options.",
    locations: ["Administration → Maintenance → Schedules"],
    scope: "The UI requires maintenance.view to open the page. Editing a schedule requires its current version.",
  },
  "maintenance.run": {
    allows: "Start a maintenance job manually using the selected job type and retention settings.",
    locations: ["Administration → Maintenance → Run"],
    scope: "The UI requires maintenance.view to open the page. A manual run executes the selected job immediately.",
  },
  "ticket.edit.all": ticketEdit("tickets across assignment scopes"),
  "ticket.edit.own": ticketEdit("tickets the user created"),
  "ticket.edit.assigned": ticketEdit("tickets individually assigned to the user"),
  "ticket.edit.team": ticketEdit("tickets assigned to a team the user belongs to"),
  "ticket.edit.subject": ticketField("the subject"),
  "ticket.edit.description": ticketField("the description"),
  "ticket.edit.due_date": ticketField("the due date"),
  "ticket.change.contract": ticketField("the selected contract"),
  "ticket.change.priority": ticketField("the priority"),
  "ticket.edit.classification": ticketField("classification fields such as product, category, impact, and urgency"),
  "shift.edit.all": shiftEdit("shifts across assignment scopes"),
  "shift.edit.own": shiftEdit("shifts assigned to the current user"),
  "shift.edit.team": shiftEdit("shifts for employees in a support team shared with the user"),
  "shift.edit.published": {
    allows: "Edit a shift whose status is Published or Approved.",
    locations: ["Shifts → Edit shift"],
    scope: "This is an additional requirement on top of the applicable shift edit scope.",
  },
  "kpi.view.all": kpiScope("all active employees"),
  "kpi.view.department": kpiScope("employees in the user's department and direct reports"),
  "kpi.view.team": kpiScope("members of active support teams led by the user"),
  "kpi.export.all": kpiExport,
  "kpi.export.department": kpiExport,
  "kpi.export.team": kpiExport,
  "kpi.review.team": {
    allows: "Mark an in-scope KPI review as Reviewed. The same grant also qualifies the user to delete an unsubmitted draft when the draft-deletion rules allow it.",
    locations: ["KPI Reviews → Review workflow"],
    scope: "Manual ratings must be complete before review. Draft deletion is blocked once the review has been submitted or linked to a submission container.",
  },
  "kpi.approve": {
    allows: "Move an in-scope Reviewed KPI review to Approved.",
    locations: ["KPI Reviews → Approval workflow"],
    scope: "The review must be in a compatible workflow state and the employee must be within the user's KPI scope.",
  },
  "kpi.finalize": {
    allows: "Move an in-scope Approved KPI review to Finalized.",
    locations: ["KPI Reviews → Finalization workflow"],
    scope: "The review must be in a compatible workflow state and the employee must be within the user's KPI scope.",
  },
  "kpi.hr.view_submitted": {
    allows: "Read the list of submitted KPI reviews in the HR workflow.",
    locations: ["KPI Reviews → HR submitted reviews"],
    scope: "The submitted list filters on workflow status. Recording HR acknowledgement requires kpi.hr.acknowledge.",
  },
  "kpi.batch.view": {
    allows: "List KPI submission batches and their versions, status, and employee counts.",
    locations: ["KPI Reviews → Submission batches"],
    scope: "Creating a batch or exporting reports has separate permission checks.",
  },
  "audit.view": usage("Read audit log records.", ["Administration → Audit Logs"]),
  "client_access.view": usage(
    "List a client's saved access records and their metadata.",
    ["Clients → Edit client → Client access"],
    "Revealing a saved password requires client_access.reveal.",
  ),
  "client_access.reveal": usage(
    "Reveal a stored password for a specific client access record.",
    ["Clients → Edit client → Client access → Reveal"],
    "The record must belong to the specified client and contain a password. The reveal is audited.",
  ),
  "client_access.manage": usage(
    "Create and update client access records, including saved credentials.",
    ["Clients → Edit client → Client access"],
    "Listing records and revealing saved passwords use separate permissions.",
  ),
  "client.view": usage(
    "Read clients, their hierarchy, branches, locations, contacts, accounts, and related CRM catalogs.",
    ["Clients", "CRM and ticket selectors", "Customer structure APIs"],
    "Some pages and actions check additional permissions.",
  ),
  "client.branch.create": usage(
    "Create a branch for a client in your scope.",
    ["Create ticket → Branch / site"],
  ),
  "client.manage": usage(
    "Create and edit clients, branches, locations, accounts, and organizations. Also maintain selected CRM catalogs and update customer department policies.",
    ["Clients → Add or Edit client", "CRM Catalogs", "Customer Structure"],
    "The grant also covers bulk country and organization assignment and the finance client activation endpoint. Deleting clients and revealing access passwords are separate.",
  ),
  "client.delete": usage(
    "Delete a client through the client deletion endpoint.",
    ["Clients → Delete client"],
    "Parent clients with children cannot be deleted.",
  ),
  "client.profile.view": usage(
    "View the internal Client Profile and preview its report.",
    ["Clients → Client Profile"],
    "Exporting the profile report uses report.export.",
  ),
  "contact.link_existing": usage(
    "Search existing contacts and link one to a client.",
    ["Clients → Edit client → Contacts"],
    "Editing the contact record itself uses contact.manage.",
  ),
  "contact.manage": usage("Create and edit contact records.", ["Clients → Edit client → Contacts"]),
  "contract.view": usage(
    "Read contract details, coverage, usage, lifecycle information, documents, and SLA and calendar configuration.",
    ["Contracts → Contract workspace", "API → Ticket and contract SLA views"],
    "Contract and ticket record access still apply where the endpoints enforce them.",
  ),
  "contract.delete": usage(
    "Delete a contract the user can access.",
    ["Contracts → Delete contract"],
    "A contract referenced by a ticket cannot be deleted. The system directs the user to terminate it instead.",
  ),
  "contract.manage": usage(
    "Manage contracts, coverage, bulk assignments, renewal opportunities, documents, and SLA policies or targets.",
    ["Contracts → Contract workspace", "Contracts → SLA and renewals", "Client onboarding → Contract from template"],
    "The same grant covers calendar schedule updates and lifecycle transitions. Record access and contractual workflow conditions still apply.",
  ),
  "contract.template.view": usage(
    "List contract templates and template types and preview their contents.",
    ["Contract Templates", "Contracts → Template preview"],
  ),
  "contract.template.manage": usage(
    "Create, edit, or clone contract templates, maintain their types, and set a default template.",
    ["Contract Templates", "Contracts → Save as template"],
  ),
  "contract.template.apply": usage(
    "Apply a contract template to an existing contract.",
    ["Contracts → Apply template"],
    "Viewing templates and creating a new contract from one have separate permission checks.",
  ),
  "contract.notification_rules.manage": usage(
    "Configure contract expiration notifications, select recipients, and inspect delivery history.",
    ["Contracts → Notification settings"],
  ),
  "finance.dashboard.view": usage("View the financial dashboard.", ["Finance → Dashboard"]),
  "finance.view": usage(
    "View ticket finance data, contract billing profiles, schedules, invoices, receipts, payments, and client statements.",
    ["Finance workspace", "Contract finance", "Client finance statements"],
  ),
  "finance.manage": usage(
    "Record ticket finance decisions, ledger entries, and payments. Manage contract billing profiles, adjustment reasons, schedules, receipts, and receipt allocations.",
    ["Finance workspace", "Contract finance"],
    "Invoice creation, editing, confirmation, cancellation, and collection use distinct permissions.",
  ),
  "finance.invoice.create": invoice(
    "Create a contract invoice or eligible credit document.",
    "Currency and dates must be valid. A linked billing schedule or reversed invoice must belong to the contract.",
  ),
  "finance.invoice.edit": invoice(
    "Edit an uncollected draft, issued, or disputed invoice.",
    "Collection activity locks invoice edits.",
  ),
  "finance.invoice.confirm": invoice(
    "Confirm a draft invoice and move it to Issued.",
    "Only draft invoices can be confirmed.",
  ),
  "finance.invoice.cancel": invoice(
    "Cancel an invoice.",
    "Cancelled invoices and invoices with collections cannot be cancelled again or reversed through this action.",
  ),
  "finance.payment.collect": invoice(
    "Record a payment collection against an invoice.",
    "The invoice must belong to the contract and be confirmed and eligible for collection.",
  ),
  "news.view": usage(
    "Read available news posts, images, and comments, and interact with posts through likes, comments, polls, and supported post actions.",
    ["News feed"],
  ),
  "news.create": usage(
    "Compose news posts and edit or attach images to eligible posts.",
    ["News → Composer"],
    "Editing another author's post requires news.manage. Publishing needs news.publish.",
  ),
  "news.manage": usage(
    "Edit or delete news posts and manage their images, including posts written by another user.",
    ["News → Manage posts"],
    "Publishing and unpublishing use news.publish.",
  ),
  "news.publish": usage(
    "Publish or unpublish a news post.",
    ["News → Publish or unpublish"],
    "A template must first be used to create a post before it can be published.",
  ),
  "knowledge.create": usage(
    "Create or edit knowledge articles and manage URL and file resources on eligible articles.",
    ["Knowledge Base → Article editor"],
    "Publishing, unpublishing, and article deletion use knowledge.approve.",
  ),
  "knowledge.approve": usage(
    "Publish, unpublish, or delete knowledge articles and maintain download categories.",
    ["Knowledge Base → Publishing and download categories"],
  ),
  "knowledge.view": usage(
    "Read knowledge categories, article versions, recommendations, and ticket links. The grant also gates linking and unlinking articles and applying an article resolution.",
    ["Knowledge Base", "Ticket details → Knowledge recommendations"],
    "Ticket and article access checks still apply to ticket-linked actions.",
  ),
  "report.view": usage(
    "Open Reports Center, load available report filters, and run permitted reports.",
    ["Reports Center"],
    "Individual reports can have additional checks. File exports use report.export.",
  ),
  "report.export": usage(
    "Export operational, ticket, agent KPI, client profile, and finance statement reports. Also list and edit ticket report drafts.",
    ["Reports Center → Export", "Ticket details → Ticket reports", "Client Profile → Report export"],
    "Publishing and managing external links also require their dedicated ticket report permissions.",
  ),
  "ticket_report.publish": usage(
    "Publish a ticket report as a new immutable version.",
    ["Tickets → Reports → Publish"],
    "Requires report.export and access to the report's ticket. The report type must match the ticket.",
  ),
  "ticket_report.share.manage": usage(
    "List, create, and revoke external links to published ticket reports.",
    ["Tickets → Reports → Share"],
    "Requires report.export and access to the report's ticket. Creating an external link exposes the published report through that link.",
  ),
  "change_request.view": usage(
    "View and export the Change Request portfolio, read structured details, history, and approvals, and pass the base check for editing or transitioning a change.",
    changeLocations,
    "Ticket access is required. Editing and each workflow transition have additional permission checks.",
  ),
  "change_request.assess": usage(
    "Edit existing structured change details, request approval, list eligible approvers, and perform assessment, approval-request, or cancellation transitions.",
    changeLocations,
    `${changeScope} Requesting approval requires a qualified approver and no pending approval cycle.`,
  ),
  "change_request.approve": usage(
    "Record an approval decision and qualify for the Approved or Rejected workflow transitions.",
    changeLocations,
    "The workflow checks ticket access, version, and the latest recorded approval decision. Performing the transition also requires change_request.view.",
  ),
  "problem.view": problem("Read Problems, related tickets, root causes, changes, knowledge, comments, tasks, history, and attachments. The grant also allows portfolio export."),
  "problem.create": problem("Create a Problem directly or from a Major Incident."),
  "problem.edit": problem("Edit an existing Problem, perform allowed transitions, link Changes, and manage comments, tasks, and attachments.", "Ownership changes, closure, reopening, and root-cause transitions require additional permissions."),
  "problem.assign": problem("Change the Problem owner or owner team.", "Requires problem.edit, visibility of the Problem, and its current version."),
  "problem.close": problem("Move an eligible Problem to Closed.", "Requires problem.edit, a valid transition and current version, and root-cause and permanent-fix summaries."),
  "problem.reopen": problem("Transition a closed or cancelled Problem when the workflow allows it.", "Requires problem.edit, Problem visibility, and a valid transition."),
  "problem.identify_root_cause": problem("Record root causes and authorize the transition to Root Cause Identified or Known Error.", "The transition still requires problem.edit, Problem visibility, and a valid workflow transition."),
  "problem.link_ticket": problem("Link or unlink tickets on a Problem."),
  "problem.publish_known_error": problem("Link knowledge to a Problem or create a knowledge draft for a known error."),
  "major_incident.view": incident("Read Major Incidents, updates, linked tickets, impacts, scopes, and problems. The same grant allows portfolio export."),
  "major_incident.declare": incident("Declare a Major Incident from an eligible support ticket."),
  "major_incident.command": incident("Edit incident details, drive the incident workflow, replace impact scopes, and link or record a commitment to a follow-up Problem.", "Restoring service and closing also require their respective transition permissions."),
  "major_incident.restore_service": incident("Mark a Major Incident as Service Restored.", "Requires major_incident.command, a valid transition, and a linked Problem or a follow-up Problem owner and due date."),
  "major_incident.close": incident("Close a Major Incident.", "Requires major_incident.command, a valid transition, a resolution summary, and a post-incident review."),
  "major_incident.publish_update": incident("Publish a Major Incident update."),
  "major_incident.link_ticket": incident("Link and unlink tickets on a Major Incident."),
  "internal_operation.view": operation("Read visible internal operations and the engineers, clients, types, and templates used by the workspace.", "Operation visibility considers assignment, creator, HR department scope, or management permission."),
  "internal_operation.create": operation("Create an internal operation."),
  "internal_operation.comment": operation("Add a comment to an accessible internal operation."),
  "internal_operation.document.download": operation("Download a document attached to an accessible internal operation."),
  "internal_operation.document.upload": operation("Upload a document to an accessible internal operation."),
  "internal_operation.schedule": operation("Update the operation schedule through its dedicated scheduling action."),
  "internal_operation.template.manage": operation("Create, edit, delete, and apply internal-operation templates."),
  "internal_operation.transition": operation("Update operation details or move an accessible operation through its workflow.", "Management permission can be required for certain edits and status changes."),
  "internal_operation.type.manage": operation("Create, edit, or delete internal-operation types."),
  "visit.entitlement.view": usage("Read visit types, entitlements, occurrences, summaries, and the visit planner and workload.", ["Visit Operations → Visit Planner and entitlement views"]),
  "visit.entitlement.manage": usage("Maintain visit types, create entitlements in single or bulk operations, add ledger entries, and view generation exceptions.", ["Visit Operations → Entitlements and visit types"]),
  "visit.occurrence.generate": usage("Generate planned visit occurrences from an entitlement.", ["Visit Operations → Entitlement → Generate visits"]),
  "visit.field.create.self": usage("Choose a client and submit a field visit request for yourself. The same grant permits evidence uploads on visits assigned to you.", ["Request Field Visit", "My field visits → Attach document"], "Available clients and request details must pass the field visit rules."),
  "visit.document.download": usage("List and download documents attached to a visit occurrence.", ["Visit Operations → Visit evidence"]),
  "visit.document.upload": usage("Upload evidence documents for a visit occurrence.", ["Visit Operations → Evidence and completion"], "An employee can also attach evidence to their own assigned field visit using visit.field.create.self."),
  "visit.override_conflict": usage("Authorize a visit scheduling conflict when recording a reason.", ["Visit Operations → Visit Planner → Scheduling conflict"], "The scheduling action still requires visit.schedule and an override reason."),
  "project.portfolio.view": project("Open the project portfolio and read project plans, delivery scopes, summaries, schedule baselines, registers, and delivery readiness.", "Project visibility is governed by the user's project scope."),
  "project.create": project("Create projects and create, save, or discard project wizard drafts. Also preview the wizard's contract coverage."),
  "project.manage": project("Qualify for broader project management scope and authorize project status transitions and decisions on milestone revisions or register entries.", "Project access, workflow state, and operation-specific requirements still apply."),
  "project.manage.assigned": project("Qualify for management of assigned projects. This grant can also satisfy part of the limited project-client onboarding permission check.", "The onboarding route checks additional project permissions and department restrictions."),
  "project.assignment.request": project("Send an implementation assignment request and resubmit an eligible returned request."),
  "project.assignment.respond": project("Open the implementation assignment inbox, respond to requests, and qualify for team delivery and capacity-plan views."),
  "implementation.task.view": execution("Read implementation tasks, dependencies, and the user's My Work queue."),
  "implementation.task.manage": execution("Create planned implementation tasks."),
  "implementation.task.assign": execution("Change implementation task owners, load eligible owner options, and access team delivery and capacity-plan views."),
  "implementation.task.execute": execution("Start and progress assigned implementation tasks, including submitting work for review.", "The task action endpoint checks that the task is assigned to the user and that the transition is allowed."),
  "implementation.task.review": execution("Review a task, return it or approve it when eligible, and access delivery submission and attention actions.", "The task must be in Review for an approval or return decision."),
  "implementation.task.worklog": execution("Record work time and start or stop a task timer."),
  "implementation.task.evidence.create": execution("Add evidence to an implementation task."),
  "implementation.task.blocker.manage": execution("Report and resolve blockers on implementation tasks."),
  "implementation.unplanned.create": execution("Create an unplanned work item for implementation."),
  "implementation.unplanned.approve": execution("Approve or reject pending unplanned work.", "The task must be unplanned and have a pending approval."),
  "handover.view": supportHandover("Read the project handover and routing information."),
  "handover.prepare": supportHandover("Initialize a handover, set its routing, update checklist items and stabilization details, and add or close residual items."),
  "handover.submit": supportHandover("Submit a prepared handover for receiving-team review."),
  "handover.review": supportHandover("Open the review inbox and record a receiving-team decision.", "The API checks receiving scope. Acceptance requires handover.accept in addition to review access."),
  "handover.accept": supportHandover("Accept or conditionally accept a Support handover.", "Requires handover.review, receiving-team scope, and valid handover state."),
  "handover.activate_support": supportHandover("Activate support for an eligible handover or complete the stabilization phase."),
  "project_handover.view": deliveryHandover("List and open project handovers, list project managers, and download handover documents."),
  "project_handover.manage": deliveryHandover("Create project handovers and project manager records, add comments and documents, and load product and delivery scope catalogs."),
  "project_handover.edit_pending": deliveryHandover("Update a pending handover and load its delivery scope catalog.", "The handover must be in a state that accepts changes."),
  "project_handover.client.lookup": deliveryHandover("Look up clients available to delivery onboarding."),
  "project_handover.client.create": deliveryHandover("Load onboarding options and create a delivery client through the handover onboarding workflow."),
  "project_handover.client_access.create": deliveryHandover("Add a client access record during handover onboarding."),
  "project_handover.contact.create": deliveryHandover("Create a client contact during handover onboarding."),
  "project_handover.contract_template.apply": deliveryHandover("Load template scope selections for the delivery contract onboarding workflow."),
  "project_handover.engineer.lookup": deliveryHandover("Look up eligible engineers for delivery onboarding."),
  "onboarding.assign": onboarding("Assign, replace, and unassign onboarding plans and load employee, mentor, bundle, and template options."),
  "onboarding.item.override": onboarding("Access the override workflow for onboarding items. It also broadens plan visibility in the progress APIs."),
  "onboarding.progress.view.team": onboarding("View onboarding progress for direct reports.", "Self and mentor access can apply separately."),
  "onboarding.progress.view.department": onboarding("View onboarding progress for employees in departments included by the department scope.", "The user must have a department for department scope to apply."),
  "onboarding.view.own": onboarding("Show the My Onboarding entry in navigation.", "Personal plan and item APIs evaluate the current user's assignment and access."),
  "onboarding.category.manage": onboarding("Create, edit, and delete onboarding categories."),
  "onboarding.material.manage": onboarding("Create, edit, and remove onboarding materials and associated resources."),
  "onboarding.template.manage": onboarding("Maintain onboarding templates and bundles, including template deactivation."),
  "uat.view": uat("Read internal UAT plans and cycles, test libraries, results, comments, evidence, sign-off, and attempts. Also generate supported UAT exports and manage personal saved views."),
  "uat.cycle.manage": uat("Create, activate, and maintain plans and cycles, assign testers, manage tests and issue evidence, configure portal access, and issue or revoke UAT sharing links."),
  "uat.library.manage": uat("Import and maintain reusable test cases, checklist categories, and versioned templates."),
  "uat.test.execute": uat("Run tests, progress test workflow, add internal comments and evidence, and create defect tickets."),
  "uat.progress.view": uat("Read UAT progress records."),
  "uat.progress.manage": uat("Create and update UAT progress records."),
  "uat.signoff.request": uat("Request UAT sign-off for an eligible cycle."),
  "uat.signoff.approve": uat("Record an approval decision on an eligible UAT sign-off."),
  "uat.signoff.reject": uat("Record a rejection decision on an eligible UAT sign-off."),
  "uat.portal.view": portalUat("Open client UAT plans and cycles, read results and sign-off, and use the portal's plan-report and issue workflows, including their comments and evidence."),
  "uat.portal.comment": portalUat("Add a comment to a portal UAT test."),
  "uat.portal.evidence": portalUat("Upload evidence for a portal UAT test."),
  "uat.portal.execute": portalUat("Execute a client UAT test and move it through permitted workflow steps."),
  "uat.portal.create_ticket": portalUat("Create a support defect ticket from a client UAT test."),
  "uat.portal.signoff": portalUat("Record the client's UAT sign-off decision."),
  "analytics.dictionary.view": analytics("Analytics → KPI dictionary", "Read KPI definitions and scope policy.", "KPI records are served by each analytics workspace's own access rules."),
  "analytics.project.view": analytics("Project Analytics", "Read the Project Management analytics audience's metrics."),
  "analytics.implementation.view": analytics("Implementation Analytics", "Read the Implementation analytics audience's metrics."),
  "analytics.support_readiness.view": analytics("Support Readiness", "Read the Support Readiness analytics audience's metrics."),
  "analytics.executive.view": analytics("Executive analytics", "Read executive project and delivery analytics and qualify for global analytics scope."),
  "dashboard.agent": dashboard("Access agent dashboard data, including personal ticket and performance views."),
  "dashboard.manager": dashboard("Access manager dashboard data and operational reporting, including department structures, achievements, and feedback metrics."),
  "dashboard.executive": dashboard("Access executive management dashboard data and the executive reporting views gated by this permission."),
  "dashboard.customize.own": dashboard("Save or reset personal customization of the executive or top management dashboard.", "The dashboard's governed assignment still determines which widgets are available."),
  "dashboard.manage_widgets": dashboard("Manage dashboard templates, assignments, profile dashboard access, and report definitions. Preview effective widget configurations and scenarios."),
  "dashboard.online_engineers.view": dashboard("View the online engineers panel or its underlying presence data."),
  "topmanagementdashboard.view": usage("Open the Top Management dashboard.", ["Top Management dashboard"], "Individual widgets and data sources can have their own scope rules."),
  "configuration.manage": usage(
    "Manage system and module settings, including ticket forms and catalogs, escalation rules, notifications, storage, backups, and email and API integrations.",
    ["Administration → System Operations", "CRM and ticket configuration panels", "API → System and integration administration"],
    "This grant is broad. It also gates manual scheduler and delivery actions and several administrative reporting endpoints.",
  ),
  "data_migration.manage": usage("Upload and preview migration jobs, review or export errors, and confirm imports.", ["Administration → Imports"]),
  "feature_policy.view": usage("List feature policies and preview the effective policy.", ["Administration → Feature policies"]),
  "feature_policy.manage": usage("Create, update, or remove feature policies through their policy APIs.", ["Administration → Feature policies"]),
  "work_assignment.access": usage("Open the Work Assignments page.", ["My Work → Work Assignments"]),
  "support_assistant.call_center.access": usage(
    "Show the Call Center intake workspace when opening Support Assistant.",
    ["Support Assistant → Call Center Assistant"],
    "Pre-ticket and ticket actions still require their own permissions.",
  ),
  "support_assistant.call_center.pre_ticket_queue.view": usage("Show the Pre-ticket Queue tab.", ["Call Center Assistant → Pre-ticket Queue"], "Requires ticket.pre_ticket.queue.view."),
  "support_assistant.call_center.created_tickets.view": usage("Show the agent's recently created tickets.", ["Call Center Assistant → Tickets I Created"], "Requires ticket.view.own."),
  "support_assistant.call_center.own_pre_tickets.view": usage("Show the agent's submitted pre-tickets.", ["Call Center Assistant → My Pre-tickets"], "Requires ticket.pre_ticket.view.own."),
  "support_assistant.call_center.create_pre_ticket.view": usage("Show the New Pre-ticket tab.", ["Call Center Assistant → New Pre-ticket"], "Requires ticket.pre_ticket.create."),
  "customer_structure.access": usage("Open the Customer Structure page.", ["Customers → Customer Structure"]),
  "customer_structure.policy.view": usage("Read customer structure department policies.", ["Customer Structure"]),
  "customer_structure.policy.manage": usage("Preview and replace customer structure department policies.", ["Customer Structure → Department policies"], "Some policy routes also accept client.manage."),
  "customer_success.view": usage("Read customer success report metadata and results.", ["Customer Success"]),
  "customer_success.export": usage("Export customer success results.", ["Customer Success → Export"]),
  "installation.read": usage("List installations and environments.", ["CRM Catalogs → Installations and environments"]),
  "installation.manage": usage("Create and edit products, product modules, installations, and environments.", ["CRM Catalogs"]),
  "entitlement_approval.manage": usage("List and create entitlement approval groups.", ["Contract and approval configuration"]),
  "entitlement_approval.request": usage("Create an entitlement exception request and consume an eligible approval.", ["Ticket or contract workflow → Entitlement exception"], "Approval decisions use entitlement_approval.decide."),
  "portal.caller.manage": usage("List and create client portal caller accounts.", ["Client Portal → Callers"]),
  "portal.client_profile.view": usage("Read the customer profile exposed in the client portal.", ["Client Portal → Profile"], "Portal client scope still applies."),
  "portal.training.view": usage("Read training materials made available in the client portal.", ["Client Portal → Training"]),
  "integration.pre_ticket.create": usage("Authorize an integration account to obtain a token and submit pre-tickets directly.", ["API → Integration token and pre-ticket workflow"], "The creation endpoint rechecks effective access even for existing tokens. Applicable client scope still applies."),
  "integration.form.create": usage("Authorize an integration account to issue an external intake form link.", ["API → Integration token and external form sessions"], "The form-session endpoint rechecks this grant and the account's client and branch scope. Direct submission requires integration.pre_ticket.create."),
  "internal_operation.workspace.view": usage("Open the Internal Operations workspace.", ["Internal Operations"], "Operation queries and edits have additional permissions and scope checks."),
  "internal_operation.calendar.view": shifts("Qualify to see the Internal Operations calendar overlay in the Shifts interface."),
  "service_checklist.template.view": checklist("List service checklist templates."),
  "service_checklist.template.manage": checklist("List, create, edit, publish, and retire service checklist templates."),
  "service_checklist.view_own": checklist("Qualify to see own checklist occurrences and schedules and their details and evidence.", "The API checks assignment and may require another permission for specific actions."),
  "service_checklist.view_team": checklist("See checklist occurrences and schedules assigned to employees in the user's department.", "The visibility helper uses department membership for this grant. Some schedule and reminder endpoints also accept it."),
  "service_checklist.view_all": checklist("Read checklist occurrences and schedules across assignment scopes.", "The grant is also accepted by some reminder, export, and schedule-state endpoints."),
  "service_checklist.schedule.manage": checklist("Create, cancel, and manage checklist occurrences and recurring schedules. Reassign, transfer, import, export assignment templates, and generate due schedules or reminders."),
  "service_checklist.perform": checklist("Perform an assigned checklist, update task and evidence details, record client handoff, and complete or block an occurrence.", "Record access and occurrence status still govern which updates are accepted."),
  "service_checklist.reassign": checklist("Load assignee options, reassign checklist occurrences, and send single or bulk assignment reminders."),
  "service_checklist.report.view": checklist("Open checklist reporting.", "Report filters and scope still apply."),
  "service_checklist.export": checklist("Export checklist occurrence tasks or create a supported occurrence share.", "The occurrence must pass the record access check."),
  "shift.create": shifts("Create a shift or qualify for shift creation and bulk setup actions.", "Assigning another employee also requires shift.assign_employee or shift.manage."),
  "shift.assign_employee": shifts("Assign shifts to other employees during schedule creation. It also qualifies the actor for certain employee selection or shared scheduling checks."),
  "shift.approve": shifts("Set an eligible shift's status to Approved.", "shift.manage is also accepted by the status endpoint."),
  "shift.publish": shifts("Set a shift to an allowed status other than Approved, including Published.", "shift.manage is also accepted by the status endpoint."),
  "shift.delete": shifts("Delete a shift and access the bulk deletion preview and confirmation workflow."),
  "shift.manage": shifts("Maintain coverage slots, shift types, patterns, rosters, rotations, eligibility, and schedule recipes. Run shift generator previews and apply plans.", "Several shift creation and status endpoints also accept this grant."),
  "kpi.batch.submit": kpi("Submit a quarterly container of eligible draft reviews. This permission is also accepted by draft deletion.", "Employee reporting scope, period, draft status, and cutoff rules apply."),
  "kpi.cutoff.manage": kpi("Configure the KPI submission cutoff policy."),
  "kpi.cutoff.override": kpi("Allow submission outside the configured KPI window when an override reason is recorded.", "Submission still requires its own action permission."),
  "kpi.edit_submitted": kpi("Reopen a submitted KPI review for editing.", "The review workflow and employee scope still apply."),
  "kpi.hr.acknowledge": kpi("Record that HR has viewed a submitted KPI review.", "Only a submitted review can be acknowledged."),
  "kpi.submit.team": kpi("Submit an in-scope individual KPI review to HR. This permission is also accepted by draft deletion.", "Manual ratings must be complete. Draft deletion only applies before the review is submitted or linked to a submission container."),
  "workspace.project_management.access": usage("Qualify for the Project Management workspace and its navigation.", ["Project Workspace"], "The workspace selector also checks project.portfolio.view. Project data and actions have separate permissions."),
  "workspace.implementation.access": usage("Qualify for the Implementation workspace and its navigation.", ["Implementation Workspace"], "Implementation actions and project data retain their own permission and scope checks."),
  "workspace.support.access": usage("Qualify for the Support Workspace and the Support workspace choice.", ["Support Workspace"], "Selecting it also requires a ticket or pre-ticket visibility permission. Each module has its own permission."),
  "complaint.create": complaint("Register a complaint and associate it with a client, requester, handler, and optionally a ticket.", "The linked ticket must belong to the selected client."),
  "complaint.assign": complaint("Change the complaint's handler or team and update the engineers named in the complaint.", "The assignment must select one owner. Editing named engineers also checks complaint record access."),
  "complaint.ticket.reopen": complaint("Reopen a closed or resolved ticket linked to a complaint.", "Requires a linked ticket in a reopenable state."),
  "complaint.tracking.send": complaint("Prepare a complaint tracking link and queue email delivery or provide the message for the selected channel.", "The channel must be enabled, the caller must have a recipient address or number, and complaint access still applies."),
  "contract.override_entitlement": usage("Show the entitlement exception controls during ticket creation.", ["Create Ticket → Contract entitlement"], "The control does not decide whether the exception is valid. Ticket submission and approval are separately checked by the backend."),
  "support_assistant.ops.view": usage("Show internal-operation shortcuts and the Operations tab in Support Workspace.", ["Support Workspace → Operations", "Quick Actions"], "The tab also requires internal_operation.view."),
  "support_assistant.pre_ticket.view": usage("Show the pre-ticket workspace entry and shortcut.", ["Support Workspace → Pre-Tickets", "Quick Actions"], "Requires ticket.pre_ticket.queue.view or ticket.pre_ticket.view.own in the workspace."),
  "ticket.create": usage("Open the new-ticket form, check contract options or entitlement, and submit a new ticket.", ["Tickets → Create ticket", "Client Portal → New ticket"], "Existing client, portal scope, and ticket creation rules still apply."),
  "ticket.copy": usage("Show Copy Ticket and load the source ticket to prefill a new ticket.", ["Tickets → Copy ticket", "Support Workspace → Copy ticket", "Create Ticket → Prefilled form"], "Reading the source ticket and creating the new one require their own checks."),
  "ticket.change.client": ticketField("the client, including clearing the previous client's branch and requester when reassigning"),
  "ticket.change.status": ticket("Change ticket status through the general workflow. Also edit the requester and create or update supported ticket tasks and checklist items.", "Starting progress uses ticket.start.progress. Resolving, closing, reopening, and cancelling have additional checks."),
  "ticket.bulk.status": ticket("Submit a bulk ticket status change.", "The bulk action checks the requested transition and applicable access for the selected tickets."),
  "ticket.close": transition("Close a ticket or request Close after resolve.", "Resolution details may be required by site settings."),
  "ticket.cancel": transition("Move a ticket to Cancelled.", "Cancellation requires a reason."),
  "ticket.reopen": transition("Reopen a ticket from a permitted workflow status.", "Reopening requires a reason."),
  "ticket.resolution.edit": ticket("Edit resolution details.", "Requires assignment to the ticket. Saving records an audit entry and preserves the ticket status."),
  "ticket.resolve": transition("Resolve an eligible ticket.", "Resolution evidence and readiness checks apply. The actor usually must be the assignee."),
  "ticket.resolve.any": ticket("Pass the assigned-engineer check when resolving a visible ticket assigned to someone else.", "The normal resolve permission and workflow, record access, and readiness checks still apply."),
  "ticket.resolve.override_readiness": ticket("Override ticket resolution readiness blockers with a recorded reason.", "The user still needs the relevant resolution or closure permissions and access to the ticket. The override is audited."),
  "ticket.auto_close_on_resolve": ticket("Save the user's automatic close preference for ticket resolution.", "Closing as part of resolution still requires ticket.close."),
  "ticket.start.progress": ticket("Move an eligible ticket to In Progress.", "Ownership and workflow checks still apply. Starting a shared assignment can require ticket.assign.self."),
  "ticket.start_progress_any": ticket("Pass the additional check for starting work on a visible ticket assigned to another individual.", "The base ticket.start.progress permission and workflow still apply."),
  "ticket.comment.public": ticket("Add public ticket comments, including where exposed through the client portal, and add supported ticket report events.", "The actor must be able to access the ticket."),
  "ticket.comment.internal": ticket("Read or add restricted internal ticket comments where the timeline and comment APIs check this permission.", "Portal users do not receive internal timeline content. The actor must also have ticket access."),
  "ticket.relate": ticket("Create or remove relationships between tickets.", "Ticket scope and relationship validation still apply."),
  "ticket.escalate": ticket("Open the list of eligible escalation recipients and escalate a ticket.", "The ticket and target must pass escalation checks."),
  "ticket.help.request": ticket("Load departmental help options and create a controlled departmental work item linked to the Support ticket.", "Support retains its parent ticket. Routing and record checks still apply."),
  "ticket.help.return": ticket("Return a departmental help result to the Support ticket.", "The work item must be a department-help child ticket."),
  "ticket.mention": ticket("Look up mention candidates and notify an eligible user through a ticket mention."),
  "ticket.live_update.send": ticket("Issue a live-update link for a ticket.", "The feature must be enabled and the actor must satisfy the ticket access check."),
  "ticket.satisfaction.send": ticket("Prepare a manual customer satisfaction request for the ticket.", "Feature, recipient, and record checks still apply."),
  "ticket.flag.view": ticket("View available ticket flags."),
  "ticket.flag.manage": ticket("Create, edit, and delete flag definitions."),
  "ticket.flag.apply": ticket("Apply a flag to a ticket.", "Flags that pause SLA also require ticket.flag.sla.apply."),
  "ticket.flag.remove": ticket("Remove a flag from a ticket.", "Removing an SLA-pause flag also requires ticket.flag.sla.remove."),
  "ticket.flag.sla.apply": ticket("Qualify to select and apply a flag that pauses SLA.", "Applying a flag also requires ticket.flag.apply."),
  "ticket.flag.sla.remove": ticket("Allow removal of a flag that paused SLA.", "Removing a flag also requires ticket.flag.remove."),
  "ticket.template.create": usage("Create a ticket template.", ["Ticket Templates → Create"]),
  "ticket.template.manage": usage("List managed ticket templates and edit or delete them.", ["Ticket Templates → Manage"]),
  "ticket.pre_ticket.create": preTicket("Load pre-ticket form and client or contract options, and submit a pre-ticket."),
  "ticket.pre_ticket.view.own": preTicket("Read the user's own pre-ticket submissions."),
  "ticket.pre_ticket.queue.view": preTicket("Open the pre-ticket queue and list, create, or remove saved queue views.", "Queue processing uses separate permissions."),
  "ticket.pre_ticket.queue.process": preTicket("Claim, request information about, reject, or cancel a pre-ticket. Also load processing contract options."),
  "ticket.pre_ticket.convert_assign": preTicket("Convert an eligible pre-ticket and assign the resulting ticket to its creator. Also load conversion selectors."),
  "ticket.pre_ticket.fast_convert.self": preTicket("Use the confirmation endpoint to convert an eligible pre-ticket to a ticket for the current user."),
  "ticket.pre_ticket.report": preTicket("Read pre-ticket metrics and export the queue report."),
  "work_assignment.create": assignment("Create a work assignment and load eligible assignees."),
  "work_assignment.manage": assignment("Manage accessible assignments created by others, including reviewer actions, status progression, and conversion where other required permissions are present.", "Record visibility, version, and workflow rules continue to apply."),
  "work_assignment.share": assignment("Create a live share link for an accessible work assignment.", "The creator can use the share endpoint for their own assignment without this grant."),
};
