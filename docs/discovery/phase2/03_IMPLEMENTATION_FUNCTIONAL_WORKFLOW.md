# Intake and Implementation execution

```mermaid
sequenceDiagram
  actor PM
  participant P as Projects API
  actor IM as Implementation manager
  PM->>P: Publish or POST request-implementation
  IM->>P: GET assignment-requests/inbox
  IM->>P: POST assignment-requests/{id}/respond
  alt Accepted
    P-->>IM: Establish department and optional team; READY_FOR_EXECUTION
  else Proposed or returned
    P-->>PM: Decision and history
    PM->>P: POST assignment-requests/{id}/resubmit
    P-->>IM: New pending request
  else Rejected
    P-->>PM: Rejected decision
  end
```

Project Management requests delivery using project.assignment.request. The intake request holds project, department, optional team, dates, owner and decision information. Requested-department responders use project.assignment.respond. A version check protects decisions; a decided request rejects a repeat. Acceptance establishes project department/team participation and execution eligibility. A request is a project-level decision; no per-branch/product partial acceptance is evidenced in the response contract. Acceptance can leave team blank. PM follows decision history in project Intake and Action Center.

Implementation Manager starts in Implementation Workspace and Intake. Team Leader uses delivery scope, task assignment, review and attention lists where granted. Engineer starts in My assigned tasks, opens work, logs or times effort, raises blockers and submits evidence and review. PM monitors project-plan progress and authorized delivery views. Work is modeled as project tasks with optional phase and owners/assignees; phase scope can carry products/modules. A separate task acceptance entity is not evidenced.

| Task state | Allowed targets in execution service |
|---|---|
| BACKLOG | READY, CANCELLED |
| READY | IN_PROGRESS, BLOCKED, CANCELLED |
| IN_PROGRESS | BLOCKED, REVIEW, CANCELLED |
| BLOCKED | READY, IN_PROGRESS, CANCELLED |
| REVIEW | IN_PROGRESS, DONE |
| DONE | IN_PROGRESS |
| CANCELLED | BACKLOG |

Execution requires an executable project; first start can move project to IN_EXECUTION. Worklogs record intervals, timers enforce one active timer per user, and review approval completes the task. Blocker resolution is tracked separately. Unplanned work is classified and must be approved to participate. The execution handler recalculates weighted project progress and eligible work can move the project to DELIVERY_REVIEW. Delivery readiness shares task and evidence checks with delivery submission; submit preserves an auditable delivery snapshot. Reassigning a task owner checks expected owner, unstarted status, accepted delivery scope and candidate team membership. Team assignment after acceptance is a separate question from assigning an engineer.

Sources: frontend/src/pages/{ImplementationIntakePage,ImplementationWorkspacePage,ProjectExecutionPage}.tsx; backend/app/modules/projects/{routes,execution_routes,execution_schemas,access,lifecycle}.py.

Verification basis: static source inspection. Signed-in behavior and live data remain unverified.

