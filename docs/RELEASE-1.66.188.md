# MIHUB 1.66.188

Deployed to production IIS on December 21, 2026.

Resolving a ticket directly from Assigned now records the In Progress timestamp at resolution if no earlier timestamp exists. Resolve and Close is the default for newly created accounts that have ticket closure permission. Existing preferences remain in effect, and engineers can save their own default from the ticket resolution dialog. Both the ticket detail and board flows collect the required resolution details when closing.

Ticket creation also accepts labeled clipboard text in Description and resolves unique client, branch, caller, product, and module matches without AI. The engineer reviews the result before submitting.

TypeScript, focused backend and frontend workflow tests, the non-AI paste test, the frontend production build, and packaged runtime startup passed. IIS served the updated web and PWA entries and their feature bundles. Two backend startup probes timed out during the switch, followed by successful health and database checks. Database revision 0326_call_center_branch_create remains compatible. No database migration was required.

Rollback configuration is at E:/MiHUB/backend/web.rollback-MIHUB-1.66.188.config. The previous frontend entries are in E:/MiHUB/Release/MIHUB-1.66.188-frontend-rollback.

A production frontend update preserves the full pasted text in Description while leaving autofilled fields editable. Both web and PWA ticket creation entries serve the verified bundle. The frontend rollback files are in E:/MiHUB/Release/MIHUB-1.66.188-preserve-paste-frontend-rollback.

A follow-up frontend deployment adds nearest matching for pasted ticket labels, including pipe-separated client and branch values and spelling variants in active caller names within the matched client. Exact matches remain preferred, close ties are left for review, and the full Description stays editable. The live web and PWA bundle checksum matched the verified build. Rollback entries are in E:/MiHUB/Release/MIHUB-1.66.188-nearest-paste-frontend-rollback.

A subsequent frontend deployment recognizes short registered client names within pasted client and branch text and accepts a unique partial client-name match. Both GDR paste formats passed intake regression tests. The web and PWA bundle checksum matched the verified build. Rollback entries are in E:/MiHUB/Release/MIHUB-1.66.188-client-name-paste-frontend-rollback.

A frontend deployment extends partial-name ticket paste matching to Product, Module, and Caller. Module matching is limited to the selected product, and caller matching is limited to active callers for the selected client. Nine intake tests passed, and the live web and PWA bundle checksum matched the verified build. Rollback entries are in E:/MiHUB/Release/MIHUB-1.66.188-partial-ticket-fields-frontend-rollback.

A frontend performance update skips the saved-view wait for Tickets users with no saved default and loads the shared quick-action Create Ticket form on demand. The shared startup bundle is 46 KB smaller before compression. The production build and 28 focused tests passed. IIS served the verified Tickets, Create Ticket, and shared bundles on web and PWA. Rollback entry points are in E:/MiHUB/Release/MIHUB-1.66.188-tickets-load-frontend-rollback.

A frontend deployment adds Workflow and Add child ticket to the Support Assistant engineer card menu and Call Center recent-ticket menu. It uses the existing ticket status and child creation dialogs with the existing permission and parent eligibility checks. TypeScript, 39 focused tests, and the production build passed. IIS served verified Assistant and ticket bundles. Rollback entries are in E:/MiHUB/Release/MIHUB-1.66.188-assistant-ticket-actions-frontend-rollback.
