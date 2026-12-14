export const supportAssistantAppPath = "/support-assistant-app";

export function isSupportAssistantAppPath(pathname: string) {
  return pathname === supportAssistantAppPath || pathname.startsWith(`${supportAssistantAppPath}/`);
}

export function supportAssistantReturnPath(path: string | undefined) {
  return path?.split("?")[0] === supportAssistantAppPath ? path : supportAssistantAppPath;
}

export function configuredCallCenterLanding(
  user: { user_type?: string; default_page?: string; permissions?: readonly string[] },
  assistant = false,
) {
  if (user.user_type !== "EMPLOYEE" || user.default_page !== "ticket-create" ||
    !user.permissions?.includes("support_assistant.call_center.access") ||
    !user.permissions.includes("ticket.create")) return null;

  return `${assistant ? supportAssistantAppPath : ""}/tickets/create`;
}
