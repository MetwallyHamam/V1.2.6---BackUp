# File storage security

Checks in ticket attachments should guide a route-by-route review of file handling. Verify limits, signatures, content disposition, expiry, temporary-file recovery, and authorized root access. Scope antivirus or quarantine work to client-supplied formats and operations policy. Keep web.config and attachments under separate identities and controls.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-12A | PARTIALLY_IMPLEMENTED · Ticket attachments have signature checks and root-relative lookup. Inventory document and public-share upload/download routes individually. Reuse ticket validations where formats and permission models match. | [backend/app/modules/tickets/attachments.py:53](../../../backend/app/modules/tickets/attachments.py#L53) [backend/app/modules/tickets/attachments.py:167](../../../backend/app/modules/tickets/attachments.py#L167) |
| CTL-12B | NEEDS_IMPROVEMENT · The storage settings handler creates a directory and attempts an atomic web.config replacement. Keep IIS config ACLs restricted. Separate storage preflight from administrator-run cutover, verify copied data and test rollback. | [backend/app/modules/configuration/service.py:49](../../../backend/app/modules/configuration/service.py#L49) [backend/app/modules/configuration/service.py:70](../../../backend/app/modules/configuration/service.py#L70) |

Backlog: [ENG-02](30_IMPLEMENTATION_BACKLOG.md#eng-02), [ENG-04](30_IMPLEMENTATION_BACKLOG.md#eng-04), [ENG-05](30_IMPLEMENTATION_BACKLOG.md#eng-05).
