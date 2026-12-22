# MIHUB 1.66.179

Deployed to IIS on 2026-12-19. The Assigned engineer dropdown in ticket creation lists active employees in the Support department. The API filter uses the directory department and supports records that only have the legacy Support department name.

Two targeted API tests, TypeScript, the frontend production build, and packaged backend startup passed. A read-only query against the production database returned 27 eligible Support employees. Both live entry points and the served frontend bundle were verified. The backend passed health and authorization smoke checks after two startup retries.

SQL Server remains at `0323_contact_whatsapp_username`. The previous backend configuration is `E:/MiHUB/backend/web.rollback-MIHUB-1.66.179.config`. The frontend rollback is in `E:/MiHUB/Release/MIHUB-1.66.179-frontend-rollback`.
