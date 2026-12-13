# Support Hub 1.66.170 release candidate

Built from commit `df3caa8` for the MIHUB deployment at `https://millensysonline.com/millensys/mihub/`.

- Compiles the frontend for the lowercase IIS application path and its child backend.
- Includes progressive web app updates and dashboard card drill-down changes.
- Includes a versioned backend IIS template. Supply the destination connection, secrets, and storage settings before starting IIS.
- Verify the restored database against the revision in `release-manifest.json` before cutover.

The normal release gate did not pass backend Ruff and MyPy checks. This candidate was packaged separately for deployment testing.
TypeScript and the production frontend build passed. Vitest reported 212 passing and 6 failing tests, plus 1 unhandled error. The backend test suite and frontend lint did not complete.
