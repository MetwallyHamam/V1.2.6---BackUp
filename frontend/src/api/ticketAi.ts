import { queryOptions } from "@tanstack/react-query";
import { api } from "./client";

export const ticketAiStatus = queryOptions({
  queryKey: ["ticket-ai-status"],
  queryFn: async ({ signal }) =>
    (await api.get<{ enabled: boolean }>("/tickets/ai/status", { signal })).data,
});
