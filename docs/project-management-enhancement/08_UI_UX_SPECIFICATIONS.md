# UI/UX specifications

## Information architecture

Keep global navigation compact: Projects, My Work, Approvals, Analytics, and Configuration (authorized users). Place planning, delivery, governance, quality/release, transition and financial capabilities inside Project 360 tabs.

## Project 360 shell

- Persistent context header: project number/name, lifecycle, health, customer/scope summary, PM and next critical action.
- Overview: status narrative, dimension progress, commitments, milestones, attention items and recent activity.
- Tabs: Plan; Delivery; Governance; Quality & Release; Transition; Financials; Activity.
- Scope switcher for multi-site/product delivery; clearly label aggregate vs selected scope.
- Server-provided allowed actions with reason when unavailable.

## Interaction standards

- Lists provide search, filters, sort, pagination, saved views where valuable and accessible exports.
- Forms use inline validation, unsaved-change protection and a review step for consequential commands.
- Destructive/irreversible actions require clear confirmation and consequence text.
- Loading uses stable skeletons; empty states explain how to proceed; errors preserve input and include a correlation reference when available.
- Status never relies on color alone. Dates show timezone and distinguish planned/forecast/actual.
- Mobile prioritizes overview/actions; dense Gantt/capacity surfaces provide a usable summarized alternative.
- Keyboard navigation, focus restoration, labels, contrast and RTL are release criteria.

## Design-system reuse

Reuse MUI theme, `PageContextHeader`, `DataListToolbar`, feedback/error conventions, semantic navigation and existing responsive/translation patterns. Do not ship placeholder buttons or mock data.

## Primary journeys

1. Request → approval → conversion.
2. Wizard draft → contractual validation → baseline.
3. Intake → partial acceptance/alternative date → allocation.
4. Readiness → execution → deliverable/UAT acceptance.
5. Scope deployment → hypercare → conditional handover → closure.

Each journey must expose current owner, prerequisite, next action and audit/history without requiring unrelated-module searches.
