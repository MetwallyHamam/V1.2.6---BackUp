# Support Hub — Documentation Studio
## Implementation specification and execution plan for Codex

**Target:** Existing Support Hub application | **Status:** Proposed implementation baseline | **Revision:** 1.0

## 1. Mission and non-negotiable constraints

Upgrade the existing Documentation module into a global, enterprise-grade authoring, governance and publishing platform. Employees must be able to create professional documents through a guided wizard, finalize them with consistent branding, and securely share them with clients. Global product documentation must be reusable across customers without duplicating source content.

- Extend the existing Python, SQL Server and IIS deployment; do not create a disconnected application.
- Preserve existing documents, URLs, permissions, integrations and audit history. No destructive migration or production deployment without explicit authorization.
- Match existing frontend framework, design tokens, authentication, API conventions and migration tooling. Proposed libraries are conditional on repository discovery.
- Support English and Arabic, including RTL editor, viewer, PDF and Word output.
- No mandatory paid AI services. AI assistance is deferred.
- Treat modern UI/UX, accessibility, secure external sharing and professional export fidelity as release requirements, not optional polish.

## 2. Codex execution protocol — Phase 0 (mandatory)

Before changing code:

1. Inspect repository structure, AGENTS.md, existing documentation routes, models, migrations, services, frontend components, RBAC, customer/project/product entities, file storage, audit and notifications.
2. Identify frontend framework, package manager, Python runtime, SQL Server compatibility level, IIS topology and deployment constraints. Do not assume Node is installed on the production server; build frontend assets in CI or a development environment.
3. Inventory existing document records, attachments, public links, legacy routes and permissions. Inspect schema read-only; use synthetic data in development.
4. Record findings in `docs/documentation-studio/discovery.md`, including file paths, schema mapping, risks and dependencies. Produce `architecture.md`, `migration-plan.md`, `ui-screen-catalog.md` and `implementation-checklist.md` in the same folder.
5. Map proposed entities and endpoints below to existing equivalents. Reuse rather than duplicate. Document deviations and reasons. Stop for clarification only for material blockers, destructive changes, unresolved access policy or incompatible dependencies.
6. Implement in small reviewable increments. For each phase run tests, update checklist, report files changed, migrations, screenshots, known issues and next steps. Never claim completion without evidence.

## 3. Product scope and navigation

Navigation: Documentation Studio > Overview, All Documents, My Documents, Create Document, Collections, Templates, Reusable Content, Media Library, Reviews & Approvals, Published Documents, Shared Links, Client Acknowledgments, Reports & Analytics, Administration (including Branding Profiles).

Use permission-aware navigation. Hide unavailable actions and enforce permissions server-side. Integrate contextual document creation from tickets, projects, implementation tasks, CRM, UAT, training and change requests without making those associations mandatory.

## 4. Modern UI/UX specification (mandatory)

### 4.1 Visual language

Use a polished enterprise SaaS aesthetic: calm neutral surfaces, restrained accent color, strong typography, generous spacing and purposeful visual hierarchy. Avoid generic Bootstrap-looking forms, excessive borders, gradients, decorative clutter, oversized headers and unnecessary cards. Respect existing brand tokens; fallback proposal: slate text, white/light slate surfaces, indigo accent, semantic green/amber/red. Provide dark theme if supported by the host application; never hardcode light-only colors.

- Use a consistent 4/8px spacing system; typical card padding 20–24px, radius 10–14px, subtle elevation, 44px minimum touch targets where practical.
- Use existing icon library, with labels/tooltips for ambiguous icons. Status chips combine text and color.
- Typography: existing application font or suitable Latin/Arabic families (e.g. Inter and Noto Sans Arabic), locally hosted where licensing permits. Body 14–16px, clear heading hierarchy; document reader 16–18px with comfortable line height.
- Responsive layouts at 360, 768, 1024 and 1440px. No unintended horizontal overflow. Wide technical tables and code blocks may scroll within their containers.
- WCAG 2.2 AA target: contrast, keyboard navigation, visible focus, semantic landmarks, accessible dialogs, labels, reduced motion and screen reader announcements.
- Design every screen for loading, empty, error, forbidden, success and populated states. Skeletons for loading, actionable empty states, inline validation, nonintrusive toast notifications and retry controls.
- Use logical CSS properties for RTL. Do not reverse code blocks, SQL, URLs or numeric identifiers. Persist user language and theme preferences.

