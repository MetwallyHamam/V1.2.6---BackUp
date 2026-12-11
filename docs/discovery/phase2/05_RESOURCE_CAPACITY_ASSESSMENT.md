# Capacity forecast

GET /api/v1/project-tasks/capacity-plan accepts weeks from 1 to 26, default 8. It anchors at the Monday of the server-local current week. The actor's department determines active teams. Without project.assignment.respond, only teams the task assigner leads or belongs to are included. Projects are scoped through authorized_project_ids and the latest accepted intake for the actor's department. Completed/cancelled projects are excluded. Accepted requests with no team contribute to the unassigned list.

Capacity per team-week equals membership row count × 40 × 60 minutes. The code counts membership rows without joining to active users or applying availability. For each unfinished task, it uses max(estimate_minutes, 0), divided by the number of forecast weeks intersecting the inclusive task window and rounded up per intersecting week. Missing start defaults to the first forecast week and missing end to start. This can inflate totals when a task straddles the forecast boundary or due to rounding. Workload follows the accepted request's team, so individual owner reassignment alone does not redistribute team capacity. Overbooked means planned minutes strictly exceed capacity. This read endpoint does not block assignments.

Shifts, leave, holidays, training, maintenance, operation commitments, visits, personal allocation percentages and worklogs are not consumed. Shift Planner/Coverage Gap Queue, Visit Planner and Internal Operations are existing sources to investigate for scheduled commitments. No cross-planner calendar reconciliation has been verified. The number in the panel should be read as a nominal weekly estimate, not personal availability.

Sources: backend/app/modules/projects/execution_routes.py capacity_plan; frontend/src/pages/{ImplementationWorkspacePage,CoverageGapQueue,InternalOperationsPage,VisitOperationsPage}.tsx.

Verification basis: static source inspection. Signed-in behavior and live data remain unverified.

