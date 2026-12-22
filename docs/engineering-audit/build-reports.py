import collections, itertools, json, re
from pathlib import Path
o=Path("docs/engineering-audit")
d=json.loads((o/"source-inventory.json").read_text(encoding="utf-8"))
fs=json.loads((o/"findings.json").read_text(encoding="utf-8"))
files=d["files"]
groups=collections.Counter(f["group"] for f in files)
modules=d["module_imports"]
prior=collections.Counter(f["priority"] for f in fs)
confirmed=sum(f["evidence_confidence"]=="Confirmed" for f in fs)
by_module=collections.Counter(f["affected_module"] for f in fs)
exclusions=collections.Counter(str(Path(p).parts[0]) for p in d["excluded_paths"])
def doc(name,title,body):
    (o/(name+".md")).write_text("# "+title+"\n\n"+body.strip()+"\n",encoding="utf-8")
def refs(*ids):
    return " ".join(f"[{i}](15_TECHNICAL_DEBT_REGISTER.md#{i.lower()})" for i in ids)
def source(p,line):
    return f"[{p}:{line}](../../{p}#L{line})"
def table(headers,rows):
    return "\n".join(["| "+" | ".join(headers)+" |","|"+"|".join(["---"]*len(headers))+"|"]+["| "+" | ".join(str(c).replace("|","\\|") for c in row)+" |" for row in rows])
