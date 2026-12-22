# MIHUB 1.66.182

Deployed to production IIS on December 20, 2026.

Ticket Form Settings can make Assigned engineer mandatory for employees who have assignment permission. The selected default assignee satisfies the requirement. The production setting was off at deployment.

Targeted backend tests, frontend type checking, the Vite build, and packaged startup passed. Production health, both frontend entry points, and the live ticket form asset were verified. The database remains on `0324_shift_type_icons`.

Backend rollback configuration: `E:/MiHUB/backend/web.rollback-MIHUB-1.66.182.config`. Frontend rollback files: `E:/MiHUB/Release/MIHUB-1.66.182-frontend-rollback`.
