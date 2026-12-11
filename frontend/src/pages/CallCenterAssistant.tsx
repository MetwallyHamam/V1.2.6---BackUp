import { Add, OpenInNew } from "@mui/icons-material";
import { Alert, Button, CircularProgress, List, ListItemButton, ListItemText, Paper, Stack, Tab, Tabs, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { supportAssistantAppPath } from "../auth/supportAssistantApp";
import { QuickActions } from "../components/QuickActions";
import { PreTicketsPage, type IntakeView } from "./PreTicketsPage";

type AssistantView = IntakeView | "recent";
type IntakeTicket = { id: number; ticket_number: string; subject: string; status_name?: string; status_code: string };

function RecentIntakeTickets({ userId, returnTo, ticketsPath }: { userId: number; returnTo: string; ticketsPath: string }) {
  const { t } = useTranslation();
  const tickets = useQuery({
    queryKey: ["call-center-assistant", "recent-tickets", userId],
    queryFn: async () => (await api.get<IntakeTicket[]>("/tickets", {
      params: { created_by_user_id: String(userId), limit: 20 },
    })).data,
    staleTime: 0,
  });
  if (tickets.isLoading) return <CircularProgress aria-label={t("common.loading")} />;
  if (tickets.isError) return <Alert severity="error">{t("supportWorkspace.callCenterTicketsError")}</Alert>;
  if (!tickets.data?.length) return <Typography>{t("supportWorkspace.callCenterNoTickets")}</Typography>;

  return (
    <Paper variant="outlined">
      <List disablePadding>
        {tickets.data.map((ticket) => (
          <ListItemButton key={ticket.id} component={Link} to={`${ticketsPath}/${ticket.id}`} state={{ returnTo }}>
            <ListItemText primary={ticket.subject} secondary={`${ticket.ticket_number} · ${ticket.status_name ?? ticket.status_code}`} />
          </ListItemButton>
        ))}
      </List>
    </Paper>
  );
}

export function CallCenterAssistant({ tabsOnly = false }: { tabsOnly?: boolean }) {
  const { hasPermission, user } = useAuth();
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const selected = searchParams.get("cc_view") ?? "queue";
  const ticketsPath = tabsOnly ? `${supportAssistantAppPath}/tickets` : "/tickets";
  const views = [
    { id: "queue", label: "preTickets.queue", allowed: hasPermission("support_assistant.call_center.pre_ticket_queue.view") && hasPermission("ticket.pre_ticket.queue.view") },
    { id: "recent", label: "supportWorkspace.callCenterRecentTickets", allowed: Boolean(user) && hasPermission("support_assistant.call_center.created_tickets.view") && hasPermission("ticket.view.own") },
    { id: "mine", label: "preTickets.myTickets", allowed: hasPermission("support_assistant.call_center.own_pre_tickets.view") && hasPermission("ticket.pre_ticket.view.own") },
    { id: "create", label: "preTickets.new", allowed: hasPermission("support_assistant.call_center.create_pre_ticket.view") && hasPermission("ticket.pre_ticket.create") },
  ] as const;
  const available = views.filter((view) => view.allowed);
  const active = available.find((view) => view.id === selected) ?? available[0];

  return (
    <Stack spacing={2}>
      {!tabsOnly && <Stack direction={{ xs: "column", sm: "row" }} gap={1} alignItems={{ sm: "center" }}>
        <Typography variant="h5" component="h1" sx={{ flex: 1 }}>
          {t("supportWorkspace.callCenterTitle")}
        </Typography>
        {hasPermission("ticket.create") && (
          <Button component={Link} to="/tickets/create" state={{ returnTo: pathname }} startIcon={<Add />} variant="contained">
            {t("createTicket.create")}
          </Button>
        )}
        <Button href={`${import.meta.env.BASE_URL}support-assistant-app`} target="_blank"
          rel="noopener" startIcon={<OpenInNew />}>
          {t("supportWorkspace.openAssistantApp")}
        </Button>
      </Stack>}
      {active ? (
        <>
          <Tabs value={active.id} onChange={(_, value: AssistantView) => {
            const params = new URLSearchParams(searchParams);
            params.set("cc_view", value);
            setSearchParams(params, { replace: true });
          }}
            aria-label={t("supportWorkspace.callCenterTitle")} variant="scrollable">
            {available.map((view) => <Tab key={view.id} value={view.id} label={t(view.label)} />)}
          </Tabs>
          {active.id === "recent"
            ? user && <RecentIntakeTickets userId={user.id} returnTo={`${pathname}?cc_view=recent`} ticketsPath={ticketsPath} />
            : <PreTicketsPage intakeView={active.id} />}
        </>
      ) : <Alert severity="info">{t("supportWorkspace.callCenterNoTabs")}</Alert>}
      {!tabsOnly && <QuickActions intakeOnly />}
    </Stack>
  );
}
