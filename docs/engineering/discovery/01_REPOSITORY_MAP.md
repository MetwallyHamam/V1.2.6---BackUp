# Repository map

Baseline **main** at **274ee335b755db937049abc7ae2aa49a7ea3d4d3**. Clean working tree at the outset. [Tracked manifest](repository_inventory.json) covers 2383 paths before discovery. No AGENTS.md was found by the workspace file search.

| Path | Role | Evidence |
| --- | --- | --- |
| frontend/src | SPA entry, routes, pages, shared components, auth and request handling | [frontend/src/App.tsx:1](../../../frontend/src/App.tsx#L1) [frontend/src/api/client.ts:38](../../../frontend/src/api/client.ts#L38) |
| backend/app | Application entry, API dependencies, business modules, ORM and tests | [backend/app/main.py:372](../../../backend/app/main.py#L372) [backend/app/db/session.py:146](../../../backend/app/db/session.py#L146) |
| backend/alembic and backend/scripts | Migration definitions and maintenance/import utilities | [Database inventory](database_entities.json) |
| frontend/public and backend/web.config | Static content, SPA routing and backend hosting templates | [frontend/public/web.config:1](../../../frontend/public/web.config#L1) [backend/web.config:27](../../../backend/web.config#L27) |
| supporthub_local_ai_python | Independent AI service entry point and provider clients | [supporthub_local_ai_python/app/main.py:1](../../../supporthub_local_ai_python/app/main.py#L1) |
| scripts, deploy, operations, .github, Start | Build, deployment and operational materials | [Tracked manifest](repository_inventory.json) |
| docs, releases, backups, output, logs, storage, node_modules | Documentation, compiled artifacts, operational data and dependencies. Generated and sensitive contents were excluded. | [Inventory exclusions](repository_inventory.json) |
