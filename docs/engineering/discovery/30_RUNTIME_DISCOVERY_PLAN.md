# Runtime discovery plan

Use a separately approved environment and scoped read-only credentials. Log the environment, revision, timestamp and evidence type. Redact account details, tokens, secrets and customer information.

1. Confirm IIS bindings, physical paths, process identity, worker settings, deployed package version and health with authorized access.
2. Capture route metadata in staging using synthetic accounts. Compare static router bindings and dynamic paths with the [API inventory](endpoints.json).
3. Run the [read-only SQL Server metadata queries](runtime_metadata_queries.sql) against the approved database and compare with ORM definitions and migrations.
4. Verify permission and object scope by synthetic user, organization, customer and branch. Record expected versus actual outcomes.
5. Verify worker concurrency, timeout, restart and job recovery using isolated workloads.
6. Verify backup restoration by restoring to a designated isolated environment and exercising selected workflows.
7. Reconcile runtime evidence with the [completion gates](28_DISCOVERY_LIMITATIONS.md) and [unresolved questions](29_UNRESOLVED_QUESTIONS.md).
