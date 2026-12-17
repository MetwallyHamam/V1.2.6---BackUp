# Priority findings and verification

No P0 incident or exploitable defect was confirmed by this read-only assessment. Potentially high-impact issues remain open for verification.

| Finding | Evidence level | Description | Action |
| --- | --- | --- | --- |
| F-01 | CONFIRMED_SOURCE_BEHAVIOR | Manual maintenance executes synchronously and uses a process-local execution lock. Scheduled execution separately acquires a SQL Server lock. Overlap and crash behavior need staging verification. | ENG-03 |
| F-02 | CONFIRMED_SOURCE_BEHAVIOR | The SQL Server engine can enable READ UNCOMMITTED and the source setting defaults to true. Live configuration and observed impact are unverified. | ENG-06 |
| F-03 | CONFIRMED_SOURCE_BEHAVIOR | Changing the attachment setting requires replacing IIS web.config. A working destination folder alone does not authorize configuration replacement. | ENG-04 |
| F-04 | UNVERIFIED_RISK | Scope in portal, shared link, export and attachment routes needs complete authorization mapping. No active vulnerability was established in this static assessment. | ENG-02 |
| F-05 | UNVERIFIED_RISK | Ticket, dashboard and client-hours bottlenecks have not been proven by production or staging measurements in this assessment. | ENG-01 |
| F-06 | UNVERIFIED_RISK | Build verification and SQL backup checks are source-evidenced. End-to-end restore readiness and effective configuration drift require further evidence. | ENG-05 |

[Source evidence and detailed findings](engineering_findings.json).
