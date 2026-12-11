# Business requirements

| ID | Business requirement | Success measure | Related gaps |
|---|---|---|---|
| BR-001 | Manage internal and customer projects without disrupting Support operations | Internal/no-customer and live-customer upgrade scenarios pass | GAP-001, 006, 013 |
| BR-002 | Represent multi-account, multi-client, multi-branch and product delivery accurately | Every project work item and gate can resolve its delivery scope | GAP-001 |
| BR-003 | Govern demand, approval and conversion before execution | Approved requests convert once with full audit history | GAP-002, 004 |
| BR-004 | Plan and baseline work with transparent schedule commitments | Versioned baseline and commitment variances are explainable | GAP-007–009 |
| BR-005 | Protect scarce capacity and existing operational coverage | Commitments use calendars and competing assignments | GAP-013 |
| BR-006 | Coordinate accountable work across departments | Requests support acceptance, rejection, rework and escalation | GAP-014 |
| BR-007 | Control delivery through readiness, quality, UAT and deployment gates | Unauthorized or failed-gate deployment is prevented | GAP-010, 018, 019 |
| BR-008 | Transfer each delivered scope safely to Support | Independent handover/hypercare with residual work and ownership | GAP-020, 021 |
| BR-009 | Maintain complete governance and traceability | Requirement-to-acceptance chain and auditable change impact | GAP-011, 012, 015–017 |
| BR-010 | Provide trustworthy management insight | Explainable health, verified KPI definitions and drill-down | GAP-024, 025, 030 |
| BR-011 | Enforce least privilege and customer isolation | Backend authorization tests cover role and scope matrices | GAP-028 |
| BR-012 | Preserve all historical and operational data | Rehearsed additive migration and regression gates pass | All |
| BR-013 | Support financial governance without exposing restricted data | Financial fields require explicit permission and audit | GAP-023 |
| BR-014 | Assist PMs without autonomous governance decisions | Generated advice identifies sources and requires human action | GAP-026 |

Business rules that remain unresolved are cataloged in `15_DECISION_REGISTER.md`; they are not silently assumed here.
