# API engineering

Prioritize public or partner-facing contracts, large lists, reports and mutations that can be retried. Verify route consumers in the discovery API inventory and cover backward compatibility with contract tests. Keep existing versioning and error envelopes. Introduce idempotency only where the business command requires it.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-14A | PARTIALLY_IMPLEMENTED · Versioned routes, dependency enforcement and shared exception formatting are present. Prioritize contract snapshots around consumers and standardize documentation, errors and idempotency on changed endpoints. | [backend/app/main.py:372](../../../backend/app/main.py#L372) [backend/app/main.py:277](../../../backend/app/main.py#L277) |

Backlog: [ENG-02](30_IMPLEMENTATION_BACKLOG.md#eng-02), [ENG-03](30_IMPLEMENTATION_BACKLOG.md#eng-03), [ENG-08](30_IMPLEMENTATION_BACKLOG.md#eng-08).
