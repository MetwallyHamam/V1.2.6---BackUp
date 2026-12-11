# Module integration matrix

| Producer | Consumer | Contract | Current | Target |
|---|---|---|---|---|
| Customer/CRM | Project | Account, client, branch, product and module context | The wizard and project overview save customer delivery scopes and validate linked references. | Complete historical reconciliation and access-policy verification. |
| Contracts | Project and Support Handover | Contract assignment and coverage review | Scope-level assignment shows full, partial or missing coverage, future terms and active contracts that cover the scope on the first shared term date. The amendment review shows existing coverage on the proposed effective date. | Verify the signed-in workflow against the deployed database. |
| Approved contract coverage | Ticket SLA and visit entitlements | Effective term and client, branch, product and module coverage | Active project assignments are checked against operational entitlement rules. Contract terms govern coverage decisions. | Verify ticket and visit decisions through the warranty-to-service transition during the pilot. |
| Warranty contract | Contracts renewals | Scoped Service successors and follow-up ownership | Renewal opportunities can create linked Service drafts. Gap-free active successors suppress reminders once they cover the full warranty scope. | Pilot reminders and backfill verified links for an eligible cohort. |
| Project core | Implementation | Intake and assignment | Existing | Versioned scope/commitment |
| WBS/Schedule | Capacity | Time-phased effort | Nominal | Calendar-aware demand |
| Collaboration | Project/WBS | Request/task relation | Existing | Typed dependency, acceptance and SLA |
| Requirements | Deliverables/WBS/UAT | Trace links | Missing | Typed trace graph |
| UAT | Project scope | Acceptance and defects | Manual/client correlation | Direct nullable-then-required FK |
| Deployment | UAT/Project scope | Release decision and rollback | Optional UAT/client correlation | Policy-driven gate and scope FK |
| Hypercare | Deployment/Handover | Ownership and exit | Stabilization within handover | Explicit scope-level phase |
| Formal handover | Support | Readiness/activation | Existing | Canonical project path |
| Legacy handover | Support/onboarding | Existing operational transfer | Existing | Compatibility adapter pending decision |
| Notifications | All | Domain event/idempotency key | Existing infrastructure | Reuse plus dedupe/escalation |
| Analytics | All | Read models/KPI definitions | Existing project analytics | Versioned definitions and explanations |
| Assistant | Read APIs | Permission-filtered evidence | Missing | Cited recommendation only |

Integration ownership belongs in backend application services. The UI must not emulate multi-module transactions.

The [delivery contract and warranty plan](PROJECT_DELIVERY_CONTRACT_AND_WARRANTY_IMPLEMENTATION_PLAN.md) records migration and rollout evidence. The isolated SQL Server rehearsal reached revision `0307_delivery_coverage_requests`. The local inventory at `0305_handover_customizations` found no eligible warranty cohort for backfill or the reminder pilot.
