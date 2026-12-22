# MIHUB 1.66.183

Deployed to production IIS on December 20, 2026.

The ticket context menu now includes **Add child ticket**. The assigned engineer can select another engineer in the same department and enter the escalation reason. The new ticket follows the existing parent-child closure rules.

TypeScript, three focused escalation and closure tests, the Vite production build, and the standalone backend startup check passed. Production API and database health, both frontend entry points, and the live ticket bundle were verified. The database remains on revision `0324_shift_type_icons`.

The backend rollback configuration is `E:/MiHUB/backend/web.rollback-MIHUB-1.66.183.config`. The frontend rollback files are in `E:/MiHUB/Release/MIHUB-1.66.183-frontend-rollback`.
