# MIHUB 1.66.189

Deployed to production IIS on December 21, 2026.

- Create Ticket has a Clean up description action with Undo. It removes pasted labels and values already captured in the form and keeps extra notes and unmatched values.
- Ticket status changes require the assigned engineer. Employees with self-assignment and start-progress permissions can claim and start a ticket assigned to the shared Support account in one operation.

The production frontend and Windows backend builds passed. IIS served the verified web and Support Assistant entry points and ticket bundles. Backend health reported version 1.66.189, and database revision `0326_call_center_branch_create` reported compatible. The deployment required no database migration.

The previous backend configuration is at `E:/MiHUB/backend/web.rollback-MIHUB-1.66.189.config`. Previous frontend entry points are in `E:/MiHUB/Release/MIHUB-1.66.189-ticket-workflow-rollback`.
