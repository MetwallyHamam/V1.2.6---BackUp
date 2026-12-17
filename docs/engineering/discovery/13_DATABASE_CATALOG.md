# Database catalog

[Database inventory](database_entities.json) contains **338** mapped table declarations, columns and ORM table arguments, **317** Alembic files with operation references, and **21** standalone SQL files. Captured declarations and migration references require reconciliation with conditional migration SQL and the actual database catalog. No live connection or database records were used during discovery. [backend/app/db/session.py:146](../../../backend/app/db/session.py#L146) [backend/app/db/compatibility.py:8](../../../backend/app/db/compatibility.py#L8) [backend/app/modules/tickets/models.py:227](../../../backend/app/modules/tickets/models.py#L227)

See [ERD](14_DATABASE_ERD.md), [module dependency matrix](22_MODULE_DEPENDENCY_MATRIX.md), and [read-only SQL metadata queries](runtime_metadata_queries.sql).
