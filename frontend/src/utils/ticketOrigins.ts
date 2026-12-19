export const manualTicketOrigins = ["CALL_CENTER", "PHONE", "CHAT", "EMAIL", "MONITORING"] as const;
export const portalTicketOrigin = "CLIENT_PORTAL";
export const defaultTicketOrigin = manualTicketOrigins[0];

export function originForCopiedTicket(source: string | undefined) {
  return manualTicketOrigins.find((origin) => origin === source) ?? defaultTicketOrigin;
}
