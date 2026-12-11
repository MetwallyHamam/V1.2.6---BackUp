# Migration and rollback plan

## Strategy

Use expand → backfill/reconcile → dual-compatible operation → validate → constrain → retire only after an approved compatibility window.

1. Back up and verify restore before every rehearsal/production change.
2. Inventory row counts, nulls, duplicates, orphans, status distributions and index sizes.
3. Add new tables/nullable columns/indexes without changing existing semantics.
4. Deploy code that can read legacy and new representations; write new links where deterministic.
5. Backfill in bounded, restartable batches with a reconciliation report and idempotent marker.
6. Route ambiguous records to manual mapping; never guess customer/project identity.
7. Validate counts, checksums, foreign keys, permissions, query plans and mandatory regressions.
8. Tighten constraints only in a later revision after the unresolved count is accepted as zero or explicitly exempted.
9. Deprecate legacy routes/fields only with telemetry, notice and approved retention.

## Rollback

- Before constraint stage: roll application back and leave additive nullable data dormant.
- After backfill: retain reconciliation and new rows; disable new feature flags rather than delete data.
- After constraint stage: prefer roll-forward correction. A downgrade must not discard project, UAT, deployment or handover history.
- If a destructive downgrade is unavoidable, stop and obtain explicit approval after verified backup/restore.

## Required rehearsals

Clean install; latest production-like upgrade; large-table duration/locking; failure and restart mid-backfill; application version N/N-1 compatibility; SQL Server-generated SQL review; restore rehearsal; permission and customer-isolation verification.

## High-risk reconciliations

Multi-customer scope inference, UAT/deployment-to-project association, duplicated handover families, lifecycle status mapping and existing schedule/commitment semantics.
