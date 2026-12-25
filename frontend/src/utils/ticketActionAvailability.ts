export function ticketPendingResponsibility(status: string): "CUSTOMER" | "MILLENSYS" | null {
  switch (status) {
    case "PENDING_CLIENT":
      return "CUSTOMER";
    case "PENDING_INTERNAL":
    case "PENDING_VENDOR":
      return "MILLENSYS";
    default:
      return null;
  }
}

export type TicketActionSnapshot = {
  escalation_parent_ticket_id?: number | null;
  entitlement_status?: string | null;
  entitlement_approval_rejected?: boolean;
};

export function ticketActionBlocked(ticket?: TicketActionSnapshot | null) {
  return ticket?.entitlement_approval_rejected === true ||
    ticket?.entitlement_status === "APPROVAL_REJECTED" ||
    ticket?.entitlement_status === "PENDING_APPROVAL";
}

export function childTicketUnavailableKey(
  ticket: TicketActionSnapshot | null | undefined,
  statusCode: string | undefined,
  hasPermission: (permission: string) => boolean,
  deleted = false,
) {
  if (!hasPermission("ticket.escalate") && !hasPermission("support_assistant.call_center.access")) {
    return "ticketsList.childTicketRequiresPermission";
  }
  if (deleted || ticket?.escalation_parent_ticket_id || statusCode === "CLOSED" || statusCode === "CANCELLED") {
    return "ticketsList.childTicketRequiresOpenParent";
  }
  if (ticketActionBlocked(ticket)) return "ticketsList.childTicketRequiresApproval";
}

export function ticketWorkflowAction(hasPermission: (permission: string) => boolean) {
  if (hasPermission("ticket.change.status") || hasPermission("ticket.start.progress")) return "status";
}

export type TicketStatusAssignment = {
  assigned_user_id?: number | null;
  is_shared_assignment?: boolean;
};

export function canEditTicketResolution(
  ticket: TicketActionSnapshot & TicketStatusAssignment & { archived_at?: string | null },
  statusCode: string | undefined,
  userId: number | undefined,
  hasPermission: (permission: string) => boolean,
) {
  return userId != null && hasPermission("ticket.resolution.edit") &&
    ticket.assigned_user_id === userId && !ticket.archived_at && !ticketActionBlocked(ticket) &&
    ["RESOLVED", "CLIENT_CONFIRMATION", "CLOSED"].includes(statusCode ?? "");
}

export function canChangeTicketStatus(
  ticket: TicketStatusAssignment | null | undefined,
  userId: number | undefined,
  hasPermission: (permission: string) => boolean,
  targetCode?: string,
) {
  if (!ticket || userId == null) return false;
  if (ticket.assigned_user_id === userId) {
    if (!targetCode) return Boolean(ticketWorkflowAction(hasPermission));
    return hasPermission(targetCode === "IN_PROGRESS" ? "ticket.start.progress" : "ticket.change.status");
  }
  return (
    (!targetCode || targetCode === "IN_PROGRESS") &&
    ticket.assigned_user_id != null &&
    ticket.is_shared_assignment === true &&
    hasPermission("ticket.assign.self") &&
    hasPermission("ticket.start.progress")
  );
}
