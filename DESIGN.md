# Support Hub Project Management design

## Product direction

**Visual thesis.** A quiet, neutral operations workspace where one confident accent marks the active view and status colors carry meaning.

**Content plan.** Start with location, title, and the primary action. Follow with the view switcher and filters, then the actual work. Show selected records in an inspector and route decisions through the existing project workflow. Dashboards start with the question and evidence, then list records that can be acted on.

**Interaction thesis.** The sidebar collapses to recognizable icons on desktop and opens on demand on smaller screens. Active views and hover states use short color transitions. Inspectors preserve the underlying view. Sticky actions stay available during long forms. Respect reduced-motion preferences.

Design references: Linear for compact work surfaces, Asana for scannable ownership and due dates, ClickUp for view switching and record inspectors, Notion for quiet hierarchy, and Vercel for restrained typography and neutral surfaces. Support Hub uses its own palette and workflow vocabulary.

## Audit

Baseline: signed-in appearance simulated with synthetic project records in Playwright with API interception. Captured 1440px desktop, 1024px tablet in dark mode, and 390px mobile. Production data was outside the fixture.

| Finding | Design response |
| --- | --- |
| Sidebar, header menus, and a horizontal module bar repeated most navigation. | A dedicated Project Management sidebar handles module navigation. Page tabs switch the current data view. Individual project views stay grouped in the project. |
| Large rounded, tinted header panels consumed the first viewport. | Use plain page headings, one action slot, and smaller gaps. Reserve surfaces for interaction and comparison. |
| Boards spent space on empty lanes and repeated status in every card. | Preserve stage order, show populated lanes first in filtered views, and retain horizontal scrolling within the board. |
| A wide Portfolio table clipped key columns on phones. | Use a readable stacked list on small screens and a real table at wider widths. Schedule tables that need a time axis scroll within their own region. |
| Analytics showed dates and scope filters before any evidence. | Keep dates visible, place the view bar first, and make advanced scope an expandable control. Use a shared KPI strip and answer questions with charts and linked rows. |
| Dialog presentation and focus feedback varied by page. | Style modal and drawer surfaces consistently, keep the wizard’s step and actions visible, and give keyboard focus an explicit ring. |
| Automated baseline flagged list semantics, label mismatches, and a dark contrast issue. | Use semantic navigation groups, align accessible names with visible labels, and verify both modes with axe and keyboard checks. |

## Design tokens

`frontend/src/theme/projectDesign.css` is the implementation source for the Project Management theme. Token names are semantic and shared across pages. Mode follows the existing account preference, including System mode. Existing personal theme presets remain available in other areas.

| Role | Light | Dark |
| --- | --- | --- |
| Canvas | `#f6f7fa` | `#11141b` |
| Surface | `#ffffff` | `#191e29` |
| Navigation | `#f9faff` | `#151924` |
| Primary text | `#192338` | `#f0f3fa` |
| Secondary text | `#4c5b73` | `#b6bfd2` |
| Action / focus | `#3455c5` | `#a8baff` |
| Divider | `#dde3ee` | `#343e53` |

- Use a 4 px spacing scale. Typical control gaps are 8–12 px, panel padding 16–24 px, and page spacing 16–24 px. Control corners use 8 px, panels 12 px.
- Use the existing font stack, with compact page headings of 24–30 px, section headings of 16–18 px, and 13–14 px body text. Maintain readable line height and avoid all-caps for long values.
- Keep surfaces flat. Use elevation only where a layer overlaps, such as a menu, modal, or detail drawer.
- Action colors identify selection and focus. Critical, warning, and success states also have text labels. Charts include visible values or a text summary.

## Screen patterns

| Area | Primary view | Details and actions |
| --- | --- | --- |
| Workspace and My Work | Priorities, assigned work, and draft queues | Board or list, actionable project links, draft resume |
| Portfolio | List, Board, Backlog, Calendar, and Product Timeline | Shared filter row, schedule links, responsive project inspector |
| Project detail | One project view bar and a persistent project header | Overview, Work Packages, Schedule, Revisions, Risks and Changes, Intake, Implementation, Collaboration, and Handover |
| Templates | Searchable library with versions beside it | Existing editing and reuse workflow |
| Analytics | Work and effort, schedule KPIs, and exceptions | Date controls, optional scope, charts, selected projects, and drilldown |
| Project setup | Focused guided form | Consistent step context, stable footer, existing save and publish actions |

## Accessibility and delivery checks

- Use real links for routes and tabs for switching a view in place. Provide a skip link, visible focus, and accessible names for icon-only controls. Sidebar collapse and mobile drawer must be usable by keyboard.
- Keep hit targets at least 24 CSS px and prefer 40–44 px for primary controls. Provide a labeled scroll region for wide grids and boards. Verify at 390px and 1024px as well as desktop.
- Label loading, empty, and retry states by the data they affect. Keep permission errors distinct from empty data. Preserve existing session notices and mutations.
- Check representative rendered screens in both themes with Playwright and axe. Automated checks complement manual keyboard, screen-reader, zoom, and role testing. They do not certify WCAG 2.2 conformance on their own.
- Project management is the rollout boundary. Reuse the token and layout patterns when other Support Hub modules are redesigned, and preserve their current routing and permissions.