### 4.2 Screen catalog and interactions

| Screen | Required layout and interactions |
|---|---|
| Overview | Compact KPI row, quick create action, recent documents, review queue, expiring links and coverage chart; actionable metrics with drill-down |
| All Documents | Search, filter chips, saved views, table/card toggle, sortable columns, pagination, bulk actions by permission; columns title, type, scope, version, owner, status, updated |
| Type selection | Searchable template gallery with category tabs, icons, descriptions, section count and preview drawer; recent/favorite templates |
| Wizard | Horizontal stepper on desktop, compact progress on mobile, persistent back/next/save draft controls, field-level errors and resumable drafts |
| Editor | Three-pane workspace: outline on left, focused document canvas in center, contextual inspector on right; collapsible panels, sticky toolbar, slash-command block menu, drag handles, autosave indicator, undo/redo, keyboard shortcuts |
| Preview | Web/PDF/mobile tabs, desktop/mobile viewport toggle, zoom, page thumbnails, readiness panel with clickable issues; finalization action |
| Review | Document canvas with anchored comments, threaded discussion, version diff, review checklist, request changes/approve actions |
| Share dialog | Recipient and access mode selection, expiration, version policy, download settings, link copy, warning for public access, explicit confirmation |
| Shared Links | Active/expired/revoked tabs, recipient, version, expiry, views, downloads, last access; revoke and regenerate actions |
| Client viewer | Distraction-free branded reader, collapsible sticky TOC, section anchors, search, version/date, authorized downloads, feedback and acknowledgment; no internal navigation or author-only metadata |
| Template designer | Template gallery, section editor, required/optional rules, default blocks, branding and workflow configuration, preview and publish |
| Collections | Collection cards, ordered document list, version policy, package preview and sharing |
| Administration | Tabbed settings for types, categories, branding, permissions, numbering, review rules and retention |
| Analytics | Date/scope filters, KPI cards, accessible charts, drill-down tables and authorized export |

### 4.3 Editor workspace reference layout

```text
 Breadcrumbs / Document title / Draft badge / Saved / Preview / Submit
 ┌─────────────────┬──────────────────────────────┬──────────────────┐
 │ Document outline│ Formatting toolbar           │ Block properties │
 │ + Add section   │                              │ Section settings │
 │ 1. Overview     │   Document content canvas    │ Comments         │
 │ 2. Prerequisites│   Heading / text / image     │ Validation       │
 │ 3. Procedure    │   + Insert block             │                  │
 └─────────────────┴──────────────────────────────┴──────────────────┘
```

On narrow screens use drawers for outline and inspector. Keep the writing surface uncluttered; do not make the document canvas a fixed A4 page during editing. Show actual pagination in PDF preview. Preserve caret position during autosave. Provide unsaved-change warning and conflict resolution; never silently overwrite another author's changes.

### 4.4 UI acceptance gate

Capture screenshots of dashboard, gallery, wizard, editor, preview, sharing and client viewer at desktop/mobile widths, English/Arabic and supported themes. Verify keyboard-only workflow and no clipping, broken layouts or raw JSON exposed. Compare exported PDF with preview using representative long tables, images, Arabic and code. Obtain product-owner review of visual design before declaring UI final.

## 5. Document types and configurable templates

Seed editable templates for technical guide, architecture, configuration, troubleshooting, incident/RCA, installation, deployment, environment setup, go-live, project plan/scope/closure/handover, user manual, module guide, API/HL7/DICOM/third-party integration, SQL/stored procedure/maintenance, training plan/manual/assessment/completion, BRD/change request/functional requirements, UAT/test cases/results/acceptance, release notes/upgrade/rollback, executive report, SOP/checklist, security policy and blank document.

Template schema: title, description, category, icon, language, default branding, required metadata, ordered sections, section IDs, required/conditional rules, allowed/default blocks, review policy, export options and version. Admins create new types without code changes. Published template versions immutable; documents pin template version. Template changes never silently alter existing documents.

RCA template: summary, issue, affected systems, environment, symptoms, impact, investigation, diagnostics, findings, root cause, resolution, validation, rollback (conditional), prevention, references.

