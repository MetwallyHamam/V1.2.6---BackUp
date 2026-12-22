# Engineering standards proposal

Proposed engineering conventions for approval.

- Give each business rule one owner. Document allowed callers, transaction boundaries and what a commit must include.
- Maintain stable API paths, response schemas and permission semantics during internal refactoring. Record deliberate contract changes separately.
- Perform tenant scope and permission checks on the server. Cover representative negative cases with regression tests.
- Document request limits and pagination for list, report and upload routes. Measure performance before adding caching or indexes.
- Prefer component reuse after validating behavioral equivalence. Cover locales, responsive flows, focus and accessible status indicators.
- Record migration head, compatibility pair, rollback and verification with each release. Maintain a tested restore and worker restart procedure.
- Keep audit changes and implementation changes in separate review units. Redact operational identifiers and secrets from diagnostics.
