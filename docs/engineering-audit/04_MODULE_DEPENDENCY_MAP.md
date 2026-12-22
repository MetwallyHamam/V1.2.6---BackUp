# Module dependency map

Static extraction found 251 distinct directed absolute imports across 43 module directories. Reciprocal import edges are boundary signals. They require checking import scope and order before concluding that an import-time cycle exists. Runtime and deferred dependencies remain outside this extractor.

| Module | Files structurally scanned | Route declarations | Mapped declarations | Imports |
|---|---|---|---|---|
| audit | 2 | 1 | 0 | iam |
| client_portal | 3 | 22 | 0 | clients, contracts, iam, knowledge_base, onboarding, service_management, sla, tickets, uat |
| clients | 9 | 79 | 32 | contracts, iam, internal_operations, reports, service_checklists, service_management, tickets, uat, visits, work_assignments |
| complaints | 3 | 13 | 5 | clients, configuration, iam, notifications, tickets |
| configuration | 8 | 42 | 4 | clients, contracts, escalations, iam, notifications, tickets |
| contacts | 1 | 0 | 0 | None detected |
| contracts | 10 | 88 | 24 | clients, configuration, entitlements, finance, iam, notifications, projects, service_checklists, tickets, visits |
| customer_structure | 4 | 10 | 0 | clients, iam |
| customer_success | 2 | 3 | 0 | clients, complaints, iam, service_checklists, tickets |
| dashboards | 6 | 35 | 11 | clients, complaints, contracts, escalations, finance, iam, internal_operations, knowledge_base, kpis, onboarding, project_handovers, shifts, sla, tickets |
| entitlements | 7 | 9 | 4 | configuration, iam, notifications, tickets |
| escalations | 4 | 0 | 3 | clients, configuration, contracts, iam, notifications, outlook_email, personal_todos, tickets, uat |
| finance | 4 | 31 | 9 | clients, contracts, iam, tickets |
| home | 2 | 7 | 0 | clients, contracts, entitlements, iam, internal_operations, notifications, service_checklists, shifts, sla, tickets, visits |
| iam | 10 | 56 | 20 | clients, configuration, contracts, dashboards, escalations, notifications, outlook_email, shifts, ticket_flags, tickets, uat, visits |
| imports | 5 | 8 | 3 | clients, contracts, iam, project_handovers, shifts, tickets |
| integrations | 13 | 44 | 8 | clients, configuration, contracts, iam, notifications, pre_tickets, tickets |
| internal_operations | 7 | 22 | 6 | clients, contracts, iam, shifts, tickets, visits |
| knowledge_base | 3 | 23 | 11 | clients, iam, tickets |
| kpis | 5 | 18 | 5 | clients, configuration, contracts, dashboards, iam, internal_operations, knowledge_base, notifications, tickets, work_assignments |
| local_ai | 4 | 2 | 0 | clients, configuration, iam, tickets |
| maintenance | 6 | 5 | 2 | configuration, iam |
| news | 3 | 14 | 7 | iam, notifications |
| notifications | 11 | 25 | 8 | clients, configuration, contracts, escalations, iam, personal_todos, tickets |
| onboarding | 3 | 31 | 11 | iam |
| outlook_email | 7 | 18 | 5 | clients, configuration, entitlements, iam, notifications, tickets |
| personal_notes | 4 | 5 | 1 | iam |
| personal_todos | 5 | 7 | 1 | iam, notifications |
| pre_tickets | 4 | 16 | 2 | clients, configuration, iam, notifications, tickets |
| project_handovers | 4 | 22 | 8 | clients, contracts, iam, internal_operations, projects |
| projects | 19 | 101 | 35 | clients, contracts, customer_structure, iam, notifications, project_handovers, tickets |
| reports | 9 | 24 | 1 | client_portal, clients, contracts, dashboards, iam, internal_operations, project_handovers, service_checklists, service_management, shifts, sla, tickets, uat, visits |
| service_checklists | 6 | 47 | 8 | clients, contracts, iam, notifications, tickets |
| service_management | 6 | 63 | 21 | clients, iam, knowledge_base, notifications, ticket_flags, tickets, uat |
| shifts | 8 | 48 | 14 | clients, iam, internal_operations, notifications, visits |
| sla | 2 | 0 | 0 | configuration, contracts, iam, tickets |
| ticket_flags | 4 | 7 | 0 | contracts, iam, tickets |
| ticket_reports | 3 | 12 | 3 | clients, iam, tickets |
| tickets | 13 | 90 | 26 | clients, complaints, configuration, contracts, entitlements, escalations, iam, knowledge_base, notifications, projects, service_management, sla, ticket_flags, uat |
| uat | 13 | 114 | 30 | clients, contracts, iam, knowledge_base, notifications, service_management, tickets |
| users | 1 | 0 | 0 | None detected |
| visits | 5 | 28 | 8 | clients, contracts, iam, internal_operations, notifications, shifts, tickets |
| work_assignments | 5 | 12 | 7 | clients, iam, internal_operations, notifications, tickets, visits |

Reciprocal source relationships detected: clients ↔ contracts, clients ↔ iam, clients ↔ internal_operations, clients ↔ reports, clients ↔ service_checklists, clients ↔ service_management, clients ↔ tickets, clients ↔ uat, clients ↔ visits, clients ↔ work_assignments, complaints ↔ tickets, configuration ↔ contracts, configuration ↔ escalations, configuration ↔ iam, configuration ↔ notifications, configuration ↔ tickets, contracts ↔ finance, contracts ↔ iam, contracts ↔ notifications, contracts ↔ projects, contracts ↔ service_checklists, contracts ↔ tickets, contracts ↔ visits, dashboards ↔ iam, dashboards ↔ kpis, entitlements ↔ tickets, escalations ↔ iam, escalations ↔ notifications, escalations ↔ tickets, iam ↔ notifications, iam ↔ outlook_email, iam ↔ shifts, iam ↔ ticket_flags, iam ↔ tickets, iam ↔ uat, iam ↔ visits, internal_operations ↔ shifts, internal_operations ↔ visits, knowledge_base ↔ tickets, notifications ↔ personal_todos, notifications ↔ tickets, project_handovers ↔ projects, projects ↔ tickets, service_management ↔ tickets, service_management ↔ uat, shifts ↔ visits, sla ↔ tickets, ticket_flags ↔ tickets, tickets ↔ uat. The audit recommends prioritizing dependency boundaries around tickets and IAM before enforcing import rules for the rest of the modules. [Machine-readable map](source-inventory.json) [MIH-004](15_TECHNICAL_DEBT_REGISTER.md#mih-004)
