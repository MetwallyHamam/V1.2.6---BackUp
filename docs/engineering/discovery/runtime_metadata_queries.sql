-- Read-only metadata collection. Execute only against a separately approved database.
SELECT s.name AS schema_name, t.name AS table_name, t.temporal_type_desc
FROM sys.tables t JOIN sys.schemas s ON t.schema_id = s.schema_id;
SELECT c.object_id, c.column_id, c.name, ty.name AS type_name, c.max_length,
       c.precision, c.scale, c.is_nullable, c.is_identity, c.is_computed
FROM sys.columns c JOIN sys.types ty ON ty.user_type_id = c.user_type_id;
SELECT * FROM sys.key_constraints;
SELECT * FROM sys.foreign_keys;
SELECT * FROM sys.foreign_key_columns;
SELECT * FROM sys.check_constraints;
SELECT * FROM sys.default_constraints;
SELECT * FROM sys.indexes;
SELECT * FROM sys.index_columns;
SELECT * FROM sys.sequences;
SELECT schema_id, name, object_id, type_desc FROM sys.objects
WHERE type IN ('V','P','PC','FN','IF','TF','FS','FT','TR','TA') AND is_ms_shipped = 0;
SELECT object_id, name, parent_id, is_disabled FROM sys.triggers;
SELECT schema_id, name FROM sys.schemas;
SELECT object_id, definition FROM sys.sql_modules;
SELECT * FROM sys.synonyms;
IF OBJECT_ID(N'dbo.alembic_version') IS NOT NULL SELECT version_num FROM dbo.alembic_version;
