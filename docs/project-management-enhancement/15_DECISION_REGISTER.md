# Decision register

No open item is implicitly approved.

| ID | Decision required | Recommendation | Owner | Blocks |
|---|---|---|---|---|
| D-001 | Legal customer identity across account/organization/client | Treat account/legal entity and service client as separate explicit references | Product/Legal | E-01 |
| D-002 | Can a project span accounts/clients and how are products/sites grouped? | Yes; use independent delivery scopes under one project | Product/PMO | E-01 |
| D-003 | Which project types require contractual authorization/readiness gates? | Versioned type policy with explicit internal-project exemption | Commercial/PMO | E-02/E-04 |
| D-004 | Lifecycle/gate/approval authority and separation of duties | Configure by type and threshold; backend default deny | PMO/Security | E-04 |
| D-005 | Who may commit dates, accept partial scope and approve alternatives? | Named accountable role plus threshold escalation | PMO/Implementation | E-06 |
| D-006 | Capacity calendar and what reduces availability | Include shifts, leave, training, visits, internal work and confirmed allocations | HR/Support/Implementation | E-07 |
| D-007 | Is approved UAT mandatory before deployment? | Mandatory by delivery-scope policy; exception requires explicit authority/evidence | QA/Release Board | E-12 |
| D-008 | Operational owner from go-live to activation; legacy handover future | Explicit hypercare owner; formal project handover canonical, legacy preserved through adapter until usage review | Support/PMO | E-13 |
| D-009 | Financial visibility, currency, recognition and approval thresholds | Separate summary/detail/manage rights; finance-owned rules | Finance | E-16 |
| D-010 | Customer/vendor portal disclosure | Allowlist fields/documents/actions per scope and role | Security/Product | E-08/E-18 |
| D-011 | Health weights/thresholds and critical overrides | Start with brief defaults but publish as versioned configuration | Executives/PMO | E-15 |
| D-012 | AI provider/data retention and allowed actions | Retrieval/recommendation only; no autonomous approval/allocation/deployment | Security/PMO | E-17 |

Record each resolution with date, approver, rationale, alternatives and affected requirement/version before implementation.
