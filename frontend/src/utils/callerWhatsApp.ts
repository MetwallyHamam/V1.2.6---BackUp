import { api } from "../api/client";

export async function openCallerWhatsApp(ticketId: number): Promise<string | null> {
  const popup = window.open("about:blank", "_blank");
  if (popup) popup.opener = null;
  try {
    const { data } = await api.get<{ url: string | null; whatsapp_username?: string }>(
      `/tickets/${ticketId}/whatsapp-contact`,
    );
    if (data.url) {
      if (popup) popup.location.href = data.url;
      else window.open(data.url, "_blank", "noopener,noreferrer");
      return null;
    }
    popup?.close();
    return data.whatsapp_username ?? null;
  } catch (error) {
    popup?.close();
    throw error;
  }
}
