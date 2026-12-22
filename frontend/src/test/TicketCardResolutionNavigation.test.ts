import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type PropsWithChildren } from "react";
import { describe, expect, it, vi } from "vitest";
import { api } from "../api/client";
import { canChangeTicketStatus } from "../utils/ticketActionAvailability";
import {
  ticketCardDropMode,
  ticketCardAllowsResolutionAttachments,
  ticketCardAllowsKnowledgeResolution,
  ticketCardNeedsStatusMove,
  ticketCardRequestStatus,
  ticketCardRequiresResolution,
  ticketCardTransitionMode,
  ticketNeedsApprovalAttention,
  useTicketWorkflowTransitions,
} from "../pages/TicketsPage";

describe("ticket context workflow requests", () => {
  it("limits status changes to the owner or claim-and-start from Support", () => {
    const permissions = new Set(["ticket.change.status", "ticket.start.progress", "ticket.assign.self"]);
    const hasPermission = (permission: string) => permissions.has(permission);
    expect(canChangeTicketStatus({ assigned_user_id: 41 }, 41, hasPermission, "PENDING_INTERNAL")).toBe(true);
    expect(canChangeTicketStatus({ assigned_user_id: 42 }, 41, hasPermission, "IN_PROGRESS")).toBe(false);
    expect(canChangeTicketStatus({ assigned_user_id: null, is_shared_assignment: true }, 41, hasPermission, "IN_PROGRESS")).toBe(false);

    const support = { assigned_user_id: 42, is_shared_assignment: true };
    expect(canChangeTicketStatus(support, 41, hasPermission, "IN_PROGRESS")).toBe(true);
    expect(canChangeTicketStatus(support, 41, hasPermission, "PENDING_INTERNAL")).toBe(false);
    permissions.delete("ticket.assign.self");
    expect(canChangeTicketStatus(support, 41, hasPermission, "IN_PROGRESS")).toBe(false);
  });

  function renderWorkflow(ticket?: { id: number; version: number }) {
    const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } });
    return renderHook(({ selected }) => useTicketWorkflowTransitions(selected), {
      initialProps: { selected: ticket },
      wrapper: ({ children }: PropsWithChildren) =>
        createElement(QueryClientProvider, { client }, children),
    });
  }

  it("fetches on opening the menu and reuses results until the ticket version changes", async () => {
    const get = vi.spyOn(api, "get").mockResolvedValue({ data: [{ id: 3, code: "IN_PROGRESS" }] });
    try {
      const view = renderWorkflow();
      expect(get).not.toHaveBeenCalled();
      view.rerender({ selected: { id: 12, version: 1 } });
      await waitFor(() => expect(view.result.current.isSuccess).toBe(true));
      expect(get).toHaveBeenCalledWith("/tickets/12/allowed-transitions", {
        signal: expect.any(AbortSignal),
      });
      view.rerender({ selected: undefined });
      view.rerender({ selected: { id: 12, version: 1 } });
      expect(get).toHaveBeenCalledTimes(1);
      view.rerender({ selected: { id: 12, version: 2 } });
      await waitFor(() => expect(view.result.current.isSuccess).toBe(true));
      expect(get).toHaveBeenCalledTimes(2);
    } finally {
      get.mockRestore();
    }
  });

  it("surfaces an API failure without retrying automatically", async () => {
    const get = vi.spyOn(api, "get").mockRejectedValue(new Error("Database busy"));
    try {
      const view = renderWorkflow({ id: 12, version: 1 });
      await waitFor(() => expect(view.result.current.isError).toBe(true));
      expect(get).toHaveBeenCalledTimes(1);
    } finally {
      get.mockRestore();
    }
  });
});

describe("ticket board assignment lane", () => {
  it("self-assigns an unassigned or shared ticket", () => {
    expect(
      ticketCardDropMode("ASSIGNED", {
        assigned_user_id: undefined,
        is_shared_assignment: true,
      }),
    ).toBe("self-assignment");
  });

  it("uses a direct transition when a dedicated engineer already exists", () => {
    expect(
      ticketCardDropMode("ASSIGNED", {
        assigned_user_id: 42,
        is_shared_assignment: false,
      }),
    ).toBe("direct");
  });

  it("reassigns a shared Support ticket even when its stored status is already assigned", () => {
    expect(
      ticketCardNeedsStatusMove("ASSIGNED", 2, {
        status_id: 2,
        is_shared_assignment: true,
      }),
    ).toBe(true);
    expect(
      ticketCardNeedsStatusMove("ASSIGNED", 2, {
        status_id: 2,
        is_shared_assignment: false,
      }),
    ).toBe(false);
  });
});

describe("ticket board approval handling", () => {
  it("opens approval attention for a ticket awaiting approval", () => {
    expect(
      ticketNeedsApprovalAttention({ entitlement_status: "PENDING_APPROVAL" }),
    ).toBe(true);
    expect(
      ticketNeedsApprovalAttention({ entitlement_status: "APPROVED" }),
    ).toBe(false);
  });
});

describe("ticket card resolution navigation", () => {
  it("keeps resolution inside the card-view status dialog", () => {
    expect(ticketCardTransitionMode("RESOLVED")).toBe("status-dialog");
  });

  it("keeps pending and close transitions in a card-view status dialog", () => {
    expect(ticketCardTransitionMode("PENDING_INTERNAL")).toBe("status-dialog");
    expect(ticketCardTransitionMode("PENDING_CLIENT")).toBe("status-dialog");
    expect(ticketCardTransitionMode("CLOSED")).toBe("status-dialog");
    expect(ticketCardTransitionMode("IN_PROGRESS")).toBe("direct");
  });

  it("offers resolution attachments for both resolve and close", () => {
    expect(ticketCardAllowsResolutionAttachments("RESOLVED")).toBe(true);
    expect(ticketCardAllowsResolutionAttachments("CLOSED")).toBe(true);
    expect(ticketCardAllowsResolutionAttachments("IN_PROGRESS")).toBe(false);
  });

  it("offers Knowledge Base resolution search only to authorized resolvers", () => {
    expect(ticketCardAllowsKnowledgeResolution("RESOLVED", true)).toBe(true);
    expect(ticketCardAllowsKnowledgeResolution("CLOSED", true)).toBe(true);
    expect(ticketCardAllowsKnowledgeResolution("RESOLVED", false)).toBe(false);
    expect(ticketCardAllowsKnowledgeResolution("IN_PROGRESS", true)).toBe(false);
  });

  it("resolves and closes an active ticket dropped into the closed lane", () => {
    expect(ticketCardRequiresResolution("CLOSED", "IN_PROGRESS")).toBe(true);
    expect(ticketCardRequestStatus("CLOSED", "IN_PROGRESS")).toBe("RESOLVED");
  });

  it("closes an already resolved ticket without resolving it again", () => {
    expect(ticketCardRequiresResolution("CLOSED", "RESOLVED")).toBe(false);
    expect(ticketCardRequestStatus("CLOSED", "RESOLVED")).toBe("CLOSED");
  });

  it("moves resolution requirements from resolve to close in deferred mode", () => {
    expect(ticketCardRequiresResolution("RESOLVED", "IN_PROGRESS", true)).toBe(
      false,
    );
    expect(ticketCardRequiresResolution("CLOSED", "RESOLVED", true)).toBe(true);
    expect(ticketCardRequiresResolution("RESOLVED", "ASSIGNED", true, true)).toBe(true);
    expect(
      ticketCardDropMode(
        "RESOLVED",
        { assigned_user_id: 42, is_shared_assignment: false },
        true,
      ),
    ).toBe("direct");
  });
});
