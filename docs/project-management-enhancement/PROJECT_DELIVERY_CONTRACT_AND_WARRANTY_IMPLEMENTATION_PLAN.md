# Project delivery contracts and warranty follow-up

## Scope and current behavior

Support Hub’s Project Creation Wizard already selects a client and can create a branch under that client. Projects have delivery scopes, contracts have client and branch/product coverage, and the Warranty contract type can carry its own SLA. The project handover records warranty start and duration. Contracts also have renewal opportunities, owners, and configurable expiration emails with delivery history.

Extend these workflows so Implementation can assign coverage at handover and Contracts can manage the same coverage for existing clients. Use the contract term as the source of truth for warranty expiration and the approved contract coverage as the source of truth for SLA and entitlement decisions.

## 1. Project delivery and contract assignment

In the Project Creation Wizard and Project Handover, show coverage by delivery scope. Each row shows the client, branch or client-wide scope, products/modules, assigned contract, effective dates, and coverage status.

| Delivery scenario | User action | Coverage result |
| --- | --- | --- |
| New branch under an existing contract | Add the branch under the selected client and choose **Use existing contract** | Confirm that the existing terms cover the branch and products. If they do not, request a scoped coverage amendment through Contracts. |
| New project for an existing client with a new contract | Create the project under the client, choose the delivery scope, and select **Create draft contract** | Prefill the client, branches, and delivered products/modules. The resulting contract covers its approved scope. |
| New branch with its own contract | Add the branch and create a draft contract from its scope row | The draft has branch-specific coverage under the existing client and follows the normal approval process. |
| Contract details are pending | Choose **Assign later** | Implementation can complete handover. Contracts sees a follow-up with the outstanding scope. Coverage continues to be evaluated against approved, effective terms. |
| Multiple branches or products | Set coverage for each applicable scope | The same contract can cover several scopes. Different contracts can cover different branches or products. |

Use the existing branch creation endpoint and contract assignment forms. The contract picker should distinguish full, partial, future, and missing coverage. Revalidate the selected client, branch ownership, product/module association, dates, effective coverage, and permissions on the server when saving. If an amendment is needed, carry the requested scope and effective date into the existing coverage review workflow. Display overlapping terms during selection and review.

## 2. Warranty activation and service transition

1. At handover, link a matching Warranty contract or create a draft with the agreed start date, warranty duration, covered scope, Warranty SLA, and renewal owner. Show the calculated last covered date using the existing contract date conventions. When the start date comes from acceptance, prefill the date and require the user to confirm it. Surface discrepancies between a linked contract and handover dates for review.
2. When the warranty is approved and effective, resolve support coverage and SLA through the existing contract evaluation workflow. Evaluate products, modules, branches, and dates using the same rules as ticket intake. Apply visit entitlements only where they have been explicitly configured.
3. Add **Create Service Contract** to the warranty/renewal workspace. Create or reopen a linked draft for the chosen scope, prefill the client and coverage, and require the Service SLA and dates to be reviewed. Default the first service day to the day after the warranty’s last covered day. Record the successor by scope so a warranty covering several branches can transition in stages.
4. Once the Service contract is approved and effective, new tickets use the applicable Service SLA. Preserve the recorded SLA commitments on open tickets unless an authorized reassignment is made. If no successor is effective at expiry, surface the outstanding scope and resolve coverage against any other eligible terms.
5. Compare overlapping contracts using the same precedence and specificity rules as operational SLA resolution. Show the expected result and require Contracts to resolve ambiguous same-scope coverage before activation.

## 3. Notifications and renewal ownership

- Extend existing Contract Expiration Notification settings with a configurable Warranty schedule. Suggested initial milestones are 60, 30, 14, 7, and 0 days before expiry.
- Send the assigned owner an in-app notification and email. Use configured Contracts recipients for copies and as a fallback when a record has no eligible owner. Keep customer-facing email as a separate explicit send action.
- Include the client, affected branches/products, warranty number, last covered date, days remaining, opportunity status, and links to the warranty and follow-up. Record delivery status in the existing notification history and support retries through the email queue.
- Deduplicate by warranty term, milestone, and recipient/channel, grouping outstanding scopes in one notice. For records added late, send a current notice and schedule future milestones. Treat expired legacy warranties as overdue follow-ups so historical milestones do not generate a backlog of emails.
- Once an approved Service successor is scheduled to cover a scope without a gap, suppress sales follow-up for that scope. Continue reminders for uncovered scope. Re-evaluate if the successor is cancelled, loses approval, or changes dates. Flag gaps where approved service starts after warranty expiry.

