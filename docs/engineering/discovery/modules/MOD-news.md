# News

**MOD-news** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/news · **list_news** · API-3ef35c60918b · [backend/app/modules/news/routes.py:227](../../../../backend/app/modules/news/routes.py#L227)
- POST /api/v1/news · **create_news** · API-b2ec65ac5aeb · [backend/app/modules/news/routes.py:271](../../../../backend/app/modules/news/routes.py#L271)
- GET /api/v1/news/mention-candidates · **list_news_mention_candidates** · API-c6177c72cade · [backend/app/modules/news/routes.py:259](../../../../backend/app/modules/news/routes.py#L259)
- DELETE /api/v1/news/{post_id} · **delete_news** · API-7f5bafd6365f · [backend/app/modules/news/routes.py:379](../../../../backend/app/modules/news/routes.py#L379)
- PUT /api/v1/news/{post_id} · **update_news** · API-4bdc2d7a0b92 · [backend/app/modules/news/routes.py:296](../../../../backend/app/modules/news/routes.py#L296)
- POST /api/v1/news/{post_id}/action · **news_action** · API-0f920e3f7850 · [backend/app/modules/news/routes.py:406](../../../../backend/app/modules/news/routes.py#L406)
- GET /api/v1/news/{post_id}/comments · **list_comments** · API-6a27fdf17a5b · [backend/app/modules/news/routes.py:448](../../../../backend/app/modules/news/routes.py#L448)
- POST /api/v1/news/{post_id}/comments · **add_comment** · API-e1873227a07d · [backend/app/modules/news/routes.py:456](../../../../backend/app/modules/news/routes.py#L456)
- GET /api/v1/news/{post_id}/image · **get_image** · API-72c5b4c9d66b · [backend/app/modules/news/routes.py:536](../../../../backend/app/modules/news/routes.py#L536)
- POST /api/v1/news/{post_id}/image · **upload_image** · API-50964e718ef6 · [backend/app/modules/news/routes.py:500](../../../../backend/app/modules/news/routes.py#L500)
- POST /api/v1/news/{post_id}/like · **toggle_like** · API-57f09c9d856a · [backend/app/modules/news/routes.py:436](../../../../backend/app/modules/news/routes.py#L436)
- POST /api/v1/news/{post_id}/poll/{option_id} · **vote_poll** · API-373763f8238d · [backend/app/modules/news/routes.py:485](../../../../backend/app/modules/news/routes.py#L485)
- POST /api/v1/news/{post_id}/publish · **publish_news** · API-125a2380b925 · [backend/app/modules/news/routes.py:322](../../../../backend/app/modules/news/routes.py#L322)
- POST /api/v1/news/{post_id}/unpublish · **unpublish_news** · API-411b6a71b110 · [backend/app/modules/news/routes.py:356](../../../../backend/app/modules/news/routes.py#L356)

## Data ownership and dependencies

- Tables: DB-news_posts, DB-news_user_actions, DB-news_likes, DB-news_comments, DB-news_mentions, DB-news_poll_options, DB-news_poll_votes
- Imports from: MOD-iam, MOD-notifications
- Imported by: MOD-platform

## Source index

- [backend/app/modules/news/__init__.py](../../../../backend/app/modules/news/__init__.py)
- [backend/app/modules/news/models.py](../../../../backend/app/modules/news/models.py)
- [backend/app/modules/news/routes.py](../../../../backend/app/modules/news/routes.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 14. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: news.create, news.manage, news.publish, news.view
- Browser consumers linked by request template: [frontend/src/components/NewsAnnouncementDialog.tsx](../../../../frontend/src/components/NewsAnnouncementDialog.tsx), [frontend/src/pages/NewsPage.tsx](../../../../frontend/src/pages/NewsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_news.py](../../../../backend/app/tests/test_news.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-news_comments | 5 | MOD-news | [backend/app/modules/news/models.py:79](../../../../backend/app/modules/news/models.py#L79) |
| DB-news_likes | 4 | MOD-news | [backend/app/modules/news/models.py:69](../../../../backend/app/modules/news/models.py#L69) |
| DB-news_mentions | 3 | MOD-news | [backend/app/modules/news/models.py:90](../../../../backend/app/modules/news/models.py#L90) |
| DB-news_poll_options | 4 | MOD-news | [backend/app/modules/news/models.py:98](../../../../backend/app/modules/news/models.py#L98) |
| DB-news_poll_votes | 5 | MOD-news | [backend/app/modules/news/models.py:106](../../../../backend/app/modules/news/models.py#L106) |
| DB-news_posts | 20 | MOD-news | [backend/app/modules/news/models.py:21](../../../../backend/app/modules/news/models.py#L21) |
| DB-news_user_actions | 7 | MOD-news | [backend/app/modules/news/models.py:52](../../../../backend/app/modules/news/models.py#L52) |
