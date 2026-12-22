import { ticketPendingResponsibility } from "../utils/ticketActionAvailability";
import { describe, expect, it } from "vitest";

import { showsResolutionWorkspace } from "../pages/TicketDetailPage";
import {
  defaultResolutionRootCause,
  defaultResolutionService,
  resolutionSelection,
} from "../utils/resolutionDefaults";

it.each([
  ["PENDING_INTERNAL", "MILLENSYS"],
  ["PENDING_VENDOR", "MILLENSYS"],
  ["PENDING_CLIENT", "CUSTOMER"],
  ["IN_PROGRESS", null],
] as const)("derives waiting responsibility from %s", (status, responsibility) => {
  expect(ticketPendingResponsibility(status)).toBe(responsibility);
});

describe("ticket resolution workspace visibility", () => {
  it("always shows the complete workspace for an explicit close", () => {
    expect(showsResolutionWorkspace("CLOSED", true)).toBe(true);
    expect(showsResolutionWorkspace("CLOSED", false)).toBe(true);
  });

  it("shows it at resolve when requirements are collected during resolution", () => {
    expect(showsResolutionWorkspace("RESOLVED", false)).toBe(true);
    expect(showsResolutionWorkspace("RESOLVED", true)).toBe(false);
    expect(showsResolutionWorkspace("RESOLVED", true, true)).toBe(true);
  });

  it("does not show it for unrelated transitions", () => {
    expect(showsResolutionWorkspace("IN_PROGRESS", true)).toBe(false);
  });
});


describe("ticket resolution defaults", () => {
  const supportActivity = { id: 10, code: "SUPPORT_ACTIVITY", name: "Support Activity" };
  const other = { id: 20, code: "OTHER", name: "Other" };

  it("prefers Support Activity over another configured service", () => {
    const configured = { id: 1, name: "Consulting", is_default_resolution_service: true };
    expect(resolutionSelection(null, [], defaultResolutionService([configured, supportActivity]))).toEqual([10]);
  });

  it("uses only an active configured root cause, with no automatic Other fallback", () => {
    const cause = { id: 21, name: "Network", is_default: true };
    expect(defaultResolutionRootCause([other])).toBeUndefined();
    expect(defaultResolutionRootCause([{ ...cause, is_active: false }])).toBeUndefined();
    expect(resolutionSelection(null, [], defaultResolutionRootCause([other, cause]))).toEqual([21]);
  });

  it("preserves saved selections and explicit edits, including clearing a field", () => {
    expect(resolutionSelection(null, [3], supportActivity)).toEqual([3]);
    expect(resolutionSelection([4], [3], other)).toEqual([4]);
    expect(resolutionSelection([], [3], other)).toEqual([]);
  });

  it("leaves the field empty when the option is unavailable", () => {
    expect(resolutionSelection(null, [], defaultResolutionRootCause())).toEqual([]);
  });
});
