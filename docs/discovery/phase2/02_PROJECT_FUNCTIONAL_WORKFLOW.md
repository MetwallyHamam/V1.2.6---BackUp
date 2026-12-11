# Project planning and workspaces

Projects opens the creation wizard. The wizard uses project options, client branches, and template versions. Select Account → Organization → Client → branches. Changing an ancestor clears downstream selections. Products selects catalog products and modules. Ownership selects the owning department, project manager and Implementation routing/owner. Project captures identity and delivery details. Phases & tasks builds phase scope, dates and tasks and can apply a template. Documents adds a type, title, reference and notes. Review shows scope/plan counts and offers Save Draft, Publish and template actions. Quick-created customer records are committed separately. See ProjectCreationWizard.tsx steps 0–6 and projects/schemas.py for field contracts.

```mermaid
sequenceDiagram
  actor PM
  participant Wizard
  participant Projects
  PM->>Wizard: Start or resume
  Wizard->>Projects: GET /projects/wizard-draft and /projects/options
  PM->>Wizard: Select customer, scope, owners and plan
  Wizard->>Projects: PUT /projects/wizard-draft with checkpoint/version
  PM->>Wizard: Save Draft or Publish
  Wizard->>Projects: POST /projects/wizard
  Projects-->>Wizard: Project result (Publish also opens intake)
```

Revision 0297 creates project_wizard_drafts, keyed by owner_user_id, with version and JSON checkpoint. This is distinct from a saved DRAFT project. Resume restores the current user's checkpoint; expected version protects concurrent updates/deletion. Publish is a workflow action and creates an intake request. No separate wizard approval is shown. Number allocation and uniqueness protect identifiers; they do not prove business scope has never been entered twice.

| Workspace | Operator and actions |
|---|---|
| /projects | Portfolio viewer uses lists, planning views and project deep links; authorized creator opens wizard. |
| /project-workspace and /project-my-work | Project Manager checks portfolio and Action Center for drafts, intake, schedule decisions, blockers, overdue milestones and handovers. |
| /project-templates | Creator lists owned templates and versions; wizard copies and edits plan contents. Template routes use project.create and an owner check. Version creation persists a snapshot; no separate template approval state is evidenced. |
| /projects/:id | Shared overview links to Plan, Delivery and Handover; existing child routes retain separate guards. |
| Schedule / Work Packages | Schedule renders timeline, baseline/forecast variance and dependency info. Work Packages is a view of tasks and milestones. Draft dates and predecessors can be edited with version checks. |
| Revisions / Register | Published-plan changes submit a reason with old/proposed values. A separate authorized reviewer decides. Approval validates version, dates and dependencies; existing baseline is preserved. Risks and changes record decisions and can link to a same-project revision. |
| Intake / Execution / Collaboration / Handover | These tabs display the corresponding project records and role-sensitive commands; see discovery documents 03, 04 and 07. |

Project phases, tasks and milestones are persisted. No generalized recursive WBS or critical-path calculation is evidenced in the inspected project routes. The task dependency relation points from successor to predecessor, within the project, with cycle and schedule validation on edits. Progress is round(sum(weight × task progress percent) / sum(weight)); zero total returns zero. Exclude cancelled and unapproved unplanned tasks. This is task-based, independent of UAT sign-off. Delivery readiness requires review stage, qualifying tasks, no open tasks and shared evidence. Derived health labels and reporting rules must be read per view; they are not a lifecycle state.

### Project transition graph

The following edges are the exact service allowlist. Endpoint-specific permissions and prerequisites still apply. Terminal states have no outbound edges. Legacy statuses remain as entry points and are not canonical wizard outcomes.

