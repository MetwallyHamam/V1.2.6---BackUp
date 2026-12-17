# Runtime dependencies

The primary runtime depends on a browser-hosted SPA, Python or standalone Uvicorn, its configured ORM driver and DB, and storage for attachments, backups and logs. IIS deployments depend on URL Rewrite and HttpPlatformHandler according to repository configuration. Integration providers are conditional on app configuration. [frontend/vite.config.ts:1](../../../frontend/vite.config.ts#L1) [frontend/public/web.config:1](../../../frontend/public/web.config#L1) [backend/web.config:27](../../../backend/web.config#L27) [backend/supporthub_runtime.py:36](../../../backend/supporthub_runtime.py#L36) [backend/pyproject.toml:1](../../../backend/pyproject.toml#L1) [backend/app/core/config.py:8](../../../backend/app/core/config.py#L8)

See [version declarations](02_TECHNOLOGY_STACK.md) and [integration catalog](20_INTEGRATION_CATALOG.md) for process-specific dependencies.
