# Local Ai Sidecar

**MOD-local_ai_sidecar** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

No endpoint binding established. Inspect the source references and incoming dependencies.

## Data ownership and dependencies

- Tables: No mapped table identified.
- Imports from: None found by import scan.
- Imported by: None found by import scan.

## Source index

- [supporthub_local_ai_python/app/__init__.py](../../../../supporthub_local_ai_python/app/__init__.py)
- [supporthub_local_ai_python/app/config.py](../../../../supporthub_local_ai_python/app/config.py)
- [supporthub_local_ai_python/app/main.py](../../../../supporthub_local_ai_python/app/main.py)
- [supporthub_local_ai_python/app/models.py](../../../../supporthub_local_ai_python/app/models.py)
- [supporthub_local_ai_python/app/ollama_client.py](../../../../supporthub_local_ai_python/app/ollama_client.py)
- [supporthub_local_ai_python/app/openai_client.py](../../../../supporthub_local_ai_python/app/openai_client.py)
- [supporthub_local_ai_python/app/services.py](../../../../supporthub_local_ai_python/app/services.py)
- [supporthub_local_ai_python/requirements.txt](../../../../supporthub_local_ai_python/requirements.txt)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Independently registered sidecar routes

- GET /health · API-SIDECAR-HEALTH-GET · [source](../../../../supporthub_local_ai_python/app/main.py#L22)
- GET /ready · API-SIDECAR-READY-GET · [source](../../../../supporthub_local_ai_python/app/main.py#L33)
- POST /api/ai/tickets/intake · API-SIDECAR-TICKET_INTAKE-POST · [source](../../../../supporthub_local_ai_python/app/main.py#L45)
- POST /api/ai/tickets/resolution · API-SIDECAR-TICKET_RESOLUTION-POST · [source](../../../../supporthub_local_ai_python/app/main.py#L65)

## Cross-references

- Route-derived feature candidates: 4. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: None extracted. Review router scope and dependency guards.
- Browser consumers linked by request template: No direct inline match. Wrapper and external consumers remain possible.
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: No direct name match. This is not a coverage result.
