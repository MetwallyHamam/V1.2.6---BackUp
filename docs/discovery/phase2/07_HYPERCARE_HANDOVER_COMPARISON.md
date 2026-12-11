# Hypercare and the two handover workflows

| Dimension | Formal project delivery | Legacy Project Handovers |
|---|---|---|
| Anchor | project_support_handovers with unique project_id | project_handovers with client_id and project-name record |
| Entry | Project Handover tab, /support-handover-inbox | /project-handovers |
| API | /projects/{id}/handover and decision, activation, stabilization and residual-item routes | /project-handovers including onboarding, contacts, access, manager, documents and record operations |
| Evidence | Structured checklist sections/items and scoped evidence | Product delivery lines, pending points, comments and documents |
| Direction | Project delivery to Support review under distinct prepare, submit, review, accept and activate grants | Customer onboarding/delivery tracking using project_handover.* permissions; permitted status supplied through record schema |
| Status | DRAFT preparation, SUBMITTED review, ACCEPTED/CONDITIONALLY_ACCEPTED decisions and ACTIVE Support activation; return sends work back for preparation | DRAFT, READY, DELIVERED, ACCEPTED, ON_HOLD; draft default, pending edits restricted by status |
| Stabilization | Project stabilization plan and residual items, with explicit completion | No shared stabilization service evidenced in the legacy record model |
| Customer and contract | Project scope and shared evidence, existing Support ticket and coverage rules | Legacy route includes onboarding client/contact/access and contract-template application; those integrations must be preserved in any later decision |

Formal submission checks required items. Support review, acceptance and activation have different permission checks. Activation requires accepted or conditionally accepted handover and a stabilization plan; conditional acceptance also checks residual ownership. It records actor/time and moves the project to STABILIZATION. Exit checks active stabilization, elapsed period and residual issue conditions before project completion. This is an operational control distinct from deploying software. No existing separately governed pre-handover hypercare lifecycle was demonstrated. Introducing one would require a business decision on ownership, issue routing, timing, and its relationship to current stabilization. No historical explanation for the two modules' coexistence was verified. Their code shows separate records and overlapping delivery-to-support intent. Retirement would affect legacy links, permissions, onboarding, contract templates, documents and reports if any consume those records.

Sources: backend/app/modules/projects/{handover_routes,handover_schemas,models}.py; backend/app/modules/project_handovers/{models,routes,schemas}.py; frontend/src/pages/{ProjectHandoversPage,SupportHandoverInboxPage}.tsx.

Verification basis: static source inspection. Signed-in behavior and live data remain unverified.

