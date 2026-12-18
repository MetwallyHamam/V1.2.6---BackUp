export const supportAssistantAppPath = "/support-assistant-app";

export function isSupportAssistantAppPath(pathname: string) {
  const path = pathname.toLowerCase();
  return path === supportAssistantAppPath || path.startsWith(`${supportAssistantAppPath}/`);
}

export function isSupportAssistantWindow(name: string) {
  return name === "support-assistant";
}

export function appReturnPath(path: string | null | undefined, base = import.meta.env.BASE_URL) {
  if (!path?.startsWith("/") || path.startsWith("//") || path.includes("\\")) return null;
  const prefix = base.replace(/\/$/, "");
  if (prefix && path.toLowerCase().startsWith(prefix.toLowerCase() + "/")) {
    const relative = path.slice(prefix.length);
    return relative.startsWith("//") ? null : relative;
  }
  return path;
}

export function navigationManifest(pathname: string) {
  return isSupportAssistantAppPath(pathname) || pathname.toLowerCase() === "/support-workspace"
    ? "manifest.webmanifest"
    : "supporthub.webmanifest";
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
