# MIHUB 1.66.178

Deployed to live IIS on 2026-12-19. Claim ticket assigns a ticket to the signed-in employee. Claim and start assigns it and moves it to In Progress in one transaction. Both actions are available in MIHUB and Support Assistant.

Caller records accept an optional WhatsApp username and an optional mobile number. For username-only callers, Open WhatsApp shows the username and lets agents copy it and open WhatsApp to search. A mobile number still opens the chat directly.

SQL Server is compatible at revision `0323_contact_whatsapp_username`. The first migration attempt rolled back when it encountered existing duplicate contact emails. The corrected migration preserved the existing disabled email constraint and left contact data intact. The pre-deployment COPY_ONLY backup was verified with checksum at `E:/MiHUB/Storage/backups/MillensysSupportHub-20261219-172558.bak`.

The staged runtime startup, live API and database health, anonymous HTTP 401, both frontend entry points, and checksums for six live feature assets passed. Live smoke checks did not create or modify any tickets or callers.

The previous runtime remains available. The saved backend configuration is `E:/MiHUB/backend/web.rollback-MIHUB-1.66.178.config`. It requires the previous database revision. The frontend rollback files are in `E:/MiHUB/Release/MIHUB-1.66.178-frontend-rollback`.
