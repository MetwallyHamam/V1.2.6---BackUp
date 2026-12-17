# Security and IAM

Prioritize anonymous and scoped staff/portal actions for file downloads, share links, exports and privileged mutations. Review dependency credentials and cookies through approved configuration only. Reconcile the source permission inventory against object predicates. This review established source mechanisms and gaps in evidence, not exploitability or vulnerability absence.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-11A | PARTIALLY_IMPLEMENTED · Effective permissions are resolved server-side and refresh tokens rotate. Trace object authorization for portal records, attachments, public shares and admin writes using synthetic negative tests. Current evidence does not establish a bypass. | [backend/app/modules/iam/service.py:43](../../../backend/app/modules/iam/service.py#L43) [backend/app/modules/iam/service.py:175](../../../backend/app/modules/iam/service.py#L175) [backend/app/api/dependencies.py:47](../../../backend/app/api/dependencies.py#L47) |
| CTL-11B | NOT_VERIFIED · IIS config and app middleware declare security mechanisms. Verify HTTPS, session-cookie attributes, allowed origins, security headers and secret/file ACLs independently in approved runtime. | [backend/app/main.py:10](../../../backend/app/main.py#L10) [backend/web.config:27](../../../backend/web.config#L27) |

Backlog: [ENG-02](30_IMPLEMENTATION_BACKLOG.md#eng-02), [ENG-04](30_IMPLEMENTATION_BACKLOG.md#eng-04).
