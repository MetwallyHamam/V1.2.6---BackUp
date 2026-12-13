# MIHUB department routing implementation plan

## Target

Run MIHUB as one IIS application at `/MILLENSYS/MIHUB`. Employees use their existing accounts. The primary department determines the default workspace, profiles and permissions control entry and actions, and organization, client, department, team, and project scopes control which records appear. External accounts enter the Client Portal.

The [role-based workspaces plan](ROLE_BASED_WORKSPACES_IMPLEMENTATION_PLAN.md) covers workflow development. This plan covers workspace routing, IIS rollout, and the Call Center and Top Management entry points. The live site is currently `/SupportHub`. Implementation sign-in and its role-based landing are already available there.

## Workspace routes

| Entry | Default audience | Landing behavior |
|---|---|---|
| `/MILLENSYS/MIHUB` | All account types | Sign in, then resolve the authorized default workspace. |
| `/MILLENSYS/MIHUB/Support` | Support | Open the support queue or overview allowed by the employee’s profile. |
| `/MILLENSYS/MIHUB/Support/CallCenter` | Call Center | Open agent intake or the team leader’s queue. |
| `/MILLENSYS/MIHUB/Implementation` | Implementation | Open assigned work for engineers, Team Delivery for team leaders, and Intake for managers. |
| `/MILLENSYS/MIHUB/Projects` | Project Management | Open the project workspace or assigned portfolio. |
| `/MILLENSYS/MIHUB/Management` | Top Management | Open the existing Top Management Dashboard at the `/management-dashboards` application route. |
| `/MILLENSYS/MIHUB/ClientPortal` | External client accounts | Open the customer portal for the signed-in account’s client scope. |
| `/MILLENSYS/MIHUB/Sales` | Sales | Enable after its workspace and permissions pass acceptance. |
| `/MILLENSYS/MIHUB/Development` | Development | Enable after its change and release workflows pass acceptance. |

### Routing rules

1. Complete authentication and any required password change. Preserve a requested workspace or record link across sign-in only if it is an internal destination the account can access.
2. Send an external client account to its portal. Validate client and branch scope at the API before returning records.
3. For employees opening the main URL, resolve the effective primary department and look up its enabled default. Use a stable department ID or code because display names can change. Reconcile the employee’s department field and effective department memberships before rollout.
4. If the default is unavailable or unauthorized, open the only authorized workspace when there is one, show a chooser when several are available, or show an access message when there are none.
5. Honor authorized direct URLs regardless of the employee’s default department. Reuse the existing workspace switcher. Refresh permissions when a session is restored and enforce access on the server for reads, mutations, and exports.

## Call Center

Reuse the existing Support Assistant and pre-ticket intake routes. Keep the current Call Center access permission and verify the action permissions for each pilot profile.

| Profile | Default view | Access to verify |
|---|---|---|
| Call Center Agent | My intake queue | Client lookup within scope, caller details, own intake, and handoff to Support. |
| Call Center Team Leader | Team queue | Team intake, unassigned requests, and handoff follow-up within the assigned team. |

Preserve the caller, client, branch, original intake time, and request history when a pre-ticket is handed to Support. Verify that the linked support ticket is visible from the intake record and that a retry cannot create duplicate tickets. If the existing role model lacks a scoped Team Leader profile, create one and grant only the required team queue actions.

## Top Management

Use `/MILLENSYS/MIHUB/Management` as the Top Management department’s default. Route it to the dedicated Top Management Dashboard already implemented at `/management-dashboards`. This phase covers the entry point, routing, and access verification.

- Verify that the existing dashboard loads under the new entry with its current metrics, filters, drill-downs, and permissions. Check the existing `topmanagementdashboard.view` route grant for each intended profile.
- Where the existing dashboard links to reports, verify that the links retain the selected scope and date filters. Recheck scope and export permission when generating a file.
- Give executive viewers read and reporting access. Grant approvals, configuration changes, or record edits individually where the business role calls for them.
- Test an executive with limited organization access separately from a system administrator. Department membership alone grants neither access to other organizations nor administration rights.

## Delivery sequence

| Phase | Work | Exit condition |
|---|---|---|
| 1. Routing inventory | Audit department codes, effective memberships, workspace grants, existing URLs, and notification and report links. Define the initial department-to-workspace mappings. | Each pilot account has a documented default, permitted destinations, and data scope. |
| 2. MIHUB on IIS | Add the parent application and frontend routes alongside the existing site. Reuse one backend runtime and database. Verify asset paths, deep-link refreshes, sign-in, session expiry, reset links, uploads, and downloads. | Existing `/SupportHub` URLs remain usable. Direct MIHUB routes and permissions pass smoke checks. |
| 3. Department routing pilot | Enable the main entry, defaults, and chooser. Pilot Support, Implementation, and Client Portal using named test accounts and a multi-workspace employee. | All pilot users land correctly and direct routes enforce the same access rules. |
| 4. Call Center and Management pilot | Enable both entries. Validate agent and team lead handoffs and confirm that the existing Top Management Dashboard works through its new entry. | Call Center handoff history survives end to end. The existing dashboard and its authorized reports behave the same through the MIHUB entry. |
| 5. Extend and transition | Enable Projects and subsequent Sales and Development entries as their workflows are ready. Update generated links and bookmarks after owners approve the rollout. | Shared links work across the transition and owners approve the remaining legacy routes. |

## Acceptance checks

- A Call Center agent and team leader default to their correct queues. Neither can open another team’s restricted intake records.
- An Implementation engineer, team leader, and manager enter the same workspace and land on their respective role views.
- An executive can open the scoped management dashboard and export an authorized report. The same account is denied administrative actions and out-of-scope organization reports.
- An employee with several permissions can bookmark and switch to authorized workspaces. A withdrawn grant prevents direct entry and API access after the permission change.
- A Client Portal account opening a workspace link returns to its portal. A deep link to another customer’s record is denied.
- Old ticket and portal bookmarks, password resets, email links, attachments, and report downloads continue to work. Validate path casing, trailing slashes, query parameters, and direct browser refreshes.

## Rollback

Keep the existing SupportHub IIS application and its release available during the pilot. If MIHUB routing or authorization checks fail, remove the MIHUB entry from circulation and restore the prior frontend routing configuration. Revert pilot mapping or permission changes independently. Rollback should leave tickets, handovers, and client accounts on the shared backend intact.
