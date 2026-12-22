# MIHUB 1.66.187

Deployed to production IIS on December 21, 2026.

System Operations → AI service now controls AI assistance in ticket creation and resolution. The switch controls both the ticket buttons and the corresponding backend requests. The deployment preserved the existing effective AI setting.

The Call Center system profile can add branches to clients within its scope using the plus button in the searchable Branch field. Additional Information follows the contract fields, with category, subcategory, impact, urgency, and priority beneath it on desktop, mobile, and in the installed Support Assistant PWA.

TypeScript, the production build, and focused ticket, AI, and permission tests passed. Production reported version 1.66.187 and compatible revision 0326_call_center_branch_create. The Call Center database grant and both IIS frontend entry points were verified. The packaged migration command failed before the IIS switch. The workspace Alembic runner applied the same reviewed migration successfully.

Verified copy-only SQL backup: MillensysSupportHub-pre-1.66.187-20261221-083327-773240.bak. Backend configuration rollback is at E:/MiHUB/backend/web.rollback-MIHUB-1.66.187.config. Frontend entry points are backed up at E:/MiHUB/Release/MIHUB-1.66.187-frontend-rollback. A backend rollback also requires reversing the new grant and returning the database revision to 0325_call_center_ticket_client.