Integration template: overview, purpose, architecture, workflow, prerequisites, network, authentication, configuration, mapping, samples, error handling, monitoring, testing, troubleshooting, acceptance criteria.

## 6. Wizard and authoring

1. Select type/template; preview structure and choose language.
2. Metadata: title, subtitle, generated number, department, owner, author, reviewer, classification (Public/Internal/Confidential/Restricted), audience, tags, effective/review dates.
3. Scope: global or associated with organization, account, branch, product, module, version, project, task, ticket, CR, integration or training. Allow multiple authorized associations. Association alone never grants access.
4. Branding: company/client/co-brand, cover layout, header/footer, theme, page size/orientation, watermark, TOC and language direction.
5. Content builder: structured sections, editor blocks, media and references.
6. Preview and validate: web/PDF/mobile, readiness findings, export draft.
7. Submit for review or publish if policy permits; share only after successful publication.

Persist progress server-side, resume from last step, permit back navigation without losing content, validate each step and again server-side at submission.

Blocks: headings, paragraphs, lists, tables, images/captions, annotated screenshots (including permanent redaction), code/commands (SQL, Python, PowerShell, JSON, XML), numbered procedures, info/warning/critical callouts, prerequisites, checklists, Mermaid diagrams, API endpoint/method/parameters/examples, key-value tables, before/after images, attachments, approved video embeds, FAQ, page breaks, signatures, reusable content and related documents. Each block has stable ID, type, schema version and validated payload. Sanitize rendered content; never execute embedded code. Reusable content references are resolved to pinned versions at publication.

Prefer existing editor if capable; otherwise evaluate Tiptap/ProseMirror and compatible licenses. Autosave debounced, with revision/rowversion optimistic concurrency and explicit conflict recovery. Upload progress, image resize, alt text, captions and accessible table headers required.

## 7. Finalization and export engine

Canonical structured content is the single source for web, PDF, DOCX, HTML and Markdown. Render through versioned adapters; never use screenshots of the editor as document output.

Final structure: branded cover, document control, revision history, approval record (external-safe), TOC, main sections, appendices, references and optional contact page. Configurable per template. Automatic heading/figure/table numbering, consistent typography, captions, repeating table headers, page numbering, header/footer, internal hyperlinks, syntax highlighting, watermarks, page-break handling, RTL and metadata. Prevent orphan headings, clipped images and overflowing tables/code; allow landscape sections or wrapping where supported.

Prefer Playwright/Chromium for HTML-to-PDF after testing IIS worker compatibility, Arabic shaping, print CSS and page-number/TOC support; use a dedicated worker with local assets and blocked outbound requests. DOCX via python-docx with heading styles, tables, embedded images, RTL properties and TOC field (Word may need field refresh). Clearly report format limitations rather than silently dropping blocks. HTML export self-contained or packaged; Markdown preserves semantic structure and safe asset references.

Validation rules: mandatory metadata/sections, empty content, missing assets, broken internal references, unsafe links, unresolved review comments, required approvals, classification, external eligibility, rendering errors. Score = passed applicable weighted checks / total applicable weights × 100; configurable weights. Critical failures block publishing regardless of score. Warnings may be acknowledged with reason. Do not automatically fetch arbitrary external URLs to validate them (SSRF risk).

Render draft with watermark; publish immutable snapshot of content, template, branding, resolved reusable content, attachments, approval record and renderer version. Store artifact hashes and generation status. Publication must not expose incomplete or failed exports. Queue jobs with idempotency, retry/backoff, timeout, failure details and authorized retry.

## 8. Governance and lifecycle

Draft/In Progress → Pending Review → Under Review → Changes Requested or Pending Approval → Approved → Finalizing → Published → Superseded/Expired/Archived. Define allowed transitions in service layer, not UI alone. Configurable review/approval policy by type, department and classification. Reviewers leave anchored comments; authors resolve with history. Editing approved content invalidates approval and requires review again. Published versions immutable; revision creates new draft, compare versions, restore old content as new draft. Version numbering: draft revisions separate from published major/minor numbers. Publish atomically; concurrent publication must not create duplicate versions. Record actor, time, reason and transition in audit.

