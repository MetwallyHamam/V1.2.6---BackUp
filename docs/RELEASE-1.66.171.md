# Support Hub 1.66.171 release candidate

- Allows Client Portal users to be created with a client and no branch restriction. A client remains required, and selecting a branch keeps branch-scoped access.
- Uses the existing MIHUB URL at https://millensysonline.com/millensys/mihub/.
- No schema migration was added by this change. Check the package manifest for the expected database revision.
- The backend schema checks for both branch choices and the required client passed. Frontend TypeScript passed.
- The previous release's broader lint, type-check, and test failures remain open. Use this candidate for staging verification.
