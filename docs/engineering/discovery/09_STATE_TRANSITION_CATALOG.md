# State transition catalog

Internal Operations applies explicit transitions. The PATCH handler handles Scheduled-to-Completed by stepping through In Progress. Ticket and worklog transitions are implemented separately. [backend/app/modules/internal_operations/lifecycle.py:6](../../../backend/app/modules/internal_operations/lifecycle.py#L6) [backend/app/modules/internal_operations/routes.py:240](../../../backend/app/modules/internal_operations/routes.py#L240) [backend/app/modules/tickets/routes.py:2536](../../../backend/app/modules/tickets/routes.py#L2536) [backend/app/modules/tickets/routes.py:3123](../../../backend/app/modules/tickets/routes.py#L3123)

~~~mermaid
stateDiagram-v2
  Planned --> PendingApproval
  Planned --> Scheduled
  PendingApproval --> Approved
  PendingApproval --> ChangeRequested
  PendingApproval --> Rejected
  ChangeRequested --> PendingApproval
  Approved --> Scheduled
  Approved --> InProgress
  Scheduled --> Confirmed
  Scheduled --> InProgress
  Confirmed --> InProgress
  InProgress --> Completed
  Planned --> Cancelled
  PendingApproval --> Cancelled
  ChangeRequested --> Cancelled
  Approved --> Cancelled
  Scheduled --> Cancelled
  Confirmed --> Cancelled
  InProgress --> Cancelled
~~~

The [state transition inventory](state_transitions.json) adds 162 edges from literal backend transition-map declarations. Conditional transitions expressed directly in handlers require individual tracing.
