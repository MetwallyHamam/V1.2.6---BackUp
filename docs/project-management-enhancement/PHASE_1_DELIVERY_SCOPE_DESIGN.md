# Phase 1 delivery-scope design

## Compatibility boundary

`CompanyProject.client_id` is mandatory. Project creation validates selected branches against that client, and the intake response exposes that client as project context. Preserve those semantics for existing clients of the API. A second customer must never inherit access through the legacy project header.

Use an additive delivery-scope table with a stable ID and an explicit project foreign key. For customer rows require the service client and validate that the selected branch belongs to it, the module belongs to the selected product, and any selected installation matches the client, branch, product and environment. Resolve organization and account through the CRM hierarchy. The legal contracting party requires its own policy decision and may differ from the CRM account. For internal rows require an explicit internal scope kind and disallow customer references.

## Historical mapping

1. Inventory existing project clients, branch scopes, product scopes and module scopes independently.
2. Report invalid references and mismatched ownership even if foreign keys are valid.
3. Preserve the original tables. Separate branch and product selections do not establish which product goes to which branch. Avoid generating a Cartesian product or silently selecting a primary site.
4. Only create combined delivery rows from explicit, consistent source links or confirmed mappings. Keep unresolved projects on the existing path and report why they could not be mapped.
5. Make repeat reconciliation idempotent with a unique project-scoped identity and keep the original source IDs for review.

## First implementation slice

Once the scope identity and visibility rules are confirmed, introduce additive storage and permission-filtered reads for existing customer projects. Use the current project-access check as the first gate and apply customer and site checks before serializing a scope, including counts and exports. Follow with scoped writes and wizard integration. Internal project creation needs a separate compatibility pass over consumers of the mandatory client field.

Verify that a user with project membership but access to only one of two sites sees only their site. Verify inconsistent hierarchy references, duplicate scopes, historical projects with no inferred mapping, and existing single-client project responses. Rehearse upgrade on SQL Server before enabling writes.

## Internal projects

Introduce an explicit project kind. Existing projects default to customer delivery. For an internal project, require an owning department and project manager and leave the account, organization, client, and primary branch empty. Create an internal delivery scope in the same transaction. A database check should reject partial customer hierarchies and customer references on internal projects.

The project create API and wizard both require customer fields today. Update the project read and create schemas together with the frontend types. When the wizard switches to Internal, clear customer-dependent inputs, skip entitlement lookup, and retain the ownership and planning steps. Keep customer project validation intact.

| Consumer | Internal-project behavior |
|---|---|
| Portfolio and project workspace | Use project ownership and membership. Show an Internal label and handle an empty customer header. |
| Implementation intake and execution | Preserve department-based routing and planning. Render an empty customer reference. |
| Support readiness and handover | Exclude internal projects from customer readiness and block customer Support activation. Internal closure requirements belong to the lifecycle policy. |
| Ticket linking | Keep customer ticket links behind customer scope validation. |
| Historical reconciliation | Report an explicit internal project separately from missing customer references on a customer project. |

Local SQL Server accepted all three customer foreign-key columns becoming nullable with the existing indexes in place. The DDL was rolled back and all three columns were verified as non-nullable afterward. The implementation migration still needs clean and populated upgrade rehearsal, including a downgrade guard for persisted internal projects.
