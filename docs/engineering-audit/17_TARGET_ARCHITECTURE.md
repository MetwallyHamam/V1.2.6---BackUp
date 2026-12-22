# Target architecture

Retain a modular monolith. Use the existing stack and deployable boundaries. Identify owners for IAM and tenant scope, ticket workflow, client and contract data, scheduling, reporting and integration delivery.

- Route adapters own HTTP protocol and typed response contracts. Application services own workflow commands, authorization context and transaction completion.
- Domain rules should be callable from the SPA API, Assistant, jobs and integration paths through explicit service interfaces.
- Persistence belongs behind each domain's services or queries. Reporting can keep approved read models. Keep cross-domain writes explicit and avoid introducing repositories solely to hide ORM calls.
- Shared capabilities include scope predicates, application clocks, auditing, outbox delivery and an approved file service. Treat these as governed contracts with ownership.
- Frontends share typed option and policy data where behavior is common. Keep independently testable entry points for main and Assistant flows.
- Continue additive schema changes and pair releases with their compatibility checks. Move scheduling to a separately managed process only if measured recovery or capacity requires it.
 
Migrate one workflow slice at a time with compatibility adapters, route contract snapshots and reversible deploy steps.
