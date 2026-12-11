export const supportAssistantAppPath = "/support-assistant-app";

export function isSupportAssistantAppPath(pathname: string) {
  return pathname === supportAssistantAppPath || pathname.startsWith(`${supportAssistantAppPath}/`);
}

export function supportAssistantReturnPath(path: string | undefined) {
  return path?.split("?")[0] === supportAssistantAppPath ? path : supportAssistantAppPath;
}