Roles: author, editor, reviewer, approver, publisher, share manager, template admin, documentation admin, internal reader, client reader. Map to existing RBAC. Separate permissions for create, edit own/others, review, approve, publish, export, share externally, revoke, manage templates/branding and view analytics. Enforce customer/department scope, least privilege and separation of duties where configured.

## 9. External sharing and client experience

Modes: public (only explicitly public content), bearer secure link, password, email OTP, mobile OTP (only if existing provider available), authenticated client portal, verified specific recipients, internal only. Restricted content defaults to no external sharing; confidential content requires authenticated/verified recipient and explicit policy. Public sharing disabled by default until enabled by admin.

Generate cryptographically random tokens (at least 256 bits), store hashes only, redact from logs, use HTTPS and no-referrer policy. Exchange token for short-lived scoped session where feasible; never expose token in analytics or third-party resources. Passwords hashed with approved password hasher; OTP short-lived, single-use, attempt-limited, rate-limited and bound to recipient/share. No plaintext credentials in database or logs. Do not promise identity verification for anonymous bearer links.

Share settings: expiry, maximum views (atomic counter; define one view per reader session), recipient scope, PDF/attachment download, printing preference, watermark, latest eligible published version or pinned version, feedback, acknowledgment and acceptance. Revocation immediate for future requests; already downloaded files cannot be revoked. Browser print/copy restrictions are deterrents only. Check authorization on every document, asset, export and collection item request; no direct public file paths. Latest-version links must re-evaluate classification and recipient eligibility on each access. Use no-store cache for protected content and avoid indexing external protected pages.

Client reader: branded responsive TOC, search within authorized content, copy commands, version/date, allowed PDF download, feedback and acknowledgment. Acceptance records verified identity where required, document/version hash, timestamp and explicit consent text; do not claim legal signature equivalence. External users must never see internal comments, audit records, draft versions, unrelated clients or internal-only metadata.

Collections: ordered documents with pinned/latest version per item, secure package link, per-item access checks, package acknowledgment if configured. Collection access cannot override stricter document policy. Global documents can be shared to many clients independently.

## 10. Data model and SQL Server requirements

Logical entities (map to existing schema):

| Entity | Key fields / relationships |
|---|---|
| Documents | ID, number unique, type, owner, department, classification, current published version, timestamps, rowversion |
| DocumentTypes / Categories / Tags | configurable taxonomy; active flags |
| DocumentTemplates / TemplateVersions / TemplateSections | immutable published schema, ordered section rules |
| DocumentVersions | document FK, version, status, template version, content JSON, revision, snapshot hash, rowversion |
| DocumentAssociations | document FK, typed target, scope; prefer validated FKs or typed junctions |
| DocumentAttachments / Media | storage key, MIME, size, hash, scan status, scope, uploader |
| DocumentBrandingProfiles | logos, theme, cover/header/footer settings, version |
| DocumentReviews / Approvals / Comments | version FK, actor, status, anchored block ID, timestamps |
| DocumentPublications / ExportJobs | version FK, snapshot, artifact key/hash, format, job state, attempts |
| DocumentShareLinks | target, token hash unique, access mode, expiry, revocation, version policy, counters |
| DocumentShareRecipients / AccessLogs | share FK, recipient scope, event type, time, privacy-safe metadata |
| DocumentAcknowledgments / Acceptances | version, share, verified actor where applicable, hash, timestamp |
| DocumentCollections / CollectionItems | ordered document references and version policy |
| DocumentAuditLogs | append-only actor, action, entity, time, safe change summary |

Use existing PK conventions, UTC datetime2, Unicode NVARCHAR, rowversion for concurrency, FKs/check constraints, unique document/version keys and indexes on status, owner, scope, updated date, expiry and token hash. Validate JSON in application and use SQL JSON constraints only if supported. Store canonical content once per revision; do not maintain competing block-table and JSON sources of truth. Index searchable plain-text projection with SQL Server Full-Text Search if installed, otherwise bounded indexed metadata search and safe fallback. Search must enforce authorization before returning snippets/counts.

Migration: additive schema first, dry-run legacy mapping, backfill in batches, reconcile counts/checksums/attachments, test legacy URLs, enable feature flag for pilot, then expand. Backup and test restore. Rollback disables feature and restores old routes; retain new data for reconciliation. Never drop legacy columns in initial rollout.

