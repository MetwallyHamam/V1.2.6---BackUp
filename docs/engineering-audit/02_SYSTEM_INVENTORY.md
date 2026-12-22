# System inventory

| Layer | Repository evidence |
| --- | --- |
| Backend | Python 3.12 in CI. FastAPI, Uvicorn, Pydantic, SQLAlchemy 2, Alembic and pymssql dependency ranges in [pyproject.toml](../../backend/pyproject.toml). |
| Frontend | React, MUI, React Router, TanStack Query, Axios, i18next, TypeScript, Vite and Vitest. Declared ranges are in [package.json](../../frontend/package.json). |
| API and UI entry | FastAPI application factory and registrations in [main.py](../../backend/app/main.py). SPA routes in [App.tsx](../../frontend/src/App.tsx). Main and Assistant entry build in [vite.config.ts](../../frontend/vite.config.ts). |
| Authorization | IAM permission/scope evaluation and route dependencies. Ticket visibility also applies at query level in [tickets/service.py](../../backend/app/modules/tickets/service.py). |
| Persistence | SQLAlchemy sessions, dialect-aware setup and pooling in [session.py](../../backend/app/db/session.py). SQL Server workflow and SQLite test fixtures. |
| Background and integration | Maintenance and escalation schedulers under backend lifespan. Integration candidates and adapters in integrations, notifications, Outlook email and local AI. |
| Operations | IIS frontend rewrite and backend httpPlatform, release tooling and backup scripts in [deploy](../../deploy), [scripts](../../scripts), [IIS runbook](../../docs/IIS_RELEASE_PROCESS.md). |
| Test infrastructure | Pytest, FastAPI TestClient and SQLite fixtures; SQL Server CI smoke and migration, Vitest frontend. |
 
The [machine-readable inventory](source-inventory.json) records 1205 source route decorators, 343 mapped declarations with foreign-key and constraint literals, 324 migration records, 116 literal frontend route occurrences and deployment directive names without settings values. Route decorators use local paths and may include documentation or test fixtures. Registration and effective prefixes require checking the owning router and application. Pinned deployed package builds and enabled integrations require release artifact evidence.

Third-party adapters are held behind module-specific integrations. Shared utilities include database session and clock handling, ticket visibility, Axios auth and regional date formatting. Operational configuration is split between environment settings, IIS configuration and application site settings. Inspect persistent data only within an approved environment.
