# Cross-module gap analysis

| Boundary | Modules | Risk and cross-check |
| --- | --- | --- |
| Report inputs and visibility | Tickets, SLA, Internal Operations, Clients and portal | State and accounting correctness must match across staff and portal. ENG-06 and ENG-09. |
| Application and SQL storage | Configuration, maintenance and ticket files | Backup success, retention, restore and ACLs require separate evidence. ENG-03 through ENG-05. |
| Authorization | IAM, portal, reporting, share and upload/download handlers | Frontend permission visibility does not prove resource scope. ENG-02 and ENG-04. |
| Hosted work and query metrics | IIS, dashboard and ticket APIs, scheduling and notifications | Runtime baselines, worker count and lock ownership need operational confirmation. ENG-01, ENG-03 and ENG-07. |
