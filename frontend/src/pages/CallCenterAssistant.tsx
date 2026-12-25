import { Add, MoreVert, OpenInNew } from "@mui/icons-material";
import { Alert, Button, CircularProgress, IconButton, List, ListItem, ListItemButton, ListItemText, Menu, MenuItem, Paper, TextField, Stack, Tab, Tabs, Typography } from "@mui/material";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { supportAssistantAppPath } from "../auth/supportAssistantApp";
import { canChangeTicketStatus, childTicketUnavailableKey, ticketActionBlocked, ticketWorkflowAction, type TicketActionSnapshot } from "../utils/ticketActionAvailability";
import { QuickActions } from "../components/QuickActions";
import { PreTicketsPage, type IntakeView } from "./PreTicketsPage";

type AssistantView = IntakeView | "recent";
type IntakeTicket = TicketActionSnapshot & { id: number; ticket_number: string; assigned_user_id?: number | null; is_shared_assignment?: boolean; subject: string; status_name?: string; status_code: string };

function RecentIntakeTickets({ userId, returnTo, ticketsPath }: { userId: number; returnTo: string; ticketsPath: string }) {
  const { t } = useTranslation();
  const { hasPermission } = useAuth();
  const navigate = useNavigate();
  const [menu, setMenu] = useState<{ ticket: IntakeTicket; top: number; left: number } | null>(null);
  const workflow = ticketWorkflowAction(hasPermission);
  const childReason = childTicketUnavailableKey(menu?.ticket, menu?.ticket.status_code, hasPermission);
  function openAction(action: string) {
    if (!menu) return;
    navigate(ticketsPath + "/" + menu.ticket.id + "?action=" + action, { state: { returnTo } });
    setMenu(null);
  }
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
          <ListItem key={ticket.id} disablePadding secondaryAction={
            <IconButton
              aria-label={t("ticketsList.ticketActions", { defaultValue: "Ticket actions" })}
              onClick={(event) => {
                const anchor = event.currentTarget.getBoundingClientRect();
                setMenu({ ticket, top: anchor.bottom, left: anchor.left });
              }}
            >
              <MoreVert />
            </IconButton>
          }>
            <ListItemButton
              component={Link} to={ticketsPath + "/" + ticket.id} state={{ returnTo }}
              onContextMenu={(event) => {
                event.preventDefault();
                setMenu({ ticket, top: event.clientY, left: event.clientX });
              }}
            >
              <ListItemText primary={ticket.subject} secondary={ticket.ticket_number + " · " + (ticket.status_name ?? ticket.status_code)} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
      <Menu
        open={Boolean(menu)}
        onClose={() => setMenu(null)}
        anchorReference="anchorPosition"
        anchorPosition={menu ? { top: menu.top, left: menu.left } : undefined}
      >
        {workflow && (
          <MenuItem disabled={ticketActionBlocked(menu?.ticket) || !canChangeTicketStatus(menu?.ticket, userId, hasPermission)} onClick={() => openAction(workflow)}>
            {t("ticketsList.workflowMenu")}
          </MenuItem>
        )}
        <MenuItem disabled={Boolean(childReason)} onClick={() => openAction("add-child")}>
          <Stack>
            <Typography component="span">{t("ticketsList.addChildTicket")}</Typography>
            {childReason && <Typography component="span" variant="caption">{t(childReason)}</Typography>}
          </Stack>
        </MenuItem>
      </Menu>
    </Paper>
  );
}

export function CallCenterAssistant({ tabsOnly = false }: { tabsOnly?: boolean }) {
  const { hasPermission, user } = useAuth();
  const { pathname, search } = useLocation();
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const storageKey = `mihub:call-center-default-tab:${user?.id}`;
  const [savedDefault, setSavedDefault] = useState(() => {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  });
  const ticketsPath = tabsOnly ? `${supportAssistantAppPath}/tickets` : "/tickets";
  const views = [
    { id: "queue", label: "preTickets.queue", allowed: hasPermission("support_assistant.call_center.pre_ticket_queue.view") && hasPermission("ticket.pre_ticket.queue.view") },
    { id: "recent", label: "supportWorkspace.callCenterRecentTickets", allowed: Boolean(user) && hasPermission("support_assistant.call_center.created_tickets.view") && hasPermission("ticket.view.own") },
    { id: "mine", label: "preTickets.myTickets", allowed: hasPermission("support_assistant.call_center.own_pre_tickets.view") && hasPermission("ticket.pre_ticket.view.own") },
    { id: "create", label: "preTickets.new", allowed: hasPermission("support_assistant.call_center.create_pre_ticket.view") && hasPermission("ticket.pre_ticket.create") },
  ] as const;
  const available = views.filter((view) => view.allowed);
  const defaultView = available.find((view) => view.id === savedDefault) ?? available[0];
  const active = available.find((view) => view.id === searchParams.get("cc_view")) ?? defaultView;
  const [saveError, setSaveError] = useState(false);

  return (
    <Stack spacing={2}>
      {!tabsOnly && <Stack direction={{ xs: "column", sm: "row" }} gap={1} alignItems={{ sm: "center" }}>
        <Typography variant="h5" component="h1" sx={{ flex: 1 }}>
          {t("supportWorkspace.callCenterTitle")}
        </Typography>
        {hasPermission("ticket.create") && (
          <Button component={Link} to="/tickets/create" state={{ returnTo: `${pathname}${search}` }} startIcon={<Add />} variant="contained">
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
          {defaultView && available.length > 1 && (
            <TextField
              select
              size="small"
              label={t("supportWorkspace.defaultTab")}
              value={defaultView.id}
              sx={{ alignSelf: "flex-start", minWidth: 180 }}
              onChange={(event) => {
                try {
                  localStorage.setItem(storageKey, event.target.value);
                  setSavedDefault(event.target.value);
                  setSaveError(false);
                } catch {
                  setSaveError(true);
                }
              }}
            >
              {available.map((view) => <MenuItem key={view.id} value={view.id}>{t(view.label)}</MenuItem>)}
            </TextField>
          )}
          {saveError && <Alert severity="error">{t("supportWorkspace.preferenceFailed")}</Alert>}
          {active.id === "recent"
            ? user && <RecentIntakeTickets userId={user.id} returnTo={`${pathname}?cc_view=recent`} ticketsPath={ticketsPath} />
            : <PreTicketsPage intakeView={active.id} />}
        </>
      ) : <Alert severity="info">{t("supportWorkspace.callCenterNoTabs")}</Alert>}
      {!tabsOnly && <QuickActions intakeOnly />}
    </Stack>
  );
}
