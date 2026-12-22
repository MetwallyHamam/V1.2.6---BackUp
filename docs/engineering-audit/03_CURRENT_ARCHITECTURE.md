# Current architecture

```mermaid
flowchart LR
    User[Browser or installed Support Assistant] --> IIS[IIS]
    IIS --> SPA[React and Vite entry documents]
    IIS --> API[FastAPI API and routers]
    API --> IAM[Identity and scope evaluation]
    API --> Domain[Business and reporting modules]
    API --> Jobs[Escalation and maintenance loops]
    IAM --> DB[(SQL Server)]
    Domain --> DB
    Jobs --> DB
    Domain --> Storage[File storage]
    Domain --> Integrations[External adapters]
```

The composition root builds middleware, checks database compatibility, starts optional jobs and mounts API routers under a common versioned prefix. Routes call module services and SQLAlchemy directly in different proportions. Several domains share physical tables via mapped imports. Browser caching and IIS rewrite behavior must be checked separately from the API middleware. The diagram describes repository deployment intent. Live IIS process counts, service identities, filesystem ACLs and network paths require runtime verification. [Application composition](../../backend/app/main.py) · [Deployment runbook](../../docs/IIS_RELEASE_PROCESS.md)
