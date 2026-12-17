# Backend architecture

FastAPI mounts business routers at the app factory. Route handlers and dependency guards lead into module-level business logic and shared persistence. Some route handlers apply object authorization and commit transactions directly. The main runtime also owns configured scheduler tasks and common error handling. [backend/app/main.py:372](../../../backend/app/main.py#L372) [backend/app/api/dependencies.py:47](../../../backend/app/api/dependencies.py#L47) [backend/app/db/session.py:146](../../../backend/app/db/session.py#L146) [backend/app/modules/internal_operations/routes.py:240](../../../backend/app/modules/internal_operations/routes.py#L240) [backend/app/main.py:126](../../../backend/app/main.py#L126) [backend/app/main.py:277](../../../backend/app/main.py#L277)

See the [API inventory](endpoints.json), [module dependencies](dependencies.json), and [application lifecycle](04_APPLICATION_LIFECYCLE.md).
