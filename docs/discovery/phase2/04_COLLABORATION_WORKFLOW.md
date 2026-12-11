# Cross-department collaboration and ticket history

The request type is a string of 2–50 characters in collaboration_schemas.py, so there is no exhaustive server enum. The type label does not establish separate processes for database support, software correction, or technical assistance. Requests have a project, optional same-project task, requesting and requested departments, title, description, priority and ownership. Project visibility is checked. The recipient department or broad project manager with response permission can respond. An assigned owner must belong to the receiving department.

PENDING → ACCEPTED / PROPOSED / RETURNED / REJECTED; PROPOSED → ACCEPTED / RETURNED / REJECTED; ACCEPTED → COMPLETED / RETURNED; RETURNED → PENDING / REJECTED. The API records response actor/time, transition history and audit entries. Creation notifies the target department and its head; responses notify the requester. Priority affects notification severity. No separately enforced time-based escalation or requester acceptance stage is evidenced.

| Scenario | Source assessment |
|---|---|
| PM → Support assistance; Implementation → Support database help; Implementation → Development correction; Support → Implementation assistance | Partially supported through the generic project-scoped request, subject to actor permissions and department configuration. No dedicated routing or verified runtime walkthrough. |
| Request blocks task | Partial. Same-project task reference exists; task blocking has separate execution commands. No automatic transition established. |
| Receiver rejects | Supported by the source transition allowlist and department checks. |
| Requester rejects delivered resolution | Unsupported by ordinary response flow after COMPLETED, which has no outbound edge. |
| Request generates or links ticket | Partial. Project-level link command exists; automatic issuance from request is not evidenced. |

POST /projects/{id}/ticket-links requires cross_department.ticket_link.manage and visible project and ticket. Link types are ORIGINATED_FROM_TICKET, RELATED, REQUIRES_IMPLEMENTATION, REQUIRES_SUPPORT, CAUSED_BY_IMPLEMENTATION, KNOWN_ISSUE, POST_GO_LIVE. GET /tickets/{id}/implementation-history requires cross_department.history.view and applies ticket visibility and project scope. Share visibility values are PROJECT_PRIVATE, DEPARTMENT_SHARED and SUPPORT_SHARED. The link records context; no direct SLA, automatic progress, or completion-blocking effect is evidenced in the link handler. A production issue can be represented by an existing ticket and an authorized link during or after delivery; verify the normal ticket status flow separately.

Sources: backend/app/modules/projects/{collaboration_routes,collaboration_schemas,models}.py and backend/app/modules/tickets/service.py.

Verification basis: static source inspection. Signed-in behavior and live data remain unverified.

