-- Approved staging only. Metadata and aggregate counters. Do not change any server or database option.
SELECT DB_NAME() AS database_name, compatibility_level, is_read_committed_snapshot_on,
       snapshot_isolation_state_desc
FROM sys.databases WHERE database_id = DB_ID();

SELECT desired_state_desc, actual_state_desc, readonly_reason
FROM sys.database_query_store_options;

SELECT TOP (30)
    query_hash, COUNT_BIG(*) AS plan_cache_entries, SUM(execution_count) AS executions,
    SUM(total_logical_reads) AS logical_reads, SUM(total_worker_time) AS worker_microseconds,
    SUM(total_elapsed_time) AS elapsed_microseconds
FROM sys.dm_exec_query_stats
WHERE EXISTS (
    SELECT 1 FROM sys.dm_exec_plan_attributes(plan_handle) AS attribute
    WHERE attribute.attribute = N'dbid' AND TRY_CONVERT(int, attribute.value) = DB_ID()
)
GROUP BY query_hash
ORDER BY SUM(total_logical_reads) DESC;

SELECT status, wait_type, COUNT_BIG(*) AS requests,
       SUM(CASE WHEN blocking_session_id > 0 THEN 1 ELSE 0 END) AS blocked_requests
FROM sys.dm_exec_requests WHERE database_id = DB_ID() AND session_id <> @@SPID
GROUP BY status, wait_type;

SELECT SCHEMA_NAME(t.schema_id) AS schema_name, t.name AS table_name,
       i.index_id, i.name AS index_name, i.type_desc, i.is_unique,
       COALESCE(u.user_seeks,0) AS user_seeks, COALESCE(u.user_scans,0) AS user_scans,
       COALESCE(u.user_lookups,0) AS user_lookups, COALESCE(u.user_updates,0) AS user_updates
FROM sys.tables AS t JOIN sys.indexes AS i ON t.object_id=i.object_id
LEFT JOIN sys.dm_db_index_usage_stats AS u ON u.database_id=DB_ID()
    AND u.object_id=i.object_id AND u.index_id=i.index_id
WHERE t.is_ms_shipped=0
ORDER BY schema_name, table_name, i.index_id;

SELECT state_desc, COUNT_BIG(*) AS connections FROM sys.dm_exec_sessions AS s
CROSS APPLY (SELECT CASE WHEN s.status = N'running' THEN N'running' ELSE N'other' END AS state_desc) AS state
WHERE is_user_process=1 AND database_id=DB_ID() GROUP BY state_desc;
