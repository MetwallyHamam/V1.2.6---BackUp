import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client";

export function useTicketGridRefresh({
  userId, enabled, paused, fetching, reload,
}: {
  userId?: number;
  enabled: boolean;
  paused: boolean;
  fetching: boolean;
  reload: () => Promise<{ isSuccess: boolean }>;
}) {
  const [visible, setVisible] = useState(() => document.visibilityState === "visible");
  const { data: live } = useQuery<boolean>({
    queryKey: ["ticket-grid-realtime", userId],
    enabled: false,
    initialData: false,
  });
  const { data: revision } = useQuery({
    queryKey: ["ticket-grid-revision", userId],
    queryFn: async ({ signal }) => {
      const { data } = await api.get<{ revision: string }>(
        "/notifications/ticket-grid-revision",
        { signal, suppressErrorNotification: true } as Parameters<typeof api.get>[1],
      );
      return typeof data?.revision === "string" ? data.revision : null;
    },
    enabled: enabled && visible && Boolean(userId) && !live,
    refetchInterval: 45_000,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    retry: false,
  });
  const [applied, setApplied] = useState<string>();
  const lastAttempt = useRef<{ revision?: string | null; time: number }>({ time: 0 });
  useEffect(() => {
    const update = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  useEffect(() => {
    if (revision) setApplied((current) => current ?? revision);
  }, [revision]);
  const pending = Boolean(enabled && revision && applied && revision !== applied);
  const refresh = useCallback(async () => {
    lastAttempt.current = { revision, time: Date.now() };
    if ((await reload()).isSuccess && revision) setApplied(revision);
  }, [reload, revision]);

  useEffect(() => {
    if (!pending || !visible || paused || fetching || lastAttempt.current.revision === revision) return;
    const delay = Math.max(1500, lastAttempt.current.time + 15_000 - Date.now());
    const timer = window.setTimeout(() => {
      if (!document.querySelector('[role="dialog"][aria-modal="true"], [role="menu"]')) void refresh();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [pending, visible, paused, fetching, revision, refresh]);

  return { pending, refresh };
}
