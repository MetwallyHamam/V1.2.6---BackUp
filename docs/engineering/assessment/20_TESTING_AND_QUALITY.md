# Testing and quality

Extend current quality checks with synthetic isolation tests, interrupted jobs, replay-safe mutations, SQL Server upgrade/restore and user-visible accounting. Existing test declarations are evidence of coverage mechanisms. Current run outcomes were not checked in this assessment.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-20A | PARTIALLY_IMPLEMENTED · CI declares Ruff, mypy, pytest, Vitest and SQL Server smoke checks. Target tenant boundaries, job recovery, migration rehearsal, and Windows/IIS smoke evidence. Current CI status is unverified. | [.github/workflows/ci.yml:19](../../../.github/workflows/ci.yml#L19) [.github/workflows/ci.yml:93](../../../.github/workflows/ci.yml#L93) [.github/workflows/ci.yml:70](../../../.github/workflows/ci.yml#L70) |

Backlog: [ENG-02](30_IMPLEMENTATION_BACKLOG.md#eng-02), [ENG-03](30_IMPLEMENTATION_BACKLOG.md#eng-03), [ENG-05](30_IMPLEMENTATION_BACKLOG.md#eng-05), [ENG-09](30_IMPLEMENTATION_BACKLOG.md#eng-09).
