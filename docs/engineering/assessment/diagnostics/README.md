# Assessment diagnostics

These scripts were prepared only. They have not been executed against any database or host.

- **SQL Server** · Use a DBA-approved connection to an approved staging database. Run only with read-only metadata permissions and the necessary DMV visibility. No write permissions are needed for this script. If a statement is denied, record that section as unavailable. Capture aggregate results only and avoid exporting SQL text, plans with literals, or business rows. Gather two snapshots over an agreed window and compute deltas since SQL Server may accumulate counters since startup.
- **Static consistency** · Run the PowerShell script in the repository to read the declared application snapshot and print file hashes and revision. It accesses no runtime host and starts no services.
- **Browser baseline** · In approved staging, use synthetic accounts and browser performance tooling. Capture cold and warm ticket list, dashboard and portal-hours navigation. Record request counts, size, timings, cache evidence and Web Vitals. Redact query values, cookies, Authorization and shared URLs before saving artifacts.
- **IIS baseline** · Use existing aggregate logs to collect route status and duration. Compute latency percentiles grouped by safe route template. Confirm worker count, application pool recycling and reverse-proxy timeout with the host operator. Keep raw query strings and account data out of the report.

See [runtime verification](../28_RUNTIME_VERIFICATION_PLAN.md) and [performance budget](../24_PERFORMANCE_OPTIMIZATION_STRATEGY.md).
