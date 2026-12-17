# Existing engineering capabilities

| ID | Implementation | Evidence |
| --- | --- | --- |
| CAP-ACCESS | Data scope. Backend dependencies and object-level checks complement navigation visibility. | [backend/app/modules/iam/service.py:43](../../../backend/app/modules/iam/service.py#L43) [backend/app/api/dependencies.py:47](../../../backend/app/api/dependencies.py#L47) [frontend/src/layouts/AppLayout.tsx:1](../../../frontend/src/layouts/AppLayout.tsx#L1) |
| CAP-DB | Schema engineering. Alembic revisions, SQLAlchemy and compatibility checks support release safety. | [backend/app/db/compatibility.py:8](../../../backend/app/db/compatibility.py#L8) [backend/app/main.py:197](../../../backend/app/main.py#L197) |
| CAP-TRACE | Traceability. Structured logs, correlation IDs and audit rows. | [backend/app/main.py:183](../../../backend/app/main.py#L183) [backend/app/modules/iam/models.py:391](../../../backend/app/modules/iam/models.py#L391) [backend/app/core/logging.py:1](../../../backend/app/core/logging.py#L1) |
| CAP-CACHE | Query cache. Frontend cache providers and Axios request handling. | [frontend/src/main.tsx:1](../../../frontend/src/main.tsx#L1) [frontend/src/api/client.ts:1](../../../frontend/src/api/client.ts#L1) |
| CAP-BACKUP | Backup and recovery. SQL checksum verification, file backup and retention history. | [backend/app/modules/configuration/service.py:141](../../../backend/app/modules/configuration/service.py#L141) [backend/app/modules/maintenance/service.py:113](../../../backend/app/modules/maintenance/service.py#L113) |
| CAP-TEST | Automated tests. Pytest and Vitest are declared. Test outcomes require a separate authorized execution phase. | [backend/pyproject.toml:33](../../../backend/pyproject.toml#L33) [frontend/package.json:10](../../../frontend/package.json#L10) |
| CAP-PACKAGE | Release deployment. Standalone backend and frontend builds with IIS templates. | [backend/supporthub_runtime.py:1](../../../backend/supporthub_runtime.py#L1) [backend/web.config:27](../../../backend/web.config#L27) |
