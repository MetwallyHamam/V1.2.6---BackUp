# Knowledge Base

**MOD-knowledge_base** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/knowledge · **articles** · API-e11c3675769b · [backend/app/modules/knowledge_base/routes.py:379](../../../../backend/app/modules/knowledge_base/routes.py#L379)
- POST /api/v1/knowledge · **create_article** · API-16fcc097b85d · [backend/app/modules/knowledge_base/routes.py:436](../../../../backend/app/modules/knowledge_base/routes.py#L436)
- DELETE /api/v1/knowledge/articles/{article_id} · **delete_article** · API-a7bff3930e4e · [backend/app/modules/knowledge_base/routes.py:748](../../../../backend/app/modules/knowledge_base/routes.py#L748)
- GET /api/v1/knowledge/articles/{article_id} · **get_article** · API-9aeb74e08560 · [backend/app/modules/knowledge_base/routes.py:470](../../../../backend/app/modules/knowledge_base/routes.py#L470)
- PATCH /api/v1/knowledge/articles/{article_id} · **update_article** · API-a7e29478750b · [backend/app/modules/knowledge_base/routes.py:633](../../../../backend/app/modules/knowledge_base/routes.py#L633)
- POST /api/v1/knowledge/articles/{article_id}/publish · **publish** · API-e90ee5136e25 · [backend/app/modules/knowledge_base/routes.py:676](../../../../backend/app/modules/knowledge_base/routes.py#L676)
- GET /api/v1/knowledge/articles/{article_id}/resources · **article_resources** · API-9ec87e715134 · [backend/app/modules/knowledge_base/routes.py:486](../../../../backend/app/modules/knowledge_base/routes.py#L486)
- POST /api/v1/knowledge/articles/{article_id}/resources/file · **upload_resource_file** · API-b1dab53570dc · [backend/app/modules/knowledge_base/routes.py:517](../../../../backend/app/modules/knowledge_base/routes.py#L517)
- POST /api/v1/knowledge/articles/{article_id}/resources/url · **add_resource_url** · API-fc0c826eb21b · [backend/app/modules/knowledge_base/routes.py:498](../../../../backend/app/modules/knowledge_base/routes.py#L498)
- DELETE /api/v1/knowledge/articles/{article_id}/resources/{resource_id} · **delete_resource** · API-b8738dd23924 · [backend/app/modules/knowledge_base/routes.py:581](../../../../backend/app/modules/knowledge_base/routes.py#L581)
- GET /api/v1/knowledge/articles/{article_id}/resources/{resource_id}/download · **download_resource** · API-c7dc6281f2d3 · [backend/app/modules/knowledge_base/routes.py:567](../../../../backend/app/modules/knowledge_base/routes.py#L567)
- POST /api/v1/knowledge/articles/{article_id}/unpublish · **unpublish** · API-b9030c714031 · [backend/app/modules/knowledge_base/routes.py:707](../../../../backend/app/modules/knowledge_base/routes.py#L707)
- GET /api/v1/knowledge/articles/{article_id}/versions · **article_versions** · API-3c02fafb9b8d · [backend/app/modules/knowledge_base/routes.py:599](../../../../backend/app/modules/knowledge_base/routes.py#L599)
- GET /api/v1/knowledge/categories · **knowledge_categories** · API-e1f86dd9b946 · [backend/app/modules/knowledge_base/routes.py:292](../../../../backend/app/modules/knowledge_base/routes.py#L292)
- GET /api/v1/knowledge/download-categories · **download_categories** · API-32ef15e2ae17 · [backend/app/modules/knowledge_base/routes.py:305](../../../../backend/app/modules/knowledge_base/routes.py#L305)
- POST /api/v1/knowledge/download-categories · **create_download_category** · API-c8e6b356e1b8 · [backend/app/modules/knowledge_base/routes.py:317](../../../../backend/app/modules/knowledge_base/routes.py#L317)
- DELETE /api/v1/knowledge/download-categories/{category_id} · **delete_download_category** · API-fd6ff4457411 · [backend/app/modules/knowledge_base/routes.py:352](../../../../backend/app/modules/knowledge_base/routes.py#L352)
- PATCH /api/v1/knowledge/download-categories/{category_id} · **update_download_category** · API-758857134a3e · [backend/app/modules/knowledge_base/routes.py:331](../../../../backend/app/modules/knowledge_base/routes.py#L331)
- POST /api/v1/knowledge/tickets/{ticket_id}/articles/{article_id}/apply-resolution · **apply_article_resolution** · API-ffffa476cac8 · [backend/app/modules/knowledge_base/routes.py:860](../../../../backend/app/modules/knowledge_base/routes.py#L860)
- GET /api/v1/knowledge/tickets/{ticket_id}/links · **ticket_article_links** · API-744e600c29d9 · [backend/app/modules/knowledge_base/routes.py:793](../../../../backend/app/modules/knowledge_base/routes.py#L793)
- POST /api/v1/knowledge/tickets/{ticket_id}/links · **link_article** · API-1275ee2bf510 · [backend/app/modules/knowledge_base/routes.py:936](../../../../backend/app/modules/knowledge_base/routes.py#L936)
- DELETE /api/v1/knowledge/tickets/{ticket_id}/links/{link_id} · **unlink_article** · API-ce6205541459 · [backend/app/modules/knowledge_base/routes.py:996](../../../../backend/app/modules/knowledge_base/routes.py#L996)
- GET /api/v1/knowledge/tickets/{ticket_id}/recommendations · **ticket_knowledge_recommendations** · API-218c531c3df4 · [backend/app/modules/knowledge_base/routes.py:823](../../../../backend/app/modules/knowledge_base/routes.py#L823)

## Data ownership and dependencies

- Tables: DB-knowledge_articles, DB-knowledge_categories, DB-knowledge_download_categories, DB-knowledge_article_products, DB-knowledge_article_modules, DB-knowledge_article_services, DB-knowledge_article_clients, DB-knowledge_article_versions, DB-knowledge_article_resources, DB-ticket_article_links, DB-knowledge_usage
- Imports from: MOD-clients, MOD-iam, MOD-tickets
- Imported by: MOD-client_portal, MOD-dashboards, MOD-kpis, MOD-platform, MOD-service_management, MOD-uat

## Source index

- [backend/app/modules/knowledge_base/__init__.py](../../../../backend/app/modules/knowledge_base/__init__.py)
- [backend/app/modules/knowledge_base/models.py](../../../../backend/app/modules/knowledge_base/models.py)
- [backend/app/modules/knowledge_base/routes.py](../../../../backend/app/modules/knowledge_base/routes.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 23. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: knowledge.approve, knowledge.create, knowledge.view
- Browser consumers linked by request template: [frontend/src/pages/KnowledgePage.tsx](../../../../frontend/src/pages/KnowledgePage.tsx), [frontend/src/pages/TicketDetailPage.tsx](../../../../frontend/src/pages/TicketDetailPage.tsx), [frontend/src/pages/TicketsPage.tsx](../../../../frontend/src/pages/TicketsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: No direct name match. This is not a coverage result.

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-knowledge_article_clients | 2 | MOD-client_portal, MOD-knowledge_base, MOD-tickets, MOD-uat | [backend/app/modules/knowledge_base/models.py:113](../../../../backend/app/modules/knowledge_base/models.py#L113) |
| DB-knowledge_article_modules | 2 | MOD-knowledge_base, MOD-service_management, MOD-tickets, MOD-uat | [backend/app/modules/knowledge_base/models.py:101](../../../../backend/app/modules/knowledge_base/models.py#L101) |
| DB-knowledge_article_products | 2 | MOD-knowledge_base, MOD-service_management, MOD-tickets, MOD-uat | [backend/app/modules/knowledge_base/models.py:95](../../../../backend/app/modules/knowledge_base/models.py#L95) |
| DB-knowledge_article_resources | 13 | MOD-knowledge_base | [backend/app/modules/knowledge_base/models.py:130](../../../../backend/app/modules/knowledge_base/models.py#L130) |
| DB-knowledge_article_services | 2 | MOD-knowledge_base, MOD-tickets, MOD-uat | [backend/app/modules/knowledge_base/models.py:107](../../../../backend/app/modules/knowledge_base/models.py#L107) |
| DB-knowledge_article_versions | 9 | MOD-knowledge_base, MOD-service_management, MOD-tickets, MOD-uat | [backend/app/modules/knowledge_base/models.py:117](../../../../backend/app/modules/knowledge_base/models.py#L117) |
| DB-knowledge_articles | 23 | MOD-client_portal, MOD-dashboards, MOD-knowledge_base, MOD-kpis, MOD-service_management, MOD-tickets, MOD-uat | [backend/app/modules/knowledge_base/models.py:19](../../../../backend/app/modules/knowledge_base/models.py#L19) |
| DB-knowledge_categories | 4 | MOD-knowledge_base, MOD-tickets | [backend/app/modules/knowledge_base/models.py:80](../../../../backend/app/modules/knowledge_base/models.py#L80) |
| DB-knowledge_download_categories | 3 | MOD-knowledge_base | [backend/app/modules/knowledge_base/models.py:88](../../../../backend/app/modules/knowledge_base/models.py#L88) |
| DB-knowledge_usage | 10 | MOD-knowledge_base | [backend/app/modules/knowledge_base/models.py:162](../../../../backend/app/modules/knowledge_base/models.py#L162) |
| DB-ticket_article_links | 6 | MOD-knowledge_base, MOD-tickets, MOD-uat | [backend/app/modules/knowledge_base/models.py:148](../../../../backend/app/modules/knowledge_base/models.py#L148) |
