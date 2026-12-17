# Business rules catalog

| ID | Implementation | Evidence |
| --- | --- | --- |
| RULE-SLA | Accountable SLA exclusions. Eligible pause and pending spans are merged before calculating excluded business minutes. | [backend/app/modules/sla/service.py:55](../../../backend/app/modules/sla/service.py#L55) |
| RULE-MEETINGS | Client meeting hours. Completed client-linked operations contribute scheduled duration times assignee count. Meeting operations use the Meetings category. | [backend/app/modules/clients/working_hours.py:225](../../../backend/app/modules/clients/working_hours.py#L225) |
| RULE-APPROVAL | Worklog approval. The staff and portal aggregation reads approved worklogs that overlap the report time window. | [backend/app/modules/clients/working_hours.py:200](../../../backend/app/modules/clients/working_hours.py#L200) |
| RULE-OP-SCOPE | Operation scope. Resource access uses management, creator, assignment and qualifying HR branches. Transition permission is checked separately. | [backend/app/modules/internal_operations/routes.py:152](../../../backend/app/modules/internal_operations/routes.py#L152) [backend/app/modules/internal_operations/routes.py:240](../../../backend/app/modules/internal_operations/routes.py#L240) |
| RULE-DB-GATE | Compatibility gate. Startup can run DB checks and middleware can gate incompatible requests. | [backend/app/main.py:126](../../../backend/app/main.py#L126) [backend/app/main.py:197](../../../backend/app/main.py#L197) |
| RULE-RETENTION | Maintenance file retention. Keeps a configured minimum and records denied deletes separately. Log cleanup preserves the current log and selects only dated error artifacts. | [backend/app/modules/maintenance/service.py:49](../../../backend/app/modules/maintenance/service.py#L49) [backend/app/modules/maintenance/service.py:69](../../../backend/app/modules/maintenance/service.py#L69) |
