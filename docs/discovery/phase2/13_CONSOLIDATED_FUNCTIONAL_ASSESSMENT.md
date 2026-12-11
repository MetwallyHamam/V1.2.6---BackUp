# Consolidated functional assessment for external review

Support Hub is an operational React/MUI and FastAPI application backed by SQL Server and deployed to IIS. The discovery covers the current workspace, including unfinished delivery changes. It records source behavior only. No runtime, database, or effective account verification was performed. All sample entities are fictional.

## Operating model today

Accounts group organizations, organizations group service-facing clients, and branches are the physical sites. Products/modules are centrally cataloged. A client installation references a client and product and can reference a branch and environment. Coverage comes from contracts and scoped coverage records. Tickets use client context and continue through existing entitlement, scheduling, assignment and Support rules.

A Project Manager uses Projects and the seven-step wizard to choose customer, products, ownership, project details, phases/tasks, documents and review. An unfinished versioned checkpoint can be resumed per user. A saved draft is a project record; publish opens intake. The workspace provides plan, schedule, Work Packages, revisions, risk/change register, delivery and handover. Versioned templates copy plan content. Schedule revisions preserve the baseline and require review of approved-plan changes.

Implementation accepts, proposes, returns or rejects intake. Acceptance establishes department participation and can establish team scope. Engineers execute tasks, log work, record blockers and evidence, and submit for review. Progress is a weighted mean of eligible task progress. Delivery submission requires review stage, task completion and shared evidence. The capacity forecast compares estimated task effort to membership count × 40 hours per week; personal availability and competing commitments are absent from the calculation.

Collaboration requests are project-scoped, can refer to a task and can be routed to another department. They have a generic request type and record sender, recipient, response and status. Completed resolutions have no requester rejection transition. A separate ticket link carries implementation context to authorized ticket viewers. It does not establish a new ticket type or policy for SLA.

UAT and deployment already support substantial independent workflows. UAT manages cycles, tests, defect tickets, attempts and sign-offs. Deployment tracks products, ordered activities, rollback plan and issues. Deployment can be created without a UAT reference; a supplied UAT cycle must belong to the client and be client-approved. Neither primary record makes the project the authoritative parent. The reviewed project workflow does not require UAT approval to update weighted progress.

Formal handover records structured readiness and separate Support review, acceptance and activation. Activation starts STABILIZATION. An authorized exit action closes the project when stabilization prerequisites are met. Legacy Project Handovers is a separate client-centered workflow with product delivery and onboarding integrations. Retiring either would require understanding its live usage and dependencies.

```mermaid
flowchart LR
  C[Customer and coverage] --> P[Project draft and plan]
  P --> I[Implementation intake]
  I --> E[Task execution and delivery review]
  E -. Manual correlation .-> U[UAT and sign-off]
  U -. Optional UAT association .-> D[Deployment]
  D -. Manual correlation .-> H[Formal Support handover]
  H --> S[Support activation and stabilization]
  S --> O[Ongoing Support and project completion]
```

## Architect review priorities

Confirm identity across sites/products, the UAT and release decision authority, operational ownership before Support activation, and post-acceptance team assignment. Confirm which commitments affect workforce planning. Test the existing permission boundaries with actual distinct identities, including review-only Support, before treating seeded profiles as evidence. Preserve historical links and distinguish legacy handover from formal project stabilization. The full healthcare desk trace is possible as a sequence of coordinated operations, with manual joins at UAT, deployment and post-go-live ownership. Source evidence supports those boundaries; signed-in completion remains unverified.

Supporting source maps and focused traces are in discovery documents 01–12. No implementation has been approved.

Verification basis: static source inspection. Signed-in behavior and live data remain unverified.

