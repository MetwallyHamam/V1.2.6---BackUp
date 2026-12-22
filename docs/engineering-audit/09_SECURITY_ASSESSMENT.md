# Security assessment

This defensive pass covers static control placement and verification needs. No production probing or sensitive values were collected.

| Domain | Static observation and remaining evidence |
| --- | --- |
| Sessions and CSRF | Browser storage and Axios renewal are visible in the client source. Document bearer and any cookie-bearing flows separately before deciding CSRF applicability. |
| RBAC and object scope | IAM permission resolution and ticket scope predicates exist. Build actor × entitlement × tenant × object tests across list, mutation, export and public surfaces. |
| Browser content and cache | API middleware sets CSP, no-store and nosniff. Verify actual browser document, error, proxy and service worker cache behavior. |
| Files and public links | Ticket attachments have distinct list/upload/download handlers. Public router registrations exist for several domains. Review limits, content validation, safe delivery, expiry, revocation and generic error behavior per endpoint. |
| Database and secrets | Review bound query use and raw SQL call sites defensively. Assess secret lifecycle and log redaction without collecting secret material. |
| Rate limits and audit | Verify control placement for authentication, resource-heavy routes and public flows. Validate audit event completeness, data minimization and ownership. |

[Browser client](../../frontend/src/api/client.ts) · [API middleware and routers](../../backend/app/main.py) · [Ticket visibility and actions](../../backend/app/modules/tickets/routes.py) [MIH-005](15_TECHNICAL_DEBT_REGISTER.md#mih-005) [MIH-013](15_TECHNICAL_DEBT_REGISTER.md#mih-013)
