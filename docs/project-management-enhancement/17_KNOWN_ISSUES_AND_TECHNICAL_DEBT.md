# Known issues and technical debt

| ID | Severity | Issue | Proposed treatment |
|---|---|---|---|
| TD-001 | High | UAT/deployment primary records lack authoritative project delivery-scope parentage | E-01/E-12 additive links and reconciliation |
| TD-002 | High | Deployment may proceed without linked UAT under current behavior | Resolve D-007; configurable backend gate |
| TD-003 | High | Capacity uses member count × 40 hours and ignores real availability | E-07; label existing output nominal |
| TD-004 | Medium | Forecast changes with visible window and rounds distributed effort | Define time-phasing algorithm/tests in E-07 |
| TD-005 | Medium | Collaboration completion lacks requester rejection/rework loop | E-09 lifecycle extension |
| TD-006 | Medium | Formal and legacy handover families overlap | Usage inventory, D-008, compatibility adapter |
| TD-007 | Medium | Seeded reviewer grants may exceed intended review-only authority | Effective-grant and distinct-user tests |
| TD-008 | Medium | Post-acceptance team assignment requires signed-in verification | Phase 1 runtime walkthrough |
| TD-009 | Medium | Static source inspection cannot establish production behavior/data quality | Production-like read-only inventory/rehearsal |
| TD-010 | Medium | Project domain is concentrated in large route/model modules | Refactor by application service only alongside features, preserving APIs |
| TD-011 | Medium | Version numbers in package metadata may lag release documentation | Establish release source-of-truth; no Phase 0 edit |
| TD-012 | Low | Many generated build/rehearsal artifacts increase repository noise | Separate artifact retention policy; no destructive cleanup without approval |

Debt is prioritized when it affects data integrity, authorization, gate safety or delivery predictability; cosmetic refactors do not lead the roadmap.