## 4. Existing clients and data rollout

Add a **Client coverage** view in Contracts with client, branch, product, effective dates, SLA, renewal owner, successor, and follow-up status. Authorized users can open the same assignment and renewal workflow directly from the client without a project.

| Existing record | Rollout handling |
| --- | --- |
| Active warranty | Verify the actual dates, scope, SLA, and owner. Schedule remaining reminders after validation. |
| Warranty missing from Support Hub | Record the original approved term and scope. Link to historical handover data when a reliable match exists. |
| Expired warranty with no successor | Keep the original expiry date and create an overdue follow-up where appropriate. |
| Active Service contract | Preserve current SLA and term. Link the historical warranty if the relationship can be verified. |
| Mixed branch or product coverage | Review each scope independently and keep ambiguous or missing data in a review queue. |

Run a read-only inventory first. Report candidate matches, missing owners, overlaps, incomplete dates, and contracts with no successor. Backfill verified links in batches using stable keys so reruns are safe. Enable notifications for a pilot cohort after Contracts reviews the results, then expand to the remaining eligible clients.

## 5. Engineering sequence

| Phase | Implementation and exit criteria |
| --- | --- |
| 1. Coverage model and API | Confirm the deployed schema baseline. Reuse project delivery scope, contract coverage, and renewal records. Add an additive Alembic migration for delivery-scope contract assignments and scoped warranty-to-service links. Enforce unique relationships, valid coverage references, and audit changes. Expose eligible contracts, assignment, and successor draft operations with existing permission checks. |
| 2. Project and Contracts UI | Add the scope-level assignment controls in the wizard, handover, and Contracts client coverage view. Reuse contract draft/approval workflows. Show permissions, effective dates, and unresolved coverage clearly. |
| 3. SLA, transition, and reminders | Integrate with current SLA evaluation, contract lifecycle scheduling, notification delivery history, and renewal ownership. Verify date boundaries, partial successors, retries, and duplicate draft prevention. |
| 4. Migration and pilot | Rehearse an upgrade from a populated SQL Server copy. Compare coverage and SLA before and after, backfill verified links, pilot notifications, and validate the selected cohorts before expanding. |

Contract assignment, approval, and activation should each use the corresponding existing permission boundary. Save audit events for branch creation, assignment changes, amendments, successor links, and reminder outcomes. Treat retried draft creation and scheduled reminder runs as idempotent.

### Implementation progress