titles=[
("00_AUDIT_INDEX","MIHUB engineering audit"),
("01_EXECUTIVE_SUMMARY","Executive summary"),
("02_SYSTEM_INVENTORY","System inventory"),
("03_CURRENT_ARCHITECTURE","Current architecture"),
("04_MODULE_DEPENDENCY_MAP","Module dependency map"),
("05_CODE_QUALITY_ASSESSMENT","Code quality assessment"),
("06_DATABASE_ASSESSMENT","Database assessment"),
("07_BACKEND_ASSESSMENT","Backend assessment"),
("08_FRONTEND_ASSESSMENT","Frontend assessment"),
("09_SECURITY_ASSESSMENT","Security assessment"),
("10_PERFORMANCE_ASSESSMENT","Performance assessment"),
("11_BUSINESS_LOGIC_ASSESSMENT","Business logic assessment"),
("12_DUPLICATION_AND_DEAD_CODE","Duplication and dead code"),
("13_TESTING_AND_REGRESSION_GAPS","Testing and regression gaps"),
("14_DEPLOYMENT_AND_OPERATIONS","Deployment and operations"),
("15_TECHNICAL_DEBT_REGISTER","Technical debt register"),
("16_REFACTORING_DECISION_REGISTER","Refactoring decision register"),
("17_TARGET_ARCHITECTURE","Target architecture"),
("18_PRIORITIZED_REFACTORING_ROADMAP","Prioritized refactoring roadmap"),
("19_IMPLEMENTATION_TRACKER","Implementation tracker"),
("20_REGRESSION_TEST_PLAN","Regression test plan"),
("21_ENGINEERING_STANDARDS_PROPOSAL","Engineering standards proposal"),
("22_AUDIT_COVERAGE_REPORT","Audit coverage report"),
]
b={}
b[0]="""Discovery-only assessment of the source snapshot. Findings and coverage depth are tracked separately. This package records an initial evidence batch and the remaining detailed module review. The audit did not run migrations, install dependencies, access production, or edit application files. A subsequent calendar styling request is a separate change and falls outside this snapshot.

## Documents

"""+ "\n".join(f"- [{title}]({name}.md)" for name,title in titles[1:])+"""

## Data

- [Structured findings](findings.json)
- [Structural source inventory](source-inventory.json)
- [Inventory generation procedure](build-inventory.py)
- [Findings generation procedure](build-findings.py)
"""
b[1]=f"""MIHUB is a modular monolith with a FastAPI API, a React SPA and Support Assistant frontend, a SQLAlchemy persistence layer, and a SQL Server deployment under IIS. Scheduled work also runs within the backend process. Static extraction identified **{len(modules)} backend module directories**, **{len(files):,} files structurally reviewed**, **{len(d['models'])} mapped class declarations**, and **{len(d['revisions'])} migration revisions**.

The inventory scanned **{100*len(files)/(len(files)+len(d['excluded_paths'])):.1f}%** of the {len(files)+len(d['excluded_paths']):,} enumerated paths before planned exclusions and all inventoried eligible text paths. Detailed workflow coverage is lower and remains open. See the [coverage register](22_AUDIT_COVERAGE_REPORT.md).

**{confirmed} confirmed observations** are in the register, including existing controls. The {len(fs)} entries by priority are {', '.join(f'P{i} {prior[f"P{i}"]}' for i in range(4))}. No P0 was established in this batch. The absence of a P0 finding remains provisional until object-level permission, production response, and recovery checks are complete.

{table(["Module","Entries"],sorted(by_module.items()))}

The priority work is to strengthen SQL Server regression coverage, measure broad exports, verify scheduler recovery through IIS recycling, rehearse restores and review session renewal. Ticket routing and assignment ownership are the largest consolidation candidates. Keep the monolith and establish stable workflow boundaries around tickets, IAM, reporting and operations. Quick wins include explicit planner omissions and reproducible discovery snapshots. High-risk work includes session architecture, cross-module ticket extraction and changes to schema or index definitions.

Baseline business regression tests should cover sign-in and logout, ticket creation and lifecycle, customer and branch isolation, approvals, SLA transitions, overnight shifts, report exports and rollback. Obtain approval for runtime testing, recovery rehearsals, changes to production data or schema, session redesign and business policy changes. Review evidence and regression gates before authorizing implementation. {refs('MIH-002','MIH-003','MIH-004','MIH-005','MIH-006','MIH-010')}
"""
b[2]=f"""| Layer | Repository evidence |
| --- | --- |
| Backend | Python 3.12 in CI. FastAPI, Uvicorn, Pydantic, SQLAlchemy 2, Alembic and pymssql dependency ranges in [pyproject.toml](../../backend/pyproject.toml). |
| Frontend | React, MUI, React Router, TanStack Query, Axios, i18next, TypeScript, Vite and Vitest. Declared ranges are in [package.json](../../frontend/package.json). |
| API and UI entry | FastAPI application factory and registrations in [main.py](../../backend/app/main.py). SPA routes in [App.tsx](../../frontend/src/App.tsx). Main and Assistant entry build in [vite.config.ts](../../frontend/vite.config.ts). |
| Authorization | IAM permission/scope evaluation and route dependencies. Ticket visibility also applies at query level in [tickets/service.py](../../backend/app/modules/tickets/service.py). |
| Persistence | SQLAlchemy sessions, dialect-aware setup and pooling in [session.py](../../backend/app/db/session.py). SQL Server workflow and SQLite test fixtures. |
| Background and integration | Maintenance and escalation schedulers under backend lifespan. Integration candidates and adapters in integrations, notifications, Outlook email and local AI. |
| Operations | IIS frontend rewrite and backend httpPlatform, release tooling and backup scripts in [deploy](../../deploy), [scripts](../../scripts), [IIS runbook](../../docs/IIS_RELEASE_PROCESS.md). |
| Test infrastructure | Pytest, FastAPI TestClient and SQLite fixtures; SQL Server CI smoke and migration, Vitest frontend. |
 
The [machine-readable inventory](source-inventory.json) records {len(d['routes'])} source route decorators, {len(d['models'])} mapped declarations with foreign-key and constraint literals, {len(d['revisions'])} migration records, {len(d['frontend_routes'])} literal frontend route occurrences and deployment directive names without settings values. Route decorators use local paths and may include documentation or test fixtures. Registration and effective prefixes require checking the owning router and application. Pinned deployed package builds and enabled integrations require release artifact evidence.

Third-party adapters are held behind module-specific integrations. Shared utilities include database session and clock handling, ticket visibility, Axios auth and regional date formatting. Operational configuration is split between environment settings, IIS configuration and application site settings. Inspect persistent data only within an approved environment.
"""
b[3]="""```mermaid
flowchart LR
    User[Browser or installed Support Assistant] --> IIS[IIS]
    IIS --> SPA[React and Vite entry documents]
    IIS --> API[FastAPI API and routers]
    API --> IAM[Identity and scope evaluation]
    API --> Domain[Business and reporting modules]
    API --> Jobs[Escalation and maintenance loops]
    IAM --> DB[(SQL Server)]
    Domain --> DB
    Jobs --> DB
    Domain --> Storage[File storage]
    Domain --> Integrations[External adapters]
```

The composition root builds middleware, checks database compatibility, starts optional jobs and mounts API routers under a common versioned prefix. Routes call module services and SQLAlchemy directly in different proportions. Several domains share physical tables via mapped imports. Browser caching and IIS rewrite behavior must be checked separately from the API middleware. The diagram describes repository deployment intent. Live IIS process counts, service identities, filesystem ACLs and network paths require runtime verification. [Application composition](../../backend/app/main.py) · [Deployment runbook](../../docs/IIS_RELEASE_PROCESS.md)
"""
edges=sum(map(len,modules.values()))
mutual=[(a,b) for a,vs in modules.items() for b in vs if a<b and a in modules.get(b,[])]
b[4]=f"""Static extraction found {edges} distinct directed absolute imports across {len(modules)} module directories. Reciprocal import edges are boundary signals. They require checking import scope and order before concluding that an import-time cycle exists. Runtime and deferred dependencies remain outside this extractor.

{table(["Module","Files structurally scanned","Route declarations","Mapped declarations","Imports"],[(m,groups['backend/app/modules/'+m],sum('/modules/'+m+'/' in r['file'] for r in d['routes']),sum('/modules/'+m+'/' in r['file'] for r in d['models']),', '.join(v) or 'None detected') for m,v in modules.items()])}

Reciprocal source relationships detected: {', '.join(a+' ↔ '+b for a,b in mutual) or 'none'}. The audit recommends prioritizing dependency boundaries around tickets and IAM before enforcing import rules for the rest of the modules. [Machine-readable map](source-inventory.json) {refs('MIH-004')}
"""
largest=sorted((f for f in files if f["path"].endswith((".py",".tsx",".ts")) and f["path"].startswith(("backend/app/modules/","frontend/src/pages/"))),key=lambda f:f["lines"],reverse=True)[:15]
b[5]="""Large source files are review and ownership candidates. Size alone does not establish a bug or a deletion candidate.

"""+table(["Source","Lines"],[(f"`{f['path']}`",f["lines"]) for f in largest])+f"""

The ticket router accumulated unrelated workflows. The weekly planner contains request assembly and substantial inline rendering. Prefer extracting stable workflow behavior with tests before reorganizing layout. The scanner found {len(d['todo_candidates'])} explicit leading TODO/FIXME/HACK/XXX comments. References are in the inventory. Unused imports and dead paths are not verified. Classifying them requires existing lint results and call-site evidence, including dynamic imports and external consumers. {refs('MIH-001','MIH-004','MIH-007','MIH-009')}
"""
b[6]=f"""The source graph identifies **{len(d['models'])} mapped declarations**, **{len(d['revisions'])} revisions**, and head **{', '.join(d['heads'])}**. Model records include direct foreign keys and table-level constraint literals. Dialect-specific behavior in schema migrations and live indexes requires SQL Server inspection. Use metadata only with approved access and representative workload evidence.

- [Connection management](../../backend/app/db/session.py) configures pool pre-ping, pool size and timeouts for pooled connections. Verify saturation and connection reset behavior in IIS.
- [Ticket persistence](../../backend/app/modules/tickets/service.py) supports explicit commit options. Audit transaction boundaries across side effects, approvals and scheduler activity before moving writes.
- [Client ticket activity](../../backend/app/modules/reports/client_ticket_activity.py) uses scoped filtering, event-date predicates and grouped counts. Measure execution plans rather than proposing indexes from syntax alone.
- Inspect uniqueness, nullable relationships, delete behavior, lock isolation and hot-table access on SQL Server with sanitized fixtures. No removal of indexes or tables is recommended.
- Compare live schema metadata with Alembic history only after access approval. {refs('MIH-002','MIH-003','MIH-011')}
"""
b[7]=f"""The composition root registers feature routers, error middleware and lifecycle jobs. Pydantic schemas coexist with route-local response dictionaries. SQLAlchemy access appears both in route files and services. Treat validation order, commit ownership, exception shapes and side effects as observable behavior.

| Trace | Source and next verification |
| --- | --- |
| Ticket creation | [Ticket service](../../backend/app/modules/tickets/service.py) validates the configured form, applies assignment and checks entitlement. Compare employee, portal, import and Assistant inputs. |
| Ticket visibility | [Ticket service](../../backend/app/modules/tickets/service.py) owns a reusable query predicate. Compare read, transition, export and sharing use. |
| Reports | [Client report](../../backend/app/modules/reports/client_ticket_activity.py) enforces permission, scope, date validation and export audit before returning a file. |
| Jobs | Escalation and maintenance own distinct scheduler services with database lock logic. Confirm retries, restart handling and idempotency per side effect. |
 
{refs('MIH-002','MIH-004','MIH-006','MIH-007','MIH-008')}
"""
b[8]=f"""The SPA uses route-level lazy loading plus Vite chunk rules. Shared theme and locale resources coexist with large workflow screens, direct MUI styling and workflow-specific form state. The structural inventory records {groups['frontend/src/pages']} page directory files and {groups['frontend/src/components']} component directory files. Declared package versions are documented in the inventory.

Review ticket form settings against field rendering, including defaults, permission gates and mobile drawer behavior. The weekly planner shows template-driven controls and assembles a preview request locally. Check keyboard navigation, focus, error messaging, Arabic layout, time labels and smaller viewport dialog behavior on these primary workflows before extracting shared components. Browser bundle, hydration and rendering budgets require measured evidence. {refs('MIH-001','MIH-007','MIH-008','MIH-012')}

[Ticket creation](../../frontend/src/pages/CreateTicketPage.tsx) · [Weekly planner](../../frontend/src/pages/WeeklyPlannerDialog.tsx) · [Vite configuration](../../frontend/vite.config.ts)
"""
b[9]=f"""This defensive pass covers static control placement and verification needs. No production probing or sensitive values were collected.

| Domain | Static observation and remaining evidence |
| --- | --- |
| Sessions and CSRF | Browser storage and Axios renewal are visible in the client source. Document bearer and any cookie-bearing flows separately before deciding CSRF applicability. |
| RBAC and object scope | IAM permission resolution and ticket scope predicates exist. Build actor × entitlement × tenant × object tests across list, mutation, export and public surfaces. |
| Browser content and cache | API middleware sets CSP, no-store and nosniff. Verify actual browser document, error, proxy and service worker cache behavior. |
| Files and public links | Ticket attachments have distinct list/upload/download handlers. Public router registrations exist for several domains. Review limits, content validation, safe delivery, expiry, revocation and generic error behavior per endpoint. |
| Database and secrets | Review bound query use and raw SQL call sites defensively. Assess secret lifecycle and log redaction without collecting secret material. |
| Rate limits and audit | Verify control placement for authentication, resource-heavy routes and public flows. Validate audit event completeness, data minimization and ownership. |

[Browser client](../../frontend/src/api/client.ts) · [API middleware and routers](../../backend/app/main.py) · [Ticket visibility and actions](../../backend/app/modules/tickets/routes.py) {refs('MIH-005','MIH-013')}
"""
b[10]=f"""This assessment recorded no production benchmarks. The items below are load hypotheses.

| Workflow | Static signal | Measurements needed |
| --- | --- | --- |
| Client activity export | Full report materialized before XLSX/PDF/DOCX response. | Peak worker memory, SQL duration, bytes, concurrency and cancellation. |
| Calendar range | Shift and operation range payloads are processed per visible day. | Payload at typical and peak staffing, time to render and device responsiveness. |
| Ticket list | Ticket query construction and pagination share one router. | Query plans, p95, SQL logical reads and stable cursor behavior under concurrent writes. |
| Scheduled work | Background loops share application resources. | Queue delay and processing time during recycle and repeated delivery attempts. |

Agree SLOs with operations, obtain sanitized workloads, and collect repeatable baselines before caching, changing indexes or separating jobs. Cache keys must preserve tenant, subject, filter, role and locale when those inputs affect results. {refs('MIH-002','MIH-006','MIH-012')}
"""
b[11]=f"""| Workflow | Confirmed source behavior | Required comparison |
| --- | --- | --- |
| Ticket creation | Both UI and service participate in assignment defaults. Required fields are validated in the service for covered employee paths. | Employee profiles, client entry, Assistant, imports, duplicates and entitlement approval. |
| Scheduling | Weekly planner copies staffed rules into generator requests. | Missing staffing, cross-midnight dates, overlapping plans and expected per-role visibility. |
| Client reporting | Descendants and branches are scoped before preview and export. | Nested clients, branch-only users, cross-organization visibility and event date boundaries. |
| Approval and public flows | Distinct router groups and models are present. | Trace state transitions, decision authority, duplicate submission, expiry and audit evidence. |

The module map is a discovery inventory, so registration or a table alone does not establish a full workflow. Open detailed reviews include complaints, contract renewals, projects, UAT, checklists, visits, finance and client portal behavior. Use the [coverage register](22_AUDIT_COVERAGE_REPORT.md) for resumption. {refs('MIH-001','MIH-007','MIH-008')}
"""
b[12]=f"""Confirmed duplication in this batch is semantic default-assignment logic across form and service. Separate report generation and portal/public entry points are consolidation candidates only after comparing permissions and formats. The Python AST scan found {len(d['exact_python_body_matches'])} exact qualifying multi-statement function-body groups. This narrow test does not detect copied code with renamed variables, one-line helpers or frontend clones.

Legacy IIS template variants, generated permission metadata and older release scripts have deployment or historical value pending consumer verification. Validate route reachability using router mounting, feature policy, imports and available telemetry before deprecating anything. No components qualify for deletion from this batch. {refs('MIH-007','MIH-009')}
"""
b[13]=f"""CI defines quality checks, a primary Pytest suite, frontend tooling and a SQL Server migration/smoke lane. SQLite fixtures create the mapped schema directly with StaticPool. Coverage rates and actual CI outcomes require published CI results. The audit did not execute the application or test suites.

{table(["Scope","Identified coverage","Gap to establish"],[("Ticket settings","API configuration and enforcement test","Browser journeys by employee permission and Assistant entry"),("SQL Server","Migration, seed and smoke job","Concurrent claims, actual deployment upgrade path, collation and type semantics"),("Shifts","Backend shift tests and frontend time-state test","Roster omissions, overnight shifts, time zones and concurrent apply"),("Reporting","Client reporting sources and SQL filters","Scoped XLSX, PDF and DOCX parity plus load budgets"),("Recovery","Backup code and deployment runbooks","Timed restore evidence and coordinated rollback")])}

[CI configuration](../../.github/workflows/ci.yml) · [SQLite fixtures](../../backend/app/tests/conftest.py) {refs('MIH-003','MIH-010')}
"""
b[14]=f"""IIS templates contain rewrite and backend process configuration. Repository tooling includes release builders, manual SQL files and rehearsal scripts. Deployments should pair the frontend artifact, backend executable, runtime configuration and expected schema head. Release files are historical evidence. Inspect production process identity, paths, restart policy, observability and certificate/proxy configuration only under approved operational access.

[Backup service](../../backend/app/modules/configuration/service.py) uses SQL Server checksums and backup verification. Test application files and attachments together when measuring recovery. Scheduler continuity needs explicit recycle and overlap scenarios. Keep componentwise rollback and measure recovery before approving migration changes. [IIS runbook](../../docs/IIS_RELEASE_PROCESS.md) {refs('MIH-006','MIH-010','MIH-011')}
"""
b[15]="The JSON register is the machine-readable source for these entries. Confirmed describes the source evidence and can accompany an implemented control or a predicted operational effect.\n\n"
for f in fs:
    b[15]+=f"## {f['id']}\n\n**{f['title']}**\n\n"+table(["Field","Evidence or decision"],[(k.replace("_"," ").capitalize(),", ".join(v) if isinstance(v,list) else v) for k,v in f.items() if k not in ("id","title","source_file","line_number")])+f"\n\n{source(f['source_file'],f['line_number'])}\n\n"
