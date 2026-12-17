# Business workflow integrity

Protect SLA exclusions, worklog approval, client meeting hours, ticket state updates, project and UAT workflows, and portal scope. Verify transaction and audit boundaries and repeat submissions. The plan samples critical paths first. A complete workflow-by-workflow assessment remains open.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-18A | PARTIALLY_IMPLEMENTED · Distinct SLA/worklog and internal operation lifecycle logic drives staff and portal reporting. Add regression coverage across critical writes, stale versions, duplicate submissions and visibility of resulting reports. | [backend/app/modules/internal_operations/lifecycle.py:17](../../../backend/app/modules/internal_operations/lifecycle.py#L17) [backend/app/modules/clients/working_hours.py:53](../../../backend/app/modules/clients/working_hours.py#L53) [backend/app/modules/sla/service.py:199](../../../backend/app/modules/sla/service.py#L199) |

Backlog: [ENG-02](30_IMPLEMENTATION_BACKLOG.md#eng-02), [ENG-06](30_IMPLEMENTATION_BACKLOG.md#eng-06), [ENG-09](30_IMPLEMENTATION_BACKLOG.md#eng-09).
