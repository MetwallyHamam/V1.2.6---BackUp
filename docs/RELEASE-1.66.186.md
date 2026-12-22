# MIHUB 1.66.186

Deployed to production IIS on December 21, 2026.

Ticket creation keeps Additional Information inline on desktop, mobile, and the installed Support Assistant PWA. Caller search prioritizes name prefixes. The plus button in the caller field opens the existing caller dialog without leaving the ticket form.

Administrators can enable automatic draft recovery in Ticket Form Settings. It defaults off. When enabled, the current browser tab or PWA window retains entered ticket fields when the user backs out and returns. Successful creation clears the draft. Users reselect attachments after restoring a draft.

TypeScript, the production frontend build, focused frontend and backend tests, and packaged runtime startup passed. Production health reports version 1.66.186 and compatible database revision 0325_call_center_ticket_client. The new settings endpoint requires authentication. The web and PWA ticket creation URLs serve the new bundle. No migration was required.

Rollback copies are in E:/MiHUB/backend/web.rollback-MIHUB-1.66.186.config and E:/MiHUB/Release/MIHUB-1.66.186-frontend-rollback.