b[16]=table(["Component or concern","Decision","Reason","Preservation condition"],[(f["title"],f["decision"],f["recommended_improvement"],f["acceptance_criteria"]) for f in fs])+"""

Evidence is insufficient for a replacement or removal decision. Investigate legacy IIS variants and integration surfaces with release-owner input, declared support dates and consumer telemetry.
"""
b[17]="""Retain a modular monolith. Use the existing stack and deployable boundaries. Identify owners for IAM and tenant scope, ticket workflow, client and contract data, scheduling, reporting and integration delivery.

- Route adapters own HTTP protocol and typed response contracts. Application services own workflow commands, authorization context and transaction completion.
- Domain rules should be callable from the SPA API, Assistant, jobs and integration paths through explicit service interfaces.
- Persistence belongs behind each domain's services or queries. Reporting can keep approved read models. Keep cross-domain writes explicit and avoid introducing repositories solely to hide ORM calls.
- Shared capabilities include scope predicates, application clocks, auditing, outbox delivery and an approved file service. Treat these as governed contracts with ownership.
- Frontends share typed option and policy data where behavior is common. Keep independently testable entry points for main and Assistant flows.
- Continue additive schema changes and pair releases with their compatibility checks. Move scheduling to a separately managed process only if measured recovery or capacity requires it.
 
Migrate one workflow slice at a time with compatibility adapters, route contract snapshots and reversible deploy steps.
"""
b[18]="""| Stage | Work | Decision gate |
| --- | --- | --- |
| 0 | Finish detailed audits, approve runtime inspection and establish baseline. | Agree risk owners, scope, budgets and pre-change regression suite. |
| 1 | Add focused SQL Server regression coverage, backup/recycle rehearsal, planner omission feedback and repeatable inventories. | Confirm restore and application release safety. |
| 2 | Measure and control large exports. Define assignment policy and design session renewal changes with a separate security review. | Agree policy semantics, compatibility and observability. |
| 3 | Extract ticket workflow slices behind unchanged public routes with per-slice rollout. | Prove scope, response and side-effect parity. |
| 4 | Revisit deprecation, indexing and infrastructure only with measurements and owner approval. | Demonstrate consumer impact and rollback. |
"""
b[19]="""The assessment does not authorize implementation. All items are unassigned and awaiting approval. Accept ownership and regression criteria before choosing a milestone.

"""+table(["Finding","Stage","Action","Status","Owner"],[(f["id"],f["proposed_implementation_stage"],f["decision"],"Awaiting approval","Unassigned") for f in fs])+"""

Resume detailed audit in four batches: ticket/IAM/client scope, contracts/SLA/finance, operations/visits/projects/UAT, then integrations/reporting/other areas. Reuse the source inventory and update coverage by evidence depth when a batch closes.
"""
b[20]="""| Suite | Minimum coverage | Expected result |
| --- | --- | --- |
| Authentication | Sign-in, logout, renewal, main and Assistant landing, role changes. | Sessions and permissions reflect user state and expiry. |
| Scope and public resources | Two organizations, client hierarchy, branch-only role, revoked and expired shares. | Every read, mutation and export enforces the intended access policy. |
| Tickets and SLA | Create, configured defaults, mandatory engineer, claim/start, assignment, transitions, approvals and audit. | Existing statuses, durations, actors and notifications are preserved. |
| Schedule | Overnight shift, eligibility, overlaps, date boundaries, repeat apply. | Preview and commit agree and duplicates are prevented or explained. |
| Reporting | Client and branch scope, XLSX/PDF/DOCX, large permitted ranges. | Content and counts agree with source and resource budgets. |
| Operations | Previous schema upgrade, empty schema CI, IIS recycle, restored database and attachments. | Integrity, delivery idempotency and recovery meet approved targets. |

Run fast tests and frontend checks on every approved slice. Gate production-facing changes with SQL Server and packaged IIS-compatible staging. Use synthetic fixtures and freeze time where workflow semantics depend on server time.
"""
b[21]="""Proposed engineering conventions for approval.

- Give each business rule one owner. Document allowed callers, transaction boundaries and what a commit must include.
- Maintain stable API paths, response schemas and permission semantics during internal refactoring. Record deliberate contract changes separately.
- Perform tenant scope and permission checks on the server. Cover representative negative cases with regression tests.
- Document request limits and pagination for list, report and upload routes. Measure performance before adding caching or indexes.
- Prefer component reuse after validating behavioral equivalence. Cover locales, responsive flows, focus and accessible status indicators.
- Record migration head, compatibility pair, rollback and verification with each release. Maintain a tested restore and worker restart procedure.
- Keep audit changes and implementation changes in separate review units. Redact operational identifiers and secrets from diagnostics.
"""
deep_paths=sorted({f["source_file"] for f in fs}|{"backend/app/db/session.py","backend/app/modules/escalations/scheduler.py","backend/app/modules/maintenance/service.py","backend/app/modules/shifts/generator.py","frontend/vite.config.ts","frontend/package.json","backend/pyproject.toml","deploy/mihub/frontend/web.config","docs/IIS_RELEASE_PROCESS.md",".github/workflows/ci.yml","backend/app/modules/shifts/schemas.py"})
deep_groups=collections.Counter(f["group"] for f in files if f["path"] in deep_paths)
found_by_group=collections.Counter(next((x["group"] for x in files if x["path"]==f["source_file"]),"unmapped") for f in fs)
b[22]=f"""Inventory batch completed, detailed engineering assessment in progress. The structural scanner read **{len(files):,} files** across included source and technical documentation and excluded **{len(d['excluded_paths'])} enumerated items**. The eligible corpus after these exclusions has 100% structural scan coverage. Deep review recorded selected references in **{len(deep_paths)} files**. This is not a claim of complete behavioral or line-by-line review. The backend count covers {len(modules)} module directories. Some existing discovery docs represent different conceptual boundaries, including platform and sidecars.

Whole trees excluded before enumeration include Git metadata, dependency installations, generated deployment output, build/rehearsal evidence, logs, database files, backups, uploaded data, and external release binaries. Enumerated exclusions include assets, vendor or generated files, unsupported formats, sensitive directories and unreadable files. Existing technical documentation was indexed by title and sampled substantively, including discovery summary, deployment notes and release context. Historical workbook, binary and generated exports were not read.

"""+table(["Directory or module","Discovered eligible text","Structural review","Selected evidence files","Enumerated exclusions","Findings","Review status and remaining investigation"],[(g,groups[g],groups[g],deep_groups[g],exclusions[g] if "/" not in g else "See inventory",found_by_group[g],"Sampled; complete branch and permission traces" if deep_groups[g] else "Inventory only; inspect runtime entry points and representative behavior") for g in sorted(groups)])+"""

## Resume checklist

1. Tickets, IAM, configuration and client boundaries. Close actor/permission/tenant matrices and compare application paths.
2. Contracts, finance, SLA, entitlements and customer success. Verify effective dates, approval legal states, and transactional outcomes with fixtures.
3. Shifts, operations, visits, project delivery, checklists, UAT and work assignments. Validate transitions, collision checks and concurrency.
4. Integrations, mail, portal, reporting, imports, notifications, remaining modules and engineering tooling. Record consumers, retries, object scope and rollback.
5. Read the remaining technical documents substantively by domain and compare claims against verified entry points. Record exclusions by owner.
6. With separate approval, collect runtime baselines, effective headers, production-shaped SQL plans, package versions and recovery timings. No database or production access was used for the audit batch.

The [source inventory](source-inventory.json) records paths and evidence types. [Detailed evidence files](#sampled-evidence-files) show where the next reviewer can resume.

## Sampled evidence files

"""+ "\n".join(f"- [`{p}`](../../{p})" for p in deep_paths)
for i,(name,title) in enumerate(titles): doc(name,title,b[i])
assert len(list(o.glob("*.md")))==23
assert all(len(f)==25 for f in fs),len(fs[0])
print(f"Verified {len(titles)} Markdown reports, {len(fs)} structured findings.")
