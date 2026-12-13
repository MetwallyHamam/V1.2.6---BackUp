# MIHUB engineering fit review

**Reviewed on 13 December 2026.** This review covers the current source and a read-only inspection of local SupportHub and IIS. It supplements the [department routing implementation plan](MIHUB_DEPARTMENT_ROUTING_IMPLEMENTATION_PLAN.md).

## Recommendation

Add MIHUB as an IIS frontend application at `/MILLENSYS/MIHUB` and reuse the existing SupportHub API, database, and employee accounts. Use one application router and a workspace registry with explicit landing routes. Add workspace entry URLs first, then migrate individual deep links after their route contracts are tested. Publish the new frontend alongside `/SupportHub`, keeping existing links and one backend runtime during the pilot.

Use the effective primary department for the default landing. Use existing permissions for workspace entry and actions. Apply client, branch, team, project, and organization scope at each API that returns or modifies records.

## Current system fit

| Area | What exists today | What MIHUB needs |
|---|---|---|
| Employee and customer identity | Employee accounts already have department IDs, effective-dated memberships, profiles, overrides, and client and branch scopes. External Client Portal accounts already have their own identity type. | Keep existing accounts. Resolve employee workspace entitlements and department defaults through one shared service. |
| Sign-in and navigation | Login honors password changes, return paths, browser workspace preferences, and the existing Implementation role landing. Protected routes independently handle some default redirects. | Use the same destination policy after sign-in, password change, and session restore. Preserve authorized deep links and revalidate them against current access. |
| Implementation | A dedicated sign-in, assigned work, Team Delivery, Intake, Capacity, and independent handover review are deployed. | Map the new entry to these routes and retain the engineer, team leader, and manager landing rules. |
| Support and Client Portal | Both have established screens. Client Portal endpoints already use customer scope. | Add stable workspace entries. Verify the portal account boundary on root navigation and on direct record URLs. |
| Projects | The project workspace and portfolio permissions already exist. | Map the Projects entry to the workspace and require its existing portfolio grants. |
| Call Center | The Support Assistant, pre-ticket queue, and conversion workflow are implemented. The active local Call Center profile has the existing Support Assistant and queue grants. | Reuse agent intake. Define and enforce a team-scoped queue for a Team Leader before enabling that view. |
| Top Management | The dedicated Top Management Dashboard already runs at `/management-dashboards`. The local Top Management profile has its route grant and the separate executive analytics grant. | Route the Management entry to the existing dashboard. Verify dashboard, report, export, and drill-down scope with the actual executive profiles. |

The live audit found **51 active employees**. Six have no effective primary membership, including three employees with no department on their user record. No employee had more than one active primary membership in the snapshot, and the stored department matched the effective primary membership wherever both were present. The live project department is displayed as **Project Manger**. Map by verified department ID or code so spelling and display-name changes do not affect routing.

## Findings that affect rollout

### High. Call Center queue access currently has no team filter

The general pre-ticket list and export check queue or report permissions, then filter by items such as status and search. They do not apply an actor-specific team filter. The conversion route reads the item by ID and checks its workflow state and claim after checking conversion permission. Existing conversion creates a linked support ticket with an idempotency key, so the handoff can be reused. Before granting Team Leader access, use the same scoped query for list, totals, export, record detail, and mutations. Define an explicit wider scope for existing central processors where their current duties require it.

Sources: [pre-ticket queue and conversion](../../backend/app/modules/pre_tickets/routes.py), [Call Center permission definitions](../../backend/app/modules/iam/seed.py).

### High. Executive workspace access and report scope must be verified separately

The current Top Management Dashboard has its own route permission and the executive analytics endpoints have a separate permission. The Organization Profile reporting service filters by client scopes when they exist and allows organization membership to define the selection when the client scope is empty. Before opening the Management entry to additional employees, decide which profiles may report across all organizations and require an explicit organization or client scope for restricted executives. Verify the aggregate, breakdown, drill-down, and export paths with the same restricted account.

Sources: [dashboard route gate](../../frontend/src/App.tsx), [executive analytics routes](../../backend/app/modules/projects/analytics_routes.py), [organization reporting scope](../../backend/app/modules/reports/organization_profile.py).

### Medium. The current department field cannot be the only routing input

The user record has a department ID, and department assignments also have effective dates. Immediate assignments synchronize the user field. Future-dated changes should be resolved against the membership effective on the sign-in date from the server clock. For legacy users without an effective primary membership, use the active stored department during the pilot and report the fallback for cleanup. For accounts without either, resolve the authorized-workspace chooser or access message. Department selection must never grant a permission.

Sources: [department membership and user models](../../backend/app/modules/iam/models.py), [department assignment logic](../../backend/app/modules/iam/organization.py).

### Medium. A nested IIS base involves more than the router setting

The frontend already accepts a configurable base path, and the release script adjusts the SPA entry fallback and API exclusion rule. Its current replacement leaves other `/SupportHub/` references in IIS cache conditions. The PWA manifest also contains legacy paths, and the service worker uses a fixed cache name and deletes other cache keys during activation. Before dual hosting, make manifest and rewrite paths base-aware, and isolate service-worker caches by application scope or leave the legacy PWA on its existing URL during the pilot.

Password resets, notifications, and public sharing links use a backend frontend-base setting. Leave that setting on the working legacy URL for the first frontend pilot. Change it after signed reset, notification, and public links pass end-to-end checks.

IIS already has a **MILLENSYS** parent application and independent monitoring applications. Use a dedicated child application and check inherited rules before publishing. Verify that a deep link receives the MIHUB SPA entry and that static assets, monitoring routes, and API calls resolve to their intended targets.

Sources: [frontend router and service-worker registration](../../frontend/src/main.tsx), [IIS rewrite and cache rules](../../frontend/public/web.config), [release script](../../scripts/Build-SupportHubRelease.ps1), [PWA manifest](../../frontend/public/manifest.webmanifest), [service worker](../../frontend/public/sw.js), [backend frontend-base setting](../../backend/app/core/config.py).

## Proposed implementation order

1. **Resolve workspace access on the server.** Use the existing authenticated user endpoint or a small dedicated endpoint to return the effective department, authorized workspace entries, and recommended landing. Centralize routing precedence in the frontend and keep employee department mappings separate from permission grants.
2. **Publish a parallel MIHUB frontend.** Give Support, Implementation, and Client Portal named entries. Reuse the existing API on the same origin. Pilot direct entry, password change, session expiry, old bookmarks, and switching between authorized workspaces.
3. **Pilot Management and Call Center.** Link Management to the existing dashboard. Allow scoped executive reporting only after the access matrix passes. Enable the Call Center team view after actor-level list, export, detail, and action checks pass.
4. **Extend Projects and later workspaces.** Promote each entry once its role landing, workspace scope, and downstream workflow are verified. Update outbound links once both old and new public routes are proven.

## Release criteria

- An employee with a future transfer lands according to the department effective on the Cairo test date. An employee without a department can use authorized workspaces.
- A multi-workspace employee can use an authorized direct URL even when it differs from their department default. A withdrawn grant is denied on both the route and the underlying API.
- A Call Center team leader cannot list, export, read, claim, or convert another team’s restricted pre-ticket. Repeated conversion does not duplicate the support ticket.
- A restricted executive sees consistent scope in the existing dashboard, drill-downs, and exported reports. The Management route does not grant system administration rights.
- The legacy and MIHUB frontends can coexist across login, browser refresh, cache updates, exported files, attachments, password reset, and email links. Rollback can remove the new frontend without reverting business data.

No production records, permissions, or IIS settings were changed during this review.
