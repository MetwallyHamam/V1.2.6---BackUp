# MIHUB engineering audit

Discovery-only assessment of the source snapshot. Findings and coverage depth are tracked separately. This package records an initial evidence batch and the remaining detailed module review. The audit did not run migrations, install dependencies, access production, or edit application files. A subsequent calendar styling request is a separate change and falls outside this snapshot.

## Documents

- [Executive summary](01_EXECUTIVE_SUMMARY.md)
- [System inventory](02_SYSTEM_INVENTORY.md)
- [Current architecture](03_CURRENT_ARCHITECTURE.md)
- [Module dependency map](04_MODULE_DEPENDENCY_MAP.md)
- [Code quality assessment](05_CODE_QUALITY_ASSESSMENT.md)
- [Database assessment](06_DATABASE_ASSESSMENT.md)
- [Backend assessment](07_BACKEND_ASSESSMENT.md)
- [Frontend assessment](08_FRONTEND_ASSESSMENT.md)
- [Security assessment](09_SECURITY_ASSESSMENT.md)
- [Performance assessment](10_PERFORMANCE_ASSESSMENT.md)
- [Business logic assessment](11_BUSINESS_LOGIC_ASSESSMENT.md)
- [Duplication and dead code](12_DUPLICATION_AND_DEAD_CODE.md)
- [Testing and regression gaps](13_TESTING_AND_REGRESSION_GAPS.md)
- [Deployment and operations](14_DEPLOYMENT_AND_OPERATIONS.md)
- [Technical debt register](15_TECHNICAL_DEBT_REGISTER.md)
- [Refactoring decision register](16_REFACTORING_DECISION_REGISTER.md)
- [Target architecture](17_TARGET_ARCHITECTURE.md)
- [Prioritized refactoring roadmap](18_PRIORITIZED_REFACTORING_ROADMAP.md)
- [Implementation tracker](19_IMPLEMENTATION_TRACKER.md)
- [Regression test plan](20_REGRESSION_TEST_PLAN.md)
- [Engineering standards proposal](21_ENGINEERING_STANDARDS_PROPOSAL.md)
- [Audit coverage report](22_AUDIT_COVERAGE_REPORT.md)

## Data

- [Structured findings](findings.json)
- [Structural source inventory](source-inventory.json)
- [Inventory generation procedure](build-inventory.py)
- [Findings generation procedure](build-findings.py)
