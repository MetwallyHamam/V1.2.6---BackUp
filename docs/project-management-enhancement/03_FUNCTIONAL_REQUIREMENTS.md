# Functional requirements

| ID | Functional requirement | BR | Epic | Acceptance summary |
|---|---|---|---|---|
| FR-001 | Create canonical versioned project delivery scopes for internal or multi-customer delivery | BR-001/002 | E-01 | Sites/products are independently addressable; no hardcoded IDs |
| FR-002 | Validate contractual authorization per customer delivery scope | BR-001/007 | E-02 | Execution is blocked when required authorization is absent |
| FR-003 | Save/resume versioned wizard drafts and publish idempotently | BR-003 | E-03 | Repeat publish cannot create duplicates |
| FR-004 | Configure project types, lifecycle stages, gates and approval policies | BR-003 | E-04 | Invalid/unauthorized transitions fail transactionally |
| FR-005 | Manage hierarchical WBS, dependencies, baselines and revisions | BR-004 | E-05 | Circular dependencies fail; approved baseline is immutable |
| FR-006 | Record versioned scope/date/effort commitments and partial acceptance | BR-004 | E-06 | Alternative dates and decision history remain visible |
| FR-007 | Calculate capacity using people, skills, calendars, leave and competing work | BR-005 | E-07 | Calculation exposes inputs and protects Support coverage |
| FR-008 | Track readiness prerequisites and customer-caused delay | BR-007 | E-08 | Blocking prerequisite prevents execution with explanation |
| FR-009 | Execute typed department collaboration with acceptance/rework/escalation | BR-006 | E-09 | Completed work can be rejected and resubmitted audibly |
| FR-010 | Manage RAID, decisions, meetings and project changes | BR-009 | E-10 | Approved change updates affected baseline through controlled action |
| FR-011 | Trace requirements to deliverables, tasks, tests and acceptance | BR-009 | E-11 | Coverage report identifies missing links |
| FR-012 | Link UAT and deployment to project delivery scope | BR-007 | E-12 | Scope UAT gates deployment according to policy |
| FR-013 | Support partial deployment, rollback evidence and production validation | BR-007 | E-12 | One branch can deploy while another remains in implementation |
| FR-014 | Run configurable hypercare and independent Support handover | BR-008 | E-13 | Scope transfers without changing unrelated Support coverage |
| FR-015 | Enforce closure gates and record PIR/lessons/benefits | BR-008/009 | E-14 | Mandatory open gates prevent closure |
| FR-016 | Produce deduplicated attention queue and explainable health/progress | BR-010 | E-15 | Missing data is not scored as success; gate override is visible |
| FR-017 | Manage portfolio/program/financial views with field-level authorization | BR-010/013 | E-16 | Unauthorized financial responses omit/deny protected data |
| FR-018 | Provide permission-filtered PM recommendations with provenance | BR-014 | E-17 | Recommendation is labelled and cannot approve or allocate |
| FR-019 | Present role-aware Project 360 using existing design language | BR-001–014 | E-18 | Responsive, accessible, real-API workspace with states/errors |
| FR-020 | Notify idempotently with preferences, reminders and escalation | BR-006–010 | E-19 | Same unresolved condition does not flood recipients |

Detailed test mapping is in `13_TEST_AND_ACCEPTANCE_PLAN.md`; implementation status starts as Planned or Existing/Enhance, never Complete.
