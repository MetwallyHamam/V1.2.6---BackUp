import { describe, expect, it } from "vitest";

import {
  dateSelectionFromFilters,
  escalationQueueFromFilters,
  filtersForEscalationTransition,
  filtersFromSearchParams,
  withEscalationQueue,
} from "../pages/TicketsPage";

describe("ticket widget drill-down filters", () => {
  it("opens Escalations on Sent and preserves explicit queue links", () => {
    expect(escalationQueueFromFilters(filtersFromSearchParams(new URLSearchParams("tab=escalations")))).toBe("sent");
    expect(escalationQueueFromFilters({ department_requests_only: "true" })).toBe("received");
    expect(escalationQueueFromFilters({ department_requests_only: "true", routing_status: "RETURNED" })).toBe("returned");
  });

  it("replaces queue filters without changing the period or customer scope", () => {
    const sent = withEscalationQueue({ client_id: "17", created_from: "2026-12-01", routing_status: "RETURNED" }, "sent");
    expect(sent).toMatchObject({ client_id: "17", created_from: "2026-12-01", escalations_sent_only: "true", routing_status: "" });
    expect(withEscalationQueue(sent, "received")).toMatchObject({
      client_id: "17", created_from: "2026-12-01", escalations_sent_only: "",
      department_requests_only: "true", routing_status: "NEW,IN_PROGRESS",
    });
  });

  it("clears Support Now filters when entering Escalations and restores Today's tickets on exit", () => {
    const filters = filtersForEscalationTransition("escalations");
    expect(Object.entries(filters).filter(([, value]) => value)).toEqual([["escalations_sent_only", "true"]]);
    expect(dateSelectionFromFilters(filters).datePreset).toBe("all");
    const supportNow = filtersForEscalationTransition("all");
    expect(supportNow.escalations_sent_only).toBe("");
    expect(dateSelectionFromFilters(supportNow).datePreset).toBe("today");
  });
  it("preserves the caller filter used by Show contact tickets", () => {
    const filters = filtersFromSearchParams(
      new URLSearchParams("requester_contact_id=42"),
    );

    expect(filters.requester_contact_id).toBe("42");
    expect(filters.created_from).toBe("");
    expect(filters.created_to).toBe("");
  });

  it("replaces unspecified filters instead of retaining the previous view", () => {
    const filters = filtersFromSearchParams(
      new URLSearchParams("priority=P1&open_only=true"),
    );

    expect(filters.priority).toBe("P1");
    expect(filters.open_only).toBe("true");
    expect(filters.client_id).toBe("");
    expect(filters.assigned_user_id).toBe("");
    expect(filters.created_from).toBe("");
    expect(filters.created_to).toBe("");
  });

  it("recognizes an explicit widget date range as a custom period", () => {
    const filters = filtersFromSearchParams(
      new URLSearchParams("created_from=2026-09-01&created_to=2026-09-12"),
    );

    expect(dateSelectionFromFilters(filters)).toEqual({
      dateType: "created",
      datePreset: "custom",
    });
  });
});
