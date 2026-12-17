# API catalog

[Endpoint inventory](endpoints.json) lists **1171** registered method/path and WebSocket declarations for the primary API and AI sidecar. It includes handler and registration references, declared arguments and response type, permission literals, direct calls, transaction markers and frontend consumer candidates where extracted. An empty permission list does not establish public access. [backend/app/main.py:372](../../../backend/app/main.py#L372) [backend/app/api/dependencies.py:47](../../../backend/app/api/dependencies.py#L47) [supporthub_local_ai_python/app/main.py:12](../../../supporthub_local_ai_python/app/main.py#L12)

| Module | Registered declarations |
| --- | --- |
| MOD-audit | 1 |
| MOD-client_portal | 22 |
| MOD-clients | 79 |
| MOD-complaints | 13 |
| MOD-configuration | 42 |
| MOD-contracts | 88 |
| MOD-customer_structure | 10 |
| MOD-customer_success | 3 |
| MOD-dashboards | 35 |
| MOD-entitlements | 9 |
| MOD-finance | 31 |
| MOD-home | 7 |
| MOD-iam | 56 |
| MOD-imports | 8 |
| MOD-integrations | 23 |
| MOD-internal_operations | 22 |
| MOD-knowledge_base | 23 |
| MOD-kpis | 18 |
| MOD-local_ai | 2 |
| MOD-local_ai_sidecar | 4 |
| MOD-maintenance | 5 |
| MOD-news | 14 |
| MOD-notifications | 26 |
| MOD-onboarding | 31 |
| MOD-outlook_email | 18 |
| MOD-platform | 2 |
| MOD-pre_tickets | 16 |
| MOD-project_handovers | 22 |
| MOD-projects | 101 |
| MOD-reports | 22 |
| MOD-service_checklists | 45 |
| MOD-service_management | 63 |
| MOD-shifts | 48 |
| MOD-ticket_flags | 7 |
| MOD-ticket_reports | 12 |
| MOD-tickets | 89 |
| MOD-uat | 114 |
| MOD-visits | 28 |
| MOD-work_assignments | 12 |

Timeouts, complex authorization, transitive writes, path assembly and external callers require per-handler verification. OpenAPI and framework-generated endpoints were not enumerated by execution.