## 11. API contracts (illustrative; adapt existing conventions)

Base `/api/documentation` (version according to host conventions). Standard validation errors, pagination, correlation ID, 401/403/404 as appropriate, 409 concurrency conflict, 422 invalid transition/validation. Never return cross-scope metadata.

| Method/path | Purpose |
|---|---|
| GET /documents | authorized search/filter/page |
| POST /documents | create draft from template |
| GET/PATCH /documents/{id} | metadata and scope; concurrency token |
| PUT /documents/{id}/draft/content | save structured content with expected revision |
| POST /documents/{id}/validate | readiness results with section/block anchors |
| POST /documents/{id}/submit | review submission |
| POST /versions/{id}/review-actions | approve/request changes/comment |
| POST /versions/{id}/publish | idempotent publication job |
| POST /documents/{id}/revisions | new draft from published version |
| GET /documents/{id}/versions | authorized history/diff |
| POST /versions/{id}/exports | queued export |
| GET /exports/{id} | job status and authorized download |
| POST /documents/{id}/shares | configure share |
| POST /shares/{id}/revoke | revoke access |
| GET /shares | authorized share management |
| GET/POST/PATCH /templates | template management/versioning |
| GET/POST/PATCH /collections | collection management |
| POST /media | validated upload |
| GET /analytics | scope-filtered metrics |

External routes separate from internal APIs: token exchange, access challenge/verification, viewer content, scoped asset/download, acknowledgment/acceptance and feedback. Use CSRF protection for cookie-based writes, rate limits and strict request validation. Use OpenAPI and contract tests if existing framework supports them.

## 12. Integrations and reporting

Contextual create/link actions for CRM, projects, implementation, tickets, KB, UAT, training, product/release and CR modules. Prefill authorized metadata; never copy sensitive ticket details automatically into externally shareable content. Project handover documentation requirements configurable and initially advisory until business owner approves enforcement. Client portal shows only eligible published documents. Notifications for review, changes, approval, publication, expiration and pending acknowledgment via existing channels. Engineer Assistant indexes authorized published content only.

Dashboard metrics: total documents, drafts, published, review/approval queue, expired/due for review, active shares, views/downloads, pending acknowledgments, coverage, review turnaround. Define coverage as completed required document slots / applicable slots, not raw document count; configure slots by product/project/type. Reports by department, author, product, client, project, quality, usage, outdated/missing documents. Define views as recorded reader sessions and downloads as authorized delivery events, not proof of reading. Scope all aggregation and exports.

## 13. Security, operations and performance

- Threat model: IDOR, cross-tenant leakage, XSS, CSRF, token theft, brute force, malicious uploads, SSRF, unsafe PDF rendering and confidential metadata exposure.
- Sanitize HTML and Mermaid; disable unsafe embeds/scripts, use CSP, allowlist protocols, isolate renderer, deny network access by default. Upload allowlist, MIME/signature verification, size limits, quarantine and malware scan integration. Reject executable files and unsafe SVG or sanitize/rasterize safely.
- Files outside IIS public web root; least-privilege service accounts, encrypted transport, protected secrets, retention and backup policy. Redact patient identifiers, credentials and internal server details before external publishing; provide human review, not a guarantee of automatic detection.
- Background worker for rendering/notifications with durable jobs and bounded concurrency; IIS web process must not own long-running jobs. Document worker installation, fonts, Chromium dependencies, storage ACLs, monitoring and restart recovery. No production Node runtime assumption.
- Proposed pilot targets (validate against actual infrastructure): p95 list/search < 1s for 10k documents, autosave < 1s excluding uploads, editor responsive with 200 blocks, 50-page PDF < 60s asynchronously. Paginate, lazy-load media, use thumbnails and avoid N+1 queries. Measure rather than assert.
- Structured logs, correlation IDs, metrics for failed exports, queue depth, latency, share verification failures and storage usage. Audit sensitive actions; configurable retention, minimize IP/recipient data.

## 14. Phased implementation backlog and release gates

