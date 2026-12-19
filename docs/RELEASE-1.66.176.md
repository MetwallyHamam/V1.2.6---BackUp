# MIHUB 1.66.176

Deployed to live IIS on 2026-12-19. Ticket resolution now preselects Support Activity and Other in both ticket details and the board. Saved selections and manual edits take precedence. The Support Now open-ticket widget uses the open statuses defined in the workspace change. The deployed backend executable and main browser manifest use MIHUB names.

Thirty-one targeted frontend tests and twelve targeted backend tests passed. TypeScript, the Vite production build, PyInstaller packaging and the isolated staged backend health check passed. Live smoke checks passed for API health, database compatibility, main and Assistant entry points, manifest and ticket-resolution assets. An anonymous ticket request returned HTTP 401. Local tests covered default selection and precedence. The signed-in form was not exercised against live ticket data.

The live database already matched revision `0322_contract_checklist`. No migration or seed ran. The previous backend runtime remains available. Rollback copies are under `E:\MiHUB\Release\MIHUB-1.66.176-rollback` for the frontend and `E:\MiHUB\backend\web.rollback-MIHUB-1.66.176.config` for the backend configuration.

## Support Assistant frontend follow-ups

Both installed app manifests now launch Support Assistant. An older installed MIHUB shortcut that still opens the root redirects into the Assistant. The live manifests and frontend entry points were verified. Frontend rollback files are in `E:\MiHUB\Release\assistant-shortcut-rollback-20261219-033626162`.

My Notes is available from the Assistant toolbar. Quick actions opens the same autosaving note editor. Twenty-one focused tests passed, including saving an Assistant note without opening another window. TypeScript and the production build passed. The live Assistant entry point and both related JavaScript files were verified against the staged build. Frontend rollback files are in `E:\MiHUB\Release\assistant-notes-rollback-20261219-034300534`.

Caller search is live in ticket creation, pre-ticket creation, and pre-ticket conversion. The field searches active contacts for the selected client by name, phone number, or email after two characters. Eighteen Assistant tests, TypeScript, and the production build passed. The live entry bundle matched the staged checksum and backend health remained OK. Frontend rollback files are in `E:\MiHUB\Release\caller-search-rollback-20261219-145018548`.

Ticket origin update is live. Staff creation defaults to Call Center and offers Phone, Chat, Email and Monitoring alert. Portal attribution remains automatic. The ticket filter shows all six origins and retains historic options. Existing ticket values were retained. TypeScript, origin checks and the production build passed. Live entry and ticket-list assets matched the staged checksums and backend health remained OK. Frontend rollback files are in `E:\MiHUB\Release\ticket-origin-rollback-20261219-161041624`.
