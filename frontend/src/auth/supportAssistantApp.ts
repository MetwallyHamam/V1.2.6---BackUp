export const supportAssistantAppPath = "/support-assistant-app";

export function isSupportAssistantAppPath(pathname: string) {
  const path = pathname.toLowerCase();
  return path === supportAssistantAppPath || path.startsWith(`${supportAssistantAppPath}/`);
}

export function isSupportAssistantWindow(name: string) {
  return name === "support-assistant";
}

/** Legacy installed shortcuts used the embedded workspace URL. */
export function isLegacyAssistantPath(pathname: string) {
  return pathname.toLowerCase().replace(/\/$/, "") === "/support-workspace";
}

export function isStandaloneAppWindow() {
  return Boolean(window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone);
}

export function initializeAppWindow(pathname: string) {
  if (isSupportAssistantAppPath(pathname) ||
    (isStandaloneAppWindow() && (pathname === "/" || isLegacyAssistantPath(pathname)))) {
    window.name = "support-assistant";
  } else if (isStandaloneAppWindow() && !window.name) {
    window.name = "support-hub";
  }
}

export function assistantLoginContext(pathname: string, windowName: string, fromPath?: string, savedPath?: string | null) {
  return isSupportAssistantAppPath(pathname) || isSupportAssistantWindow(windowName) ||
    Boolean(fromPath && isSupportAssistantAppPath(fromPath)) ||
    Boolean(!fromPath && savedPath && isSupportAssistantAppPath(savedPath.split(/[?#]/)[0]));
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
  return isSupportAssistantAppPath(pathname)
    ? "manifest.webmanifest"
    : "mihub.webmanifest";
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

/** Keep the browser tab and installed app identity aligned with the active route. */
export function updateNavigationAppMetadata(pathname: string, base = import.meta.env.BASE_URL) {
  const manifest = navigationManifest(pathname);
  const assistant = manifest === "manifest.webmanifest";
  document.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.setAttribute("href", `${base}${manifest}`);
  document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.setAttribute("href", `${base}${assistant ? "support-assistant-icon-32.png" : "mihub-brand-icon-32.png"}`);
  document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')?.setAttribute("href", `${base}${assistant ? "support-assistant-icon-180.png" : "mihub-brand-icon-180.png"}`);
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", assistant ? "#075e73" : "#1565c0");
  document.title = assistant ? "MIHUB Support Assistant" : "MIHUB";
}
