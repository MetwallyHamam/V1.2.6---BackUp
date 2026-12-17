# Module dependency matrix

[Import edges](dependencies.json) capture 279 source relationships. [Database entities](database_entities.json) include owner module and modules importing ORM models. Import edges demonstrate static dependency. Actual read/write flows and dynamic relationships need workflow evidence.

| Module ID | Outgoing import dependencies |
| --- | --- |
| MOD-audit | MOD-iam |
| MOD-client_portal | MOD-clients, MOD-contracts, MOD-iam, MOD-knowledge_base, MOD-onboarding, MOD-service_management, MOD-sla, MOD-tickets, MOD-uat |
| MOD-clients | MOD-contracts, MOD-iam, MOD-internal_operations, MOD-reports, MOD-service_checklists, MOD-service_management, MOD-tickets, MOD-uat, MOD-visits, MOD-work_assignments |
| MOD-complaints | MOD-clients, MOD-configuration, MOD-iam, MOD-notifications, MOD-tickets |
| MOD-configuration | MOD-clients, MOD-contracts, MOD-escalations, MOD-iam, MOD-notifications, MOD-tickets |
| MOD-contacts | None found |
| MOD-contracts | MOD-clients, MOD-configuration, MOD-entitlements, MOD-iam, MOD-notifications, MOD-projects, MOD-tickets, MOD-visits |
| MOD-customer_structure | MOD-clients, MOD-iam |
| MOD-customer_success | MOD-clients, MOD-complaints, MOD-iam, MOD-service_checklists, MOD-tickets |
| MOD-dashboards | MOD-clients, MOD-complaints, MOD-contracts, MOD-escalations, MOD-finance, MOD-iam, MOD-internal_operations, MOD-knowledge_base, MOD-kpis, MOD-onboarding, MOD-project_handovers, MOD-shifts, MOD-sla, MOD-tickets |
| MOD-entitlements | MOD-configuration, MOD-iam, MOD-notifications, MOD-tickets |
| MOD-escalations | MOD-clients, MOD-configuration, MOD-contracts, MOD-iam, MOD-notifications, MOD-outlook_email, MOD-tickets, MOD-uat |
| MOD-finance | MOD-clients, MOD-contracts, MOD-iam, MOD-tickets |
| MOD-home | MOD-clients, MOD-contracts, MOD-entitlements, MOD-iam, MOD-internal_operations, MOD-notifications, MOD-service_checklists, MOD-shifts, MOD-sla, MOD-tickets, MOD-visits |
| MOD-iam | MOD-clients, MOD-configuration, MOD-contracts, MOD-dashboards, MOD-escalations, MOD-notifications, MOD-outlook_email, MOD-shifts, MOD-ticket_flags, MOD-tickets, MOD-uat, MOD-visits |
| MOD-imports | MOD-clients, MOD-contracts, MOD-iam, MOD-project_handovers, MOD-shifts, MOD-tickets |
| MOD-integrations | MOD-clients, MOD-configuration, MOD-contracts, MOD-iam, MOD-notifications, MOD-pre_tickets, MOD-tickets |
| MOD-internal_operations | MOD-clients, MOD-contracts, MOD-iam, MOD-shifts, MOD-tickets, MOD-visits |
| MOD-knowledge_base | MOD-clients, MOD-iam, MOD-tickets |
| MOD-kpis | MOD-clients, MOD-configuration, MOD-contracts, MOD-dashboards, MOD-iam, MOD-internal_operations, MOD-knowledge_base, MOD-notifications, MOD-tickets, MOD-work_assignments |
| MOD-local_ai | MOD-clients, MOD-configuration, MOD-iam, MOD-tickets |
| MOD-local_ai_sidecar | None found |
| MOD-maintenance | MOD-configuration, MOD-iam |
| MOD-news | MOD-iam, MOD-notifications |
| MOD-notifications | MOD-clients, MOD-configuration, MOD-contracts, MOD-escalations, MOD-iam, MOD-tickets |
| MOD-onboarding | MOD-iam |
| MOD-outlook_email | MOD-clients, MOD-configuration, MOD-entitlements, MOD-iam, MOD-notifications, MOD-tickets |
| MOD-platform | MOD-audit, MOD-client_portal, MOD-clients, MOD-complaints, MOD-configuration, MOD-contracts, MOD-customer_structure, MOD-customer_success, MOD-dashboards, MOD-entitlements, MOD-escalations, MOD-finance, MOD-home, MOD-iam, MOD-imports, MOD-integrations, MOD-internal_operations, MOD-knowledge_base, MOD-kpis, MOD-local_ai, MOD-maintenance, MOD-news, MOD-notifications, MOD-onboarding, MOD-outlook_email, MOD-pre_tickets, MOD-project_handovers, MOD-projects, MOD-reports, MOD-service_checklists, MOD-service_management, MOD-shifts, MOD-ticket_flags, MOD-ticket_reports, MOD-tickets, MOD-uat, MOD-visits, MOD-work_assignments |
| MOD-pre_tickets | MOD-clients, MOD-configuration, MOD-iam, MOD-notifications, MOD-tickets |
| MOD-project_handovers | MOD-clients, MOD-contracts, MOD-iam, MOD-projects |
| MOD-projects | MOD-clients, MOD-contracts, MOD-customer_structure, MOD-iam, MOD-notifications, MOD-project_handovers, MOD-tickets |
| MOD-reports | MOD-client_portal, MOD-clients, MOD-contracts, MOD-dashboards, MOD-iam, MOD-internal_operations, MOD-project_handovers, MOD-service_checklists, MOD-service_management, MOD-shifts, MOD-sla, MOD-tickets, MOD-uat, MOD-visits |
| MOD-service_checklists | MOD-clients, MOD-iam, MOD-notifications, MOD-tickets |
| MOD-service_management | MOD-clients, MOD-iam, MOD-knowledge_base, MOD-notifications, MOD-ticket_flags, MOD-tickets, MOD-uat |
| MOD-shifts | MOD-clients, MOD-iam, MOD-internal_operations, MOD-notifications, MOD-visits |
| MOD-sla | MOD-configuration, MOD-contracts, MOD-iam, MOD-tickets |
| MOD-ticket_flags | MOD-contracts, MOD-iam, MOD-tickets |
| MOD-ticket_reports | MOD-clients, MOD-iam, MOD-tickets |
| MOD-tickets | MOD-clients, MOD-complaints, MOD-configuration, MOD-contracts, MOD-entitlements, MOD-escalations, MOD-iam, MOD-notifications, MOD-projects, MOD-service_management, MOD-sla, MOD-ticket_flags, MOD-uat |
| MOD-uat | MOD-clients, MOD-contracts, MOD-iam, MOD-knowledge_base, MOD-notifications, MOD-service_management, MOD-tickets |
| MOD-users | None found |
| MOD-visits | MOD-clients, MOD-contracts, MOD-iam, MOD-internal_operations, MOD-notifications, MOD-shifts, MOD-tickets |
| MOD-work_assignments | MOD-clients, MOD-iam, MOD-internal_operations, MOD-notifications, MOD-tickets, MOD-visits |
