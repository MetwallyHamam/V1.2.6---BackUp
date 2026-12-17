# MIHUB discovery executive summary

**Discovery status: incomplete.** The repository-defined inventories and selected workflow traces are ready for review. Runtime verification and detailed semantic tracing remain open.

MIHUB combines employee and client-portal workflows for tickets, customers, contract operations, scheduling, projects, UAT, work reporting and administration. The primary backend is a modular FastAPI application with a shared persistence layer and conditional scheduler tasks. A React browser app serves staff and portal users. The local AI service has a separate entry point. [frontend/src/App.tsx:1](../../../frontend/src/App.tsx#L1) [backend/app/main.py:372](../../../backend/app/main.py#L372) [backend/app/main.py:126](../../../backend/app/main.py#L126) [backend/app/db/session.py:146](../../../backend/app/db/session.py#L146) [supporthub_local_ai_python/app/main.py:12](../../../supporthub_local_ai_python/app/main.py#L12)

| Inventory measure | Count |
| --- | --- |
| Discovered modules | 43 |
| Nested source-directory entries | 0 |
| Technical feature candidates | 1171 |
| Frontend page files | 175 |
| Registered API method/path and WebSocket declarations | 1171 |
| Mapped database tables | 338 |
| Alembic migration declarations | 317 |
| Observed permission codes | 328 |
| Shared service candidates | 12 |
| Automation candidates | 7 |
| Integration candidates | 6 |
| Selected workflow traces | 11 |
| Direct module import relationships | 279 |

Technical feature counts derive from route declarations. Nested source-directory entries are provisional submodule candidates. Shared service, job and integration counts are identified candidates from the current semantic pass. The [limitations and completion gates](28_DISCOVERY_LIMITATIONS.md) qualify each inventory.

The source baseline supports targeted engineering audit planning. Deployment topology, effective access, operational behavior and remaining workflows require the [runtime plan](30_RUNTIME_DISCOVERY_PLAN.md) and [unresolved questions register](29_UNRESOLVED_QUESTIONS.md).
