# UI and UX engineering

Use existing MUI and i18n components. Validate keyboard focus, empty and error states, RTL alignment and confirmation behavior on tickets and operations. Preserve role-dependent buttons and visible status. Scope changes to affected workflows without replacing the design system.

| Control | Current assessment | Evidence |
| --- | --- | --- |
| CTL-19A | PARTIALLY_IMPLEMENTED · MUI and language providers are shared. Some ticket approval actions use different dialog mechanisms. Check Arabic and English focus, keyboard use and workflow feedback. Adopt shared patterns around changed screens without a redesign. | [frontend/src/main.tsx:11](../../../frontend/src/main.tsx#L11) [frontend/src/pages/TicketsPage.tsx:7202](../../../frontend/src/pages/TicketsPage.tsx#L7202) |

Backlog: [ENG-08](30_IMPLEMENTATION_BACKLOG.md#eng-08), [ENG-09](30_IMPLEMENTATION_BACKLOG.md#eng-09).