- The project overview and Support handover can link an existing active contract or a draft to a saved customer delivery scope. **Assign later** leaves the scope unassigned. Active assignments validate the delivery scope against contract coverage and the operational entitlement resolver. The assignment itself records the intended contract for the project.
- **Create new draft** on a saved delivery scope copies its client, branch, product, module, and environment into the draft and its coverage. The user selects the contract type, business calendar, and term. Contract, initial coverage revision, and delivery assignment are saved together. **Review contract coverage** opens the selected contract’s existing coverage workspace.
- Contract Expiration Notification settings now accept a separate warranty schedule. Until configured, warranties follow the general schedule. When a warranty has an eligible owner on an open renewal opportunity, the owner receives the in-app reminder and becomes the primary email recipient when expiration email is enabled. Configured recipients are copied, and the existing delivery history and deduplication apply.
- The Project Creation Wizard review supports assigning existing active and draft contracts by selected client, branch, product, or module. Assignments are saved with the project and restored from saved wizard checkpoints. Users can also create and link a scoped draft by entering the contract number, name, type, calendar, and dates, or leave contract assignment for handover. New drafts and their initial coverage are saved in the same transaction as the project.
- **Contracts → Client coverage** provides existing-client contract terms, SLA, dated scope, renewal owner, and successor links. It evaluates coverage rules on the current date within a term, at term start for future contracts, and at term end for historical coverage. The view opens the existing contract coverage and renewal workflows.
- An open Warranty renewal can create and link a Service draft from selected coverage lines. The default start is the day after expiry, and the draft uses the Service contract type with its own SLA. Use a separate renewal opportunity for each independently contracted scope. An overlapping successor for the same source coverage line is blocked.
- Warranty expiration reminders continue for draft successors, gaps, and partial transitions. They stop once active, ready Service successors collectively cover the full warranty scope on the next day. Client coverage highlights expired warranties still due for follow-up and links to each successor.
- **Contracts → Client coverage** lists the visible branches, products, and other coverage dimensions that lack a confirmed gap-free Service successor at warranty expiry. The warning appears before expiry and clears for each scope when the successor qualifies. The overdue badge uses the outstanding scopes visible for the selected client.
- Warranty expiration email and in-app reminders identify the outstanding clients, branches, and products or modules. A confirmed gap-free successor removes its covered scope from future reminders. The email includes the warranty number, days remaining, last covered date, renewal status, and the existing link to Renewals. The in-app message is shortened if it reaches the notification field limit.
- When open renewal opportunities cover different outstanding scopes, each eligible owner receives an in-app reminder. The existing email queue sends one grouped notice to the eligible owners with email addresses and copies the configured Contracts recipients. Lost and excluded renewal lines do not add their opportunity owner to the notice.
- The Project Handovers wizard proposes the acceptance date on Review when a warranty duration is entered and the start date is blank. The user must confirm the proposed start before saving. Review shows an estimated last covered day using the contract template convention of adding calendar months, then subtracting one day. The linked contract term remains authoritative for operational coverage.
- Project Overview and Support Handover show assigned contract dates. Project Handovers can explicitly link the company project by number for the selected client. Review compares its proposed warranty dates with Warranty terms assigned to visible delivery scopes. The scope draft form uses linked handover dates when they agree and lets the user select a published Warranty SLA and an eligible renewal owner. The contract, coverage, assignment, and initial renewal are saved together.
- **Contracts → Coverage requests → Contract unassigned** lists customer delivery scopes on active project records that have no contract assigned. The list follows Contracts client and branch permissions and clears a scope after assignment.
- Project managers can open **Coverage requests** on a saved delivery scope in the project overview or Support Handover. They select an active contract and request an effective date with a reason. **Contracts → Coverage requests** provides the approval and rejection queue. Approval adds a client-scoped rule and links an otherwise unassigned delivery scope. Existing rules use the contract’s revision editor before approval. Each decision is audited and notifies the requester in-app.
- The contract pickers show full, partial or missing coverage as of today or the contract start date, whichever comes later. They flag future terms, operational assignment conflicts, and active terms that cover the scope on their first shared term date. The approval dialog shows competing coverage on the proposed effective date. Assignment and approval recheck operational entitlement when saved.
- The project contract picker shows the operationally selected contract and its policy when available. Warranty and Service activation checks use operational specificity and type precedence to block an equally applicable overlap. Client coverage shows the first and last gap days before a linked approved Service term starts.
- Revision `0306_delivery_scope_contracts` adds the nullable assignment field. Apply the migration before deploying the updated application.
- Revision `0307_delivery_coverage_requests` adds the review queue and audit references. Rollback to `0306` is supported for an empty request table. Preserve the review history once requests exist and roll forward.
- The contract lifecycle creates an overdue renewal opportunity, task, and in-app assignment for expired warranty scope that has neither a gap-free Service successor nor an open renewal covering the work. It uses the eligible renewal owner or configured Contracts recipients, records the automated assignment in the audit log, and creates at most one automated opportunity per warranty term. Expired terms do not queue historical milestone emails.
- The read-only inventory exports warranty terms, ownership and SLA issues, possible overlaps, successor candidates, and handover matches. The 8 December 2026 local SQL Server inventory at revision `0305_handover_customizations` found three Support contracts and no Warranty contracts or handovers with warranty data. Verified backfill and the notification pilot require an eligible cohort. See the [inventory results](../../outputs/warranty-inventory-2026-12-08.json).
- On 8 December 2026, an isolated SQL Server copy from the 27 August backup upgraded through `0305` to `0307`. Baseline and upgraded snapshots agreed on existing row counts, sampled entitlement decisions, SLA policy records, and warranty inventory. A synthetic Warranty and Service pair exercised the expiry boundary. The source copy had no project delivery scopes. See the [rehearsal evidence](../../rehearsal-evidence/warranty-upgrade-0307-20261208.json).
- Revision `0309_handover_project_link` adds the explicit nullable handover link after `0308`. Apply it before deploying the updated application. Preserve saved links by rolling forward once they exist.
- On 10 December 2026, the configured SQL Server inventory at `0308` still found three Support contracts and no Warranty contracts or warranty handovers. The notification rule supports limiting new notices to verified pilot Warranty contract IDs, pausing new Warranty notices, or expanding to all Warranty contracts. No live pilot cohort was enabled. See the [refreshed inventory](../../outputs/warranty-inventory-2026-12-10.json).
- On 10 December 2026, the isolated SQL Server copy was populated with a synthetic company project, assigned delivery scope, handover, Warranty, and Service successor. A transactional rehearsal upgraded `0307` through `0309`, verified the new link and preserved the scope assignment, row counts, sampled entitlements, and SLA policy snapshots. A second scheduler worker waited on the transaction lock, and repeated runs recorded one system and one email delivery. The rehearsal transactions were rolled back. See the [rehearsal evidence](../../rehearsal-evidence/warranty-upgrade-0309-20261210.json).
- On 10 December 2026, local IIS moved from `0308` to `0309`. The database health endpoint reported a compatible schema, Contracts and Project Handovers served the new frontend asset, and the delivery queue, Client coverage, and linked Warranty term endpoints required authentication. The installed backend executable matched the release build. The post-deployment inventory still showed zero Warranty contracts or unmatched warranty handovers. See the [post-deployment inventory](../../outputs/warranty-inventory-postdeploy-0309-2026-12-10.json).
- The local deployment retained the verified SQL Server backup `D:\SupportHub\DB\MillensysSupportHub_pre_0309_20261210-111440.bak`, backend runtime `D:\SupportHub\Release\backend\runtime.pre-0309-20261210-111606195`, and frontend `D:\SupportHub\Release\frontend.pre-0309-20261210-111606195`.

