# Business logic assessment

| Workflow | Confirmed source behavior | Required comparison |
| --- | --- | --- |
| Ticket creation | Both UI and service participate in assignment defaults. Required fields are validated in the service for covered employee paths. | Employee profiles, client entry, Assistant, imports, duplicates and entitlement approval. |
| Scheduling | Weekly planner copies staffed rules into generator requests. | Missing staffing, cross-midnight dates, overlapping plans and expected per-role visibility. |
| Client reporting | Descendants and branches are scoped before preview and export. | Nested clients, branch-only users, cross-organization visibility and event date boundaries. |
| Approval and public flows | Distinct router groups and models are present. | Trace state transitions, decision authority, duplicate submission, expiry and audit evidence. |

The module map is a discovery inventory, so registration or a table alone does not establish a full workflow. Open detailed reviews include complaints, contract renewals, projects, UAT, checklists, visits, finance and client portal behavior. Use the [coverage register](22_AUDIT_COVERAGE_REPORT.md) for resumption. [MIH-001](15_TECHNICAL_DEBT_REGISTER.md#mih-001) [MIH-007](15_TECHNICAL_DEBT_REGISTER.md#mih-007) [MIH-008](15_TECHNICAL_DEBT_REGISTER.md#mih-008)
