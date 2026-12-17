# Database ERD

This diagram covers selected relations. See [table declarations](database_entities.json) for field details and actual relationship cardinality based on constraints. [backend/app/modules/tickets/models.py:227](../../../backend/app/modules/tickets/models.py#L227) [backend/app/modules/contracts/models.py:472](../../../backend/app/modules/contracts/models.py#L472) [backend/app/modules/internal_operations/models.py:24](../../../backend/app/modules/internal_operations/models.py#L24) [backend/app/modules/clients/models.py:37](../../../backend/app/modules/clients/models.py#L37)

~~~mermaid
erDiagram
  CLIENTS ||--o{ TICKETS : owns
  TICKETS ||--o{ TICKET_WORKLOGS : records
  TICKETS ||--o{ TICKET_SLA_CLOCKS : tracks
  CONTRACTS ||--o{ TICKET_SLA_CLOCKS : governs
  CLIENTS ||--o{ CLIENT_WORK_ACTIVITIES : records
  CLIENTS ||--o{ INTERNAL_OPERATIONS : schedules
  INTERNAL_OPERATIONS ||--o{ INTERNAL_OPERATION_ASSIGNEES : assigns
  USERS ||--o{ INTERNAL_OPERATION_ASSIGNEES : participates
~~~
