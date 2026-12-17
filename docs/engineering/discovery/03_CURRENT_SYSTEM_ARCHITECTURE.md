# Current system architecture

The API is a **modular monolith** with an SPA client and a separately hosted local AI service. Module routers share one app factory, database session infrastructure, and startup lifecycle. IIS templates describe static hosting and a separate Uvicorn application process. [backend/app/main.py:372](../../../backend/app/main.py#L372) [backend/app/db/session.py:146](../../../backend/app/db/session.py#L146) [backend/app/main.py:126](../../../backend/app/main.py#L126) [backend/supporthub_runtime.py:36](../../../backend/supporthub_runtime.py#L36) [backend/web.config:27](../../../backend/web.config#L27) [frontend/public/web.config:1](../../../frontend/public/web.config#L1) [supporthub_local_ai_python/app/main.py:1](../../../supporthub_local_ai_python/app/main.py#L1)

~~~mermaid
flowchart LR
  Staff --> SPA[React staff and portal SPA]
  Client --> SPA
  SPA --> IIS[IIS static and backend applications]
  IIS --> API[FastAPI and Uvicorn]
  API --> IAM[IAM and scope checks]
  API --> Modules[Business modules]
  API --> Scheduler[Conditional in-process jobs]
  Modules --> DB[(Configured database)]
  Scheduler --> DB
  Modules --> Files[Configured file storage]
  Modules --> Integrations[Mail and vendor interfaces]
  Modules --> AI[Local AI sidecar]
~~~

Deployment-specific values, worker ownership and network reachability remain unverified. See [runtime plan](30_RUNTIME_DISCOVERY_PLAN.md).
