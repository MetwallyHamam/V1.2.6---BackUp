# Security improvement strategy

Start with synthetic same-scope and cross-scope checks for client portal, downloads, exports and admin writes. Record endpoint, actor, resource scope, expected behavior and data mutation outcomes. Verify cookie attributes, TLS termination, configured origins, secret file permissions, token expiry and revocation in approved environments. Keep logging as sanitized evidence. Escalate confirmed active unauthorized access or data loss to P0. [ENG-02 and ENG-04](30_IMPLEMENTATION_BACKLOG.md).
