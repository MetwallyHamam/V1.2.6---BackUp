# Architecture and technical debt

Retain the modular API and browser deployment model. Evolve high-impact paths through existing interfaces and small verified changes. Prioritize boundaries around tickets, SLA, reporting and maintenance before extracting anything. The dependency graph records imports, not mandatory service split points.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-16A | PARTIALLY_IMPLEMENTED · Domain routers and shared services are established, with some large transaction handlers and views. Extract bounded tested code only after a delivery or reliability problem is demonstrated. Retain current process boundaries. | [backend/app/main.py:372](../../../backend/app/main.py#L372) [frontend/src/pages/TicketsPage.tsx:876](../../../frontend/src/pages/TicketsPage.tsx#L876) |

Backlog: [ENG-03](30_IMPLEMENTATION_BACKLOG.md#eng-03), [ENG-08](30_IMPLEMENTATION_BACKLOG.md#eng-08), [ENG-09](30_IMPLEMENTATION_BACKLOG.md#eng-09).