```mermaid
stateDiagram-v2
  DRAFT --> AWAITING_IMPLEMENTATION_ACCEPTANCE
  DRAFT --> CANCELLED
  INTAKE --> AWAITING_IMPLEMENTATION_ACCEPTANCE
  INTAKE --> READY_FOR_EXECUTION
  INTAKE --> CANCELLED
  AWAITING_IMPLEMENTATION_ACCEPTANCE --> INTAKE_PROPOSED
  AWAITING_IMPLEMENTATION_ACCEPTANCE --> INTAKE_RETURNED
  AWAITING_IMPLEMENTATION_ACCEPTANCE --> INTAKE_REJECTED
  AWAITING_IMPLEMENTATION_ACCEPTANCE --> READY_FOR_EXECUTION
  AWAITING_IMPLEMENTATION_ACCEPTANCE --> CANCELLED
  INTAKE_PROPOSED --> AWAITING_IMPLEMENTATION_ACCEPTANCE
  INTAKE_PROPOSED --> READY_FOR_EXECUTION
  INTAKE_PROPOSED --> INTAKE_RETURNED
  INTAKE_PROPOSED --> INTAKE_REJECTED
  INTAKE_PROPOSED --> CANCELLED
  INTAKE_RETURNED --> AWAITING_IMPLEMENTATION_ACCEPTANCE
  INTAKE_RETURNED --> CANCELLED
  INTAKE_REJECTED --> AWAITING_IMPLEMENTATION_ACCEPTANCE
  INTAKE_REJECTED --> CANCELLED
  READY_FOR_EXECUTION --> IN_EXECUTION
  READY_FOR_EXECUTION --> ON_HOLD
  READY_FOR_EXECUTION --> CANCELLED
  PLANNING --> READY_FOR_EXECUTION
  PLANNING --> IN_EXECUTION
  PLANNING --> ON_HOLD
  PLANNING --> CANCELLED
  IN_EXECUTION --> DELIVERY_REVIEW
  IN_EXECUTION --> ON_HOLD
  IN_EXECUTION --> CANCELLED
  ACTIVE --> DELIVERY_REVIEW
  ACTIVE --> HANDOVER_PREPARATION
  ACTIVE --> ON_HOLD
  ACTIVE --> CANCELLED
  DELIVERY_REVIEW --> IN_EXECUTION
  DELIVERY_REVIEW --> HANDOVER_PREPARATION
  DELIVERY_REVIEW --> ON_HOLD
  DELIVERY_REVIEW --> CANCELLED
  HANDOVER_PREPARATION --> SUPPORT_REVIEW
  HANDOVER_PREPARATION --> ON_HOLD
  HANDOVER_PREPARATION --> CANCELLED
  HANDOVER_PENDING --> SUPPORT_REVIEW
  HANDOVER_PENDING --> ON_HOLD
  HANDOVER_PENDING --> CANCELLED
  SUPPORT_REVIEW --> HANDOVER_PREPARATION
  SUPPORT_REVIEW --> STABILIZATION
  SUPPORT_REVIEW --> ON_HOLD
  SUPPORT_REVIEW --> CANCELLED
  READINESS_REVIEW --> HANDOVER_PREPARATION
  READINESS_REVIEW --> STABILIZATION
  READINESS_REVIEW --> ON_HOLD
  READINESS_REVIEW --> CANCELLED
  STABILIZATION --> COMPLETED
  STABILIZATION --> ON_HOLD
  STABILIZATION --> CANCELLED
  ON_HOLD --> READY_FOR_EXECUTION
  ON_HOLD --> IN_EXECUTION
  ON_HOLD --> DELIVERY_REVIEW
  ON_HOLD --> HANDOVER_PREPARATION
  ON_HOLD --> SUPPORT_REVIEW
  ON_HOLD --> STABILIZATION
  ON_HOLD --> CANCELLED
```

Lifecycle service increments row version, saves actor/source/reason in transition history, stamps first actual start and completion date, and notifies the manager and intake owner except the actor. Return, rejection, hold and cancellation require a reason. Terminal states are COMPLETED and CANCELLED. Legacy INTAKE, PLANNING, ACTIVE, HANDOVER_PENDING and READINESS_REVIEW can follow their existing edges. Sources: backend/app/modules/projects/{lifecycle,routes,execution_routes,template_routes,template_plan}.py and frontend/src/components/ProjectCreationWizard.tsx.

Verification basis: static source inspection. Signed-in behavior and live data remain unverified.