| Phase | Work packages | Exit criteria |
|---|---|---|
| 0 Discovery | inventory, schema mapping, UX audit, threat model, migration design | findings and implementation decisions documented |
| 1 Foundation | additive migrations, RBAC, navigation, dashboard shell, type/template seeds, list/search, wizard metadata/scope | legacy regression passes; draft creation/resume works |
| 2 Authoring | editor workspace, blocks, media, autosave/conflict, template designer, RTL | all core blocks persist/render; responsive and keyboard tests pass |
| 3 Finalization | branding, preview, validation, renderer worker, PDF/DOCX/HTML/Markdown | representative exports verified; critical failures block publish |
| 4 Governance | review comments, approvals, transitions, version diff, immutable snapshots, audit | unauthorized transitions denied; published content cannot mutate |
| 5 Sharing | token/session, recipient verification, client viewer, links, collections, acknowledgment | expiry/revocation, cross-tenant and asset access tests pass |
| 6 Integration | contextual actions, portal, notifications, handover requirements | end-to-end module integration and legacy behavior verified |
| 7 Analytics & hardening | metrics, reporting, load tests, accessibility, migration rehearsal, deployment docs | pilot acceptance and rollback rehearsal complete |
| 8 Optional AI | separately approved AI authoring/translation | cost, privacy and provider approval required before implementation |

Do not enable external publishing until phases 3–5 security and governance gates pass. Each phase requires unit/integration tests, migration review, UI screenshots for affected screens, release notes and checklist updates. Avoid unrelated refactoring.

## 15. Test matrix and acceptance scenarios

- Create global troubleshooting guide from template; resume wizard, add SQL, screenshots and tables; validate, review, publish, export and share with two clients independently.
- Create Arabic installation guide with mixed Arabic/English/code; verify RTL editor, reader, PDF and DOCX.
- Required section missing → publish blocked; reviewer requests changes → author edits → approval required again.
- Concurrent editors → conflict surfaced; no lost updates. Published v1 remains unchanged when v2 draft is edited. Pinned link stays v1; latest link follows eligible v2 only.
- Client A cannot access Client B document, media, search results, analytics, collection items or export jobs by changing IDs. Revoked/expired links denied. OTP replay and excessive attempts denied. Maximum views enforced under concurrency.
- Public link rejected for confidential/restricted content. Internal comments and sensitive metadata excluded from external snapshot. Malicious HTML, diagram, file and URL rejected or safely sanitized.
- Export long tables, multi-page sections, large images, code, cover, TOC and watermarks without clipping; renderer failure retry works and incomplete artifact never published.
- Collection shares honor each item's permissions; acknowledgment tied to exact version. Legacy records, attachments, permissions and URLs survive migration.
- Dashboard counts reconcile with authorized SQL fixtures; notifications deduplicated; worker restart recovers jobs. Test at 360/768/1024/1440px and supported browsers; verify accessibility and visual regression.

## 16. Definition of done and deployment handover

Deliver source code, migrations and rollback instructions, seeded templates, API documentation, automated tests, UI screenshots, security test results, export samples (English/Arabic), admin/user guides, IIS deployment and worker configuration, monitoring instructions and release notes. Run existing test suite and new tests; record actual commands/results. Use feature flags and staged pilot with synthetic or approved non-sensitive content before external rollout. Obtain owner approval for production migration and public sharing policy.

## 17. Open decisions and assumptions

This plan is based on the proposed Support Hub architecture, not an inspection of the current repository. Exact frontend framework, schema, existing document storage, authentication, available OTP providers, PDF renderer, licensing, retention, branding assets and deployment capacity must be verified in Phase 0. Visual palette, performance targets, role names and endpoint paths are proposed defaults, not approved requirements. Prefer existing compatible components and document any changes. Formal acceptance/signature legal requirements and mandatory project closure gates require business approval.

## 18. Starting instruction for Codex

Read this entire specification and repository instructions. Begin with Phase 0 only: inspect the existing Documentation module and related infrastructure, produce the discovery and design deliverables, and identify compatibility risks. Then implement phases sequentially using existing conventions and feature flags. Treat the UI specification as a mandatory acceptance contract. Do not replace the application shell, invent parallel authentication, delete legacy data, or deploy to production. Keep a persistent implementation checklist with evidence, blockers and deviations. Prioritize a complete, polished author-to-client workflow over disconnected placeholder screens.
