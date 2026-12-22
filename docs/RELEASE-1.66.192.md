# MIHUB 1.66.192

Deployed to production IIS on 2026-12-22.

Support Assistant restores saved default tabs, including Ops. Close ticket acts in place and opens the resolution dialog when details are missing. Edit resolution has its own permission, `ticket.resolution.edit`, and requires assignment to the ticket. The migration initially grants that permission to the Administrator profile. Ticket detail displays the translated Back label. Pending Internal and Pending Vendor select Millensys, while Pending Client selects Customer / client.

Production API health reported version `1.66.192` and the database reported compatible revision `0329_edit_ticket_resolution`. Both frontend entry points and the four affected feature bundles matched the production build. The initial permission grant was checked directly in SQL Server.

SQL Server verified the copy-only backup at `E:/MiHUB/Storage/backups/MIHUB-pre-0329-20261222-123911-485473.bak`. Rollback copies of the application entry points are at `E:/MiHUB/backend/web.rollback-MIHUB-1.66.192.config` and `E:/MiHUB/Release/MIHUB-1.66.192-assistant-rollback`. The previous backend expects database revision `0328_root_cause_default`.
