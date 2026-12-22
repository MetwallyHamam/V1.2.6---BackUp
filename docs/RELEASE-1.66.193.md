# MIHUB 1.66.193

Deployed to production IIS on 2026-12-22.

The Executive Dashboard Agent KPI report lists Support agents with cursor pagination. Ticket cards and previews show the assigned engineer's name and photo, with initials when a photo is unavailable. The Support Assistant resolution dialog shows one root-cause input at a time. New timer-generated ticket worklogs are approved automatically.

Production API health reported version `1.66.193` and compatible database revision `0330_auto_approve_worklogs`. Both frontend entry points and the four affected feature bundles matched the build. The Agent KPI endpoint required authentication. The migration approved 20 existing untouched timer worklogs, and no eligible entries remained pending.

SQL Server verified the copy-only backup at `E:/MiHUB/Storage/backups/MIHUB-pre-0330-20261222-132025-723540.bak`. Rollback copies of the application entry points are at `E:/MiHUB/backend/web.rollback-MIHUB-1.66.193.config` and `E:/MiHUB/Release/MIHUB-1.66.193-kpi-rollback`. The previous backend expects database revision `0329_edit_ticket_resolution`. Downgrading the migration preserves completed worklog approvals and their audit records.
