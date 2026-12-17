# Background jobs catalog

| ID | Implementation | Evidence |
| --- | --- | --- |
| JOB-ESC | Escalation scheduling. Conditional in-process asyncio scheduler started by lifespan. Confirm deployed enablement and cadence. | [backend/app/main.py:126](../../../backend/app/main.py#L126) [backend/app/modules/escalations/scheduler.py:335](../../../backend/app/modules/escalations/scheduler.py#L335) |
| JOB-MAINT | Scheduled maintenance. Durable schedules and run history with SQL Server application lock support. Execution runs within the app process. | [backend/app/modules/maintenance/scheduler.py:15](../../../backend/app/modules/maintenance/scheduler.py#L15) [backend/app/modules/maintenance/service.py:163](../../../backend/app/modules/maintenance/service.py#L163) |
| JOB-IMPORT | Import processing. FastAPI BackgroundTasks receives confirmation callback. Restart recovery remains to be verified. | [backend/app/modules/imports/routes.py:108](../../../backend/app/modules/imports/routes.py#L108) |
| JOB-OUTLOOK-IN | Inbound mail. Notification and processing logic for Graph messages. Enabled dispatch cadence needs verification. | [backend/app/modules/outlook_email/routes.py:1](../../../backend/app/modules/outlook_email/routes.py#L1) [backend/app/modules/outlook_email/processor.py:140](../../../backend/app/modules/outlook_email/processor.py#L140) |
| JOB-OUTLOOK-OUT | Outbound mail. Outbound processing routines exist. Runtime enablement and retries require verification. | [backend/app/modules/outlook_email/outbound.py:1](../../../backend/app/modules/outlook_email/outbound.py#L1) |
| JOB-OP-GEN | Operation generation. Manual preview and apply generates scheduled operations. | [backend/app/modules/internal_operations/routes.py:352](../../../backend/app/modules/internal_operations/routes.py#L352) |
| JOB-VISIT-GEN | Visit generation. Authorized action generates contract visit occurrences. | [backend/app/modules/visits/routes.py:731](../../../backend/app/modules/visits/routes.py#L731) |
