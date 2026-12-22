# Performance assessment

This assessment recorded no production benchmarks. The items below are load hypotheses.

| Workflow | Static signal | Measurements needed |
| --- | --- | --- |
| Client activity export | Full report materialized before XLSX/PDF/DOCX response. | Peak worker memory, SQL duration, bytes, concurrency and cancellation. |
| Calendar range | Shift and operation range payloads are processed per visible day. | Payload at typical and peak staffing, time to render and device responsiveness. |
| Ticket list | Ticket query construction and pagination share one router. | Query plans, p95, SQL logical reads and stable cursor behavior under concurrent writes. |
| Scheduled work | Background loops share application resources. | Queue delay and processing time during recycle and repeated delivery attempts. |

Agree SLOs with operations, obtain sanitized workloads, and collect repeatable baselines before caching, changing indexes or separating jobs. Cache keys must preserve tenant, subject, filter, role and locale when those inputs affect results. [MIH-002](15_TECHNICAL_DEBT_REGISTER.md#mih-002) [MIH-006](15_TECHNICAL_DEBT_REGISTER.md#mih-006) [MIH-012](15_TECHNICAL_DEBT_REGISTER.md#mih-012)
