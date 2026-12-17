# Caching assessment

Use browser caching for immutable assets and TanStack Query for permission-scoped browser data. Consider in-process caching only for measured safe, bounded lookups with explicit invalidation. Prefer precomputed reporting only when measured aggregation cost justifies its freshness cost. Avoid shared caching for authenticated payloads until key scoping and invalidation are proven. Distributed caching is deferred.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-10A | PARTIALLY_IMPLEMENTED · TanStack Query and IIS static cache rules exist. Sensitive caches require per-user and scope review. Check keys, invalidation and browser cache policy before adding a shared cache. Keep existing mechanisms by default. | [frontend/src/queryClient.ts:3](../../../frontend/src/queryClient.ts#L3) [frontend/public/web.config:19](../../../frontend/public/web.config#L19) |

Backlog: [ENG-01](30_IMPLEMENTATION_BACKLOG.md#eng-01), [ENG-08](30_IMPLEMENTATION_BACKLOG.md#eng-08).