### Rollout pending

- Contracts needs to review an eligible cohort and approve historical handover and successor matches before backfill, pilot delivery, and expansion. The current configured database has no eligible records.
- The reviewed batch tool defaults to a read-only preview. From `backend`, run `python -m scripts.backfill_warranty_links <reviewed-batch.json> --reviewer-id <employee-id>`. Each `handovers` entry includes `handover_id`, `project_id`, `warranty_id`, and `review_reference`. Each `successors` entry includes `warranty_id`, `service_id`, `owner_id`, `review_reference`, and a `coverage_map` from source rule IDs to successor rule IDs. A contract-wide link uses an empty coverage map. Repeat with `--apply` only after review. The batch is atomic, audits saved links, preserves contract terms, and does not queue emails. Reruns report existing links.
- Verified preview and repeat application against synthetic records, and ran an empty preview on the deployed `0309` SQL Server database. No historical links were applied on that database.

## Acceptance and release checks

- A new branch can use confirmed existing coverage, request an amendment, or receive a branch-specific contract.
- A new project for an existing client can have its own contract, and multi-branch handover supports mixed coverage.
- An existing client can add a historical warranty and start renewal follow-up directly from Contracts.
- Warranty applies through its last covered date. Service takes effect on its approved start date. Date gaps and partial transitions show the affected scopes.
- Open ticket SLA commitments stay intact through the transition. New tickets follow the effective covered scope. Tickets and visits for unrelated branches retain their existing behavior.
- Internal email and in-app reminders arrive once per milestone and recipient/channel, and support queue retry. A partial successor leaves the other scopes in follow-up.
- Test the populated migration, contract precedence, branch/customer permissions, lifecycle concurrency, and deployment smoke paths. Keep the application rollback package and a verified database backup. If rollout needs to pause, disable the new reminder schedule and stop the backfill before restoring application code. Reconcile queued emails and newly approved contract changes before any database rollback.
