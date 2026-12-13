import { describe, expect, it } from "vitest";
import { dashboardCardDrilldownFilters } from "../pages/DashboardPage";

describe("dashboard card drill-down mappings", () => {
  const status_code = "NEW,TRIAGED,ASSIGNED,IN_PROGRESS,PENDING_CLIENT,PENDING_INTERNAL,PENDING_VENDOR,REOPENED";
  it.each([
    ["total_open", { status_code }],
    ["my_open", { assigned_user_id: "17", status_code }],
    ["unassigned", { strictly_unassigned_only: "true", status_code }],
    ["critical", { priority: "P1", status_code }],
    ["breached", { breached_only: "true" }],
    ["due_soon", { due_soon: "true" }],
    ["shift_handovers", { shift_handover_only: "true" }],
  ] as const)("maps %s to its matching ticket filters", (key, expected) => {
    expect(dashboardCardDrilldownFilters(key, 17)).toEqual(expected);
  });
});
