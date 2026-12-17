# Configuration catalog

| Source | Role | Evidence |
| --- | --- | --- |
| Settings class and environment templates | Process configuration and defaults | [backend/app/core/config.py:8](../../../backend/app/core/config.py#L8) [backend/.env.example:1](../../../backend/.env.example#L1) |
| IIS and runtime startup | HttpPlatform environment and executable process settings | [backend/web.config:27](../../../backend/web.config#L27) [backend/supporthub_runtime.py:15](../../../backend/supporthub_runtime.py#L15) |
| Vite build | Compile-time frontend base and API address | [frontend/vite.config.ts:4](../../../frontend/vite.config.ts#L4) [scripts/Build-SupportHubRelease.ps1:51](../../../scripts/Build-SupportHubRelease.ps1#L51) |
| Site settings | DB-backed server clock configuration refreshes through the DB dependency | [backend/app/db/session.py:125](../../../backend/app/db/session.py#L125) [backend/app/core/clock.py:1](../../../backend/app/core/clock.py#L1) |
| Feature policies | Policy endpoint registration and feature evaluation paths | [backend/app/main.py:28](../../../backend/app/main.py#L28) |
| Attachment settings | Managed IIS setting and conditional restart requirement | [backend/app/modules/configuration/service.py:49](../../../backend/app/modules/configuration/service.py#L49) [backend/app/modules/tickets/attachments.py:167](../../../backend/app/modules/tickets/attachments.py#L167) |

Runtime environment values, credentials and connection secrets were excluded. Process changes use startup/reload, Vite values use rebuild, and database settings depend on the individual consumer.
