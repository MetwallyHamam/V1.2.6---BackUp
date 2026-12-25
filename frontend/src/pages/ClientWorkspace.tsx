import {
  Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControlLabel, MenuItem, Paper, Stack, Tab, Tabs, TextField, Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";

type Period = "MONTH" | "QUARTER" | "YEAR" | "CUSTOM";
type PlanStatus = "PLANNED" | "IN_PROGRESS" | "WAITING_CLIENT" | "COMPLETED";
type PlanInput = {
  title: string;
  section: string;
  details: string;
  next_step: string;
  owner: string;
  status: PlanStatus;
  target_date: string | null;
  published: boolean;
  agenda: boolean;
  position: number;
};
type PlanItem = PlanInput & { id: number; version: number; linked_ticket_id?: number };
type RecordRow = {
  id: number;
  number: string;
  title: string;
  kind: "TICKET" | "CR";
  status: string;
  finished_at?: string;
};
type Overview = {
  client_name: string;
  date_from: string;
  date_to: string;
  generated_at: string;
  open: RecordRow[];
  finished: RecordRow[];
  agenda: PlanItem[];
  truncated: boolean;
  open_total?: number;
  finished_total?: number;
};
type Workspace = Overview & { work_plan: PlanItem[] };
type Share = {
  id: number;
  label: string;
  snapshot: boolean;
  period: Period;
  expires_at: string;
  revoked_at?: string | null;
};
type PublishedOverview = Overview & { label: string; snapshot: boolean };

const emptyItem: PlanInput = {
  title: "", section: "", details: "", next_step: "", owner: "", status: "PLANNED",
  target_date: null, published: false, agenda: false, position: 0,
};

const periods: Record<Period, string> = {
  MONTH: "This month", QUARTER: "This quarter", YEAR: "This year", CUSTOM: "Custom dates",
};

const statuses: Record<PlanStatus, string> = {
  PLANNED: "Planned", IN_PROGRESS: "In progress", WAITING_CLIENT: "Waiting for client", COMPLETED: "Completed",
};

const workspaceTabs = [
  { id: "overview", label: "Overview" },
  { id: "plan", label: "Work Plan & Agenda" },
  { id: "sharing", label: "Reports & Sharing" },
] as const;

type WorkspaceTab = (typeof workspaceTabs)[number]["id"];

function showDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value.length === 10 ? value + "T00:00:00" : value);
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function Records({ title, rows }: { title: string; rows: RecordRow[] }) {
  const { t } = useTranslation();
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, minWidth: 0 }}>
      <Typography variant="h6" fontWeight={800} mb={1}>{title}</Typography>
      {rows.length ? rows.map((row) => (
        <Stack key={row.id} direction="row" justifyContent="space-between" gap={1} py={1.25}
          sx={{ borderBottom: 1, borderColor: "divider", "&:last-child": { borderBottom: 0 } }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary">{t(row.kind === "CR" ? "clientWorkspace.changeRequest" : "clientWorkspace.ticket")} · {row.number}</Typography>
            <Typography fontWeight={650}>{row.title}</Typography>
          </Box>
          <Stack alignItems="flex-end" gap={0.5}>
            <Chip size="small" label={row.status.replaceAll("_", " ")} />
            {row.finished_at && <Typography variant="caption" color="text.secondary">{showDate(row.finished_at)}</Typography>}
          </Stack>
        </Stack>
      )) : <Typography color="text.secondary">{t("clientWorkspace.emptyRecords")}</Typography>}
    </Paper>
  );
}

function Agenda({ items, portal = false }: { items: PlanItem[]; portal?: boolean }) {
  const { t } = useTranslation();
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
      <Typography variant="h6" fontWeight={800} mb={1}>{t(portal ? "clientWorkspace.workPlan" : "clientWorkspace.agenda")}</Typography>
      {items.length ? items.map((item) => (
        <Stack key={item.id} gap={0.75} py={1.5} sx={{ borderBottom: 1, borderColor: "divider", "&:last-child": { borderBottom: 0 } }}>
          <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
            <Typography fontWeight={750}>{item.title}</Typography>
            <Chip size="small" label={statuses[item.status]} />
          </Stack>
          {(item.section || item.owner || item.target_date) && (
            <Typography variant="body2" color="text.secondary">
              {[item.section, item.owner, item.target_date && showDate(item.target_date)].filter(Boolean).join(" · ")}
            </Typography>
          )}
          {item.details && <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>{item.details}</Typography>}
          {item.next_step && <Typography variant="body2"><b>{t("clientWorkspace.nextStep")}</b> · {item.next_step}</Typography>}
          {portal && item.linked_ticket_id && <Link to={"/portal/tickets/" + item.linked_ticket_id}>{t("clientWorkspace.linkedRecord")}</Link>}
        </Stack>
      )) : <Typography color="text.secondary">{t("clientWorkspace.noAgenda")}</Typography>}
    </Paper>
  );
}

function OverviewContent({ data }: { data: Overview }) {
  const { t } = useTranslation();
  return (
    <Stack gap={2}>
      {data.truncated && <Alert severity="info">{data.open_total == null ? t("clientWorkspace.legacyLimit") : t("clientWorkspace.partialList", { count: data.open.length + data.finished.length })}</Alert>}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 1.5 }}>
        {[
          [t(data.truncated && data.open_total == null ? "clientWorkspace.openShown" : "clientWorkspace.openTotal"), data.open_total ?? data.open.length],
          [t(data.truncated && data.finished_total == null ? "clientWorkspace.finishedShown" : "clientWorkspace.finishedTotal"), data.finished_total ?? data.finished.length],
          [t("clientWorkspace.agendaTopics"), data.agenda.length],
        ].map(([label, count]) => (
          <Paper key={label} variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
            <Typography variant="body2" color="text.secondary">{label}</Typography>
            <Typography variant="h4" fontWeight={850}>{count}</Typography>
          </Paper>
        ))}
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
        <Records title={t("clientWorkspace.openRecords")} rows={data.open} />
        <Records title={t("clientWorkspace.finishedRecords")} rows={data.finished} />
      </Box>
      <Agenda items={data.agenda} />
    </Stack>
  );
}

export function PortalClientWorkPlan({ clientId }: { clientId: number }) {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: ["portal-client-work-plan", clientId],
    queryFn: async () => (await api.get<PlanItem[]>("/portal/client-work-plan", { params: { client_id: clientId } })).data,
  });
  if (query.isError) return <Alert severity="error">{t("clientWorkspace.openWorkPlanFailed")}</Alert>;
  return query.data ? <Agenda items={query.data} portal /> : null;
}

export function PublicClientOverviewPage() {
  const { t } = useTranslation();
  const { token } = useParams();
  const query = useQuery({
    queryKey: ["public-client-overview", token],
    queryFn: async () => (await api.get<PublishedOverview>("/public/client-overview/" + token)).data,
    enabled: Boolean(token), retry: false, refetchInterval: 60000,
  });
  const data = query.data;
  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default", p: { xs: 2, md: 4 } }}>
      <meta name="referrer" content="no-referrer" />
      <meta name="robots" content="noindex, nofollow" />
      <Stack sx={{ maxWidth: 1240, mx: "auto" }} gap={2.5}>
        {query.isPending && <Typography>{t("clientWorkspace.loadingOverview")}</Typography>}
        {query.isError && <Alert severity="warning">{t("clientWorkspace.invalidShare")}</Alert>}
        {data && !query.isError && (
          <>
            <Paper sx={{ p: { xs: 3, md: 5 }, borderRadius: 4, color: "white", bgcolor: "#13334b",
              backgroundImage: "linear-gradient(115deg, #13334b, #12646d)", printColorAdjust: "exact" }}>
              <Stack direction={{ xs: "column", sm: "row" }} gap={2} justifyContent="space-between">
                <Box>
                  <Typography variant="overline" letterSpacing={2}>MILLENSYS · MIHUB</Typography>
                  <Typography component="h1" variant="h3" fontWeight={850}>{data.client_name}</Typography>
                  <Typography variant="h6" mt={1}>{data.label}</Typography>
                  <Typography sx={{ opacity: 0.85 }}>{showDate(data.date_from)} – {showDate(data.date_to)}</Typography>
                  <Typography variant="caption" sx={{ opacity: 0.85 }}>{data.snapshot ? "Published" : "Updated"} {new Date(data.generated_at).toLocaleString()}</Typography>
                </Box>
                <Button onClick={() => window.print()} sx={{ alignSelf: "flex-start", color: "inherit", displayPrint: "none" }} variant="outlined">
                  Print or save PDF
                </Button>
              </Stack>
            </Paper>
            <OverviewContent data={data} />
          </>
        )}
      </Stack>
    </Box>
  );
}

export function ClientWorkspace({ clientId, lifecycle, activity, workingHours, reportingFilters }: {
  clientId: number;
  lifecycle: ReactNode;
  activity: ReactNode;
  workingHours: ReactNode;
  reportingFilters: ReactNode;
}) {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("client.manage");
  const navigate = useNavigate();
  const location = useLocation();
  const cache = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const visibleTabs = workspaceTabs.filter(({ id }) => id !== "sharing" || canManage);
  const tab = visibleTabs.find(({ id }) => id === searchParams.get("workspace"))?.id ?? "overview";
  const [period, setPeriod] = useState<Period>("MONTH");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const { t } = useTranslation();
  const recordPageSize = 200;
  const [recordPage, setRecordPage] = useState(0);
  const [selected, setSelected] = useState<Array<RecordRow & { finished: boolean }>>([]);
  const [editor, setEditor] = useState<PlanItem | PlanInput | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [shareLabel, setShareLabel] = useState("Client meeting overview");
  const [expiry, setExpiry] = useState(14);
  const [archive, setArchive] = useState<PlanItem | null>(null);
  const [error, setError] = useState("");
  const selectTab = (next: WorkspaceTab) => {
    const params = new URLSearchParams(searchParams);
    if (next === "overview") params.delete("workspace");
    else params.set("workspace", next);
    setError("");
    setSearchParams(params, { preventScrollReset: true });
  };
  const showsPeriod = tab === "sharing";
  const validPeriod = period !== "CUSTOM" || Boolean(from && to && from <= to);
  const loadsWorkspace = (showsPeriod && validPeriod) || tab === "plan";
  const path = "/clients/" + clientId + "/workspace";
  const params = { period, date_from: period === "CUSTOM" ? from : undefined, date_to: period === "CUSTOM" ? to : undefined };
  const requestPeriod = tab === "plan" && !validPeriod ? { period: "MONTH" } : params;
  const recordOffset = tab === "sharing" && recordPage > 0 ? recordPage * recordPageSize : undefined;
  const query = useQuery({
    queryKey: ["client-workspace", clientId, requestPeriod, recordOffset],
    enabled: loadsWorkspace,
    queryFn: async () => (await api.get<Workspace>(path, { params: { ...requestPeriod, ...(recordOffset ? { record_offset: recordOffset } : {}) } })).data,
  });
  const shares = useQuery({
    queryKey: ["client-workspace-shares", clientId],
    enabled: canManage && tab === "sharing",
    queryFn: async () => (await api.get<Share[]>(path + "/shares")).data,
  });
  const types = useQuery({
    queryKey: ["ticket-types"],
    enabled: canManage && tab === "plan" && hasPermission("ticket.create"),
    queryFn: async () => (await api.get<{ id: number; code: string }[]>("/ticket-types")).data,
  });
  const refresh = () => cache.invalidateQueries({ queryKey: ["client-workspace", clientId] });
  const failed = (cause: unknown) => setError(apiErrorMessage(cause));
  const save = useMutation({
    mutationFn: async (item: PlanItem | PlanInput) => {
      if ("id" in item) await api.patch(path + "/items/" + item.id, item);
      else await api.post(path + "/items", item);
    },
    onSuccess: () => { setEditor(null); void refresh(); void cache.invalidateQueries({ queryKey: ["client-meeting-agenda", String(clientId)] }); },
    onError: failed,
  });
  const remove = useMutation({
    mutationFn: (item: PlanItem) => api.delete(path + "/items/" + item.id, { params: { version: item.version } }),
    onSuccess: () => { setArchive(null); void refresh(); void cache.invalidateQueries({ queryKey: ["client-meeting-agenda", String(clientId)] }); },
    onError: failed,
  });
  const publish = useMutation({
    mutationFn: async (snapshot: boolean) => (await api.post<{ url: string }>(path + "/shares", {
      ...params, label: shareLabel, expires_in_days: expiry, ticket_ids: selected.map((row) => row.id), snapshot,
    })).data,
    onSuccess: ({ url }) => { setShareUrl(url); void shares.refetch(); },
    onError: failed,
  });
  const revoke = useMutation({
    mutationFn: (id: number) => api.post(path + "/shares/" + id + "/revoke"),
    onSuccess: () => { setShareUrl(""); void shares.refetch(); },
    onError: failed,
  });
  const convert = (item: PlanItem, type: string) => {
    const ticketType = types.data?.find((entry) => entry.code === type);
    if (!ticketType) return;
    const route = type === "CHANGE_REQUEST" ? "/change-requests/create" : "/tickets/create";
    navigate(route + "?work_plan=" + item.id, {
      state: {
        returnTo: location.pathname + location.search + "#client-workspace",
        workPlan: {
          id: item.id, version: item.version, clientId, ticketTypeId: ticketType.id,
          subject: item.title, description: item.details || item.next_step || item.title,
        },
      },
    });
  };
  const update = <K extends keyof PlanInput>(key: K, value: PlanInput[K]) =>
    setEditor((current) => current ? { ...current, [key]: value } : null);
  const submitItem = (event: FormEvent) => {
    event.preventDefault();
    if (editor?.title.trim()) { setError(""); save.mutate(editor); }
  };
  const data = query.data;
  const records = [
    ...(data?.open ?? []).map((row) => ({ ...row, finished: false })),
    ...(data?.finished ?? []).map((row) => ({ ...row, finished: true })),
  ];
  const recordPages = Math.max(1, Math.ceil(((data?.open_total ?? 0) + (data?.finished_total ?? 0)) / recordPageSize));

  return (
    <Paper id="client-workspace" variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3, scrollMarginTop: 80 }}>
      <Stack gap={2}>
        <Typography component="h2" variant="h5" fontWeight={850}>{t("clientWorkspace.title")}</Typography>
        <Tabs aria-label="Client Workspace" value={tab} onChange={(_, next: WorkspaceTab) => selectTab(next)}
          variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile
          sx={{ borderBottom: 1, borderColor: "divider", "& .MuiTab-root": { textTransform: "none" } }}>
          {visibleTabs.map(({ id, label }) => (
            <Tab key={id} value={id} label={label} id={`client-workspace-tab-${id}`}
              aria-controls={`client-workspace-panel-${id}`} />
          ))}
        </Tabs>
        <Stack role="tabpanel" id={`client-workspace-panel-${tab}`} aria-labelledby={`client-workspace-tab-${tab}`} gap={2} tabIndex={0}>
          {tab === "overview" && (
            <Stack gap={3}>
              <Stack component="nav" aria-label="Overview sections" direction="row" gap={1} flexWrap="wrap">
                <Button href="#client-lifecycle">{t("clientWorkspace.lifecycle")}</Button>
                <Button href="#client-activity">{t("clientWorkspace.activity")}</Button>
                <Button href="#client-working-hours">{t("clientWorkspace.hours")}</Button>
              </Stack>
              {reportingFilters}
              <Box component="section" id="client-lifecycle" aria-label="Service Delivery Lifecycle" sx={{ scrollMarginTop: 80 }}>
                {lifecycle}
              </Box>
              <Box component="section" id="client-activity" aria-label="Activity and SLA" sx={{ scrollMarginTop: 80 }}>
                {activity}
              </Box>
              <Box component="section" id="client-working-hours" aria-label="Working Hours" sx={{ scrollMarginTop: 80 }}>
                {workingHours}
              </Box>
            </Stack>
          )}
          {showsPeriod && (
            <Stack direction={{ xs: "column", sm: "row" }} gap={1.5}>
              <TextField select label="Period" size="small" value={period} sx={{ minWidth: 165 }}
                onChange={(event) => { setPeriod(event.target.value as Period); setRecordPage(0); setSelected([]); setShareUrl(""); }}>
                {Object.entries(periods).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
              </TextField>
              {period === "CUSTOM" && (
                <>
                  <TextField label="From" size="small" type="date" value={from} slotProps={{ inputLabel: { shrink: true } }}
                    onChange={(event) => { setFrom(event.target.value); setRecordPage(0); setSelected([]); setShareUrl(""); }} />
                  <TextField label="To" size="small" type="date" value={to} slotProps={{ inputLabel: { shrink: true } }}
                    onChange={(event) => { setTo(event.target.value); setRecordPage(0); setSelected([]); setShareUrl(""); }} />
                </>
              )}
              {data && <Typography variant="body2" color="text.secondary" sx={{ alignSelf: { sm: "center" } }}>
                {showDate(data.date_from)} – {showDate(data.date_to)}
              </Typography>}
            </Stack>
          )}
          {error && !editor && !archive && <Alert severity="error" onClose={() => setError("")}>{error}</Alert>}
          {loadsWorkspace && query.isError && <Alert severity="error">{apiErrorMessage(query.error)}</Alert>}
          {tab === "sharing" && shares.isError && <Alert severity="error">{apiErrorMessage(shares.error)}</Alert>}
          {showsPeriod && !validPeriod && <Alert severity="info">{t("clientWorkspace.pickDates")}</Alert>}
          {loadsWorkspace && query.isPending && <Typography>{t("clientWorkspace.loadingWorkspace")}</Typography>}
          {tab === "plan" && (
            <Stack gap={1.5}>
              <Stack direction="row" justifyContent="space-between" gap={1} alignItems="center">
                <Typography color="text.secondary">{t("clientWorkspace.noSla")}</Typography>
                <Stack direction="row" gap={1} flexWrap="wrap">
                  {hasPermission("internal_operation.create") && hasPermission("internal_operation.view") && (
                    <Button component={Link} to={"/internal-operations?create=operation&type=MEETING&client_id=" + clientId}>
                      Schedule meeting
                    </Button>
                  )}
                  {canManage && <Button variant="contained" onClick={() => { setError(""); setEditor({ ...emptyItem }); }}>Add item</Button>}
                </Stack>
              </Stack>
              {data && [
                { title: "Work plan", items: data.work_plan.filter((item) => !item.agenda), empty: "No work plan items yet." },
                { title: "Meeting agenda", items: data.work_plan.filter((item) => item.agenda), empty: "No meeting topics yet." },
              ].map(({ title, items, empty }) => (
                <Stack key={title} component="section" gap={1}>
                  <Typography component="h3" variant="h6">{title}</Typography>
                  {items.length === 0 && <Typography color="text.secondary">{empty}</Typography>}
                  {items.map((item) => (
                    <Paper key={item.id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                      <Stack gap={0.75}>
                        <Stack direction="row" flexWrap="wrap" gap={1} alignItems="center">
                          <Typography fontWeight={750}>{item.title}</Typography>
                          <Chip size="small" label={statuses[item.status]} />
                          {item.published && <Chip size="small" label="Client-visible" variant="outlined" />}
                        </Stack>
                        <Typography variant="body2" color="text.secondary">
                          {[item.section, item.owner, item.target_date && showDate(item.target_date)].filter(Boolean).join(" · ")}
                        </Typography>
                        {item.details && <Typography sx={{ whiteSpace: "pre-wrap" }}>{item.details}</Typography>}
                        {item.next_step && <Typography variant="body2"><b>{t("clientWorkspace.nextStep")}</b> · {item.next_step}</Typography>}
                        <Stack direction="row" flexWrap="wrap" gap={1}>
                          {item.linked_ticket_id && <Button component={Link} to={"/tickets/" + item.linked_ticket_id}>{t("clientWorkspace.linkedRecord")}</Button>}
                          {canManage && (
                            <>
                              <Button onClick={() => { setError(""); setEditor(item); }}>Edit</Button>
                              <Button onClick={() => { setError(""); setArchive(item); }}>Archive</Button>
                              {!item.linked_ticket_id && hasPermission("ticket.create") && (
                                <>
                                  <Button disabled={!types.data?.some((type) => type.code === "SERVICE_REQUEST")}
                                    onClick={() => convert(item, "SERVICE_REQUEST")}>Create ticket</Button>
                                  {hasPermission("change_request.create") && (
                                    <Button disabled={!types.data?.some((type) => type.code === "CHANGE_REQUEST")}
                                      onClick={() => convert(item, "CHANGE_REQUEST")}>Create CR</Button>
                                  )}
                                </>
                              )}
                            </>
                          )}
                        </Stack>
                      </Stack>
                    </Paper>
                  ))}
                </Stack>
              ))}
            </Stack>
          )}
          {tab === "sharing" && canManage && data && (
            <Stack gap={2}>
              <Typography component="h3" variant="h6">{t("clientWorkspace.createReport")}</Typography>
              <Alert severity="info">{t("clientWorkspace.sharePolicy")}</Alert>
              <Stack direction={{ xs: "column", sm: "row" }} gap={1.5}>
                <TextField fullWidth size="small" label="Page title" value={shareLabel} inputProps={{ maxLength: 150 }}
                  onChange={(event) => setShareLabel(event.target.value)} />
                <TextField size="small" label="Expires in days" type="number" value={expiry} inputProps={{ min: 1, max: 90 }}
                  onChange={(event) => setExpiry(Number(event.target.value))} />
              </Stack>
              <Stack gap={1}>
                <Typography component="h4" variant="subtitle1" fontWeight={750}>{t("clientWorkspace.recordsToInclude")}</Typography>
                <Box sx={{ maxHeight: 280, overflow: "auto", border: 1, borderColor: "divider", borderRadius: 2, px: 2 }}>
                  {records.map((row) => {
                    const checked = selected.some(({ id }) => row.id === id);
                    return (
                      <Box key={row.id} sx={{ borderBottom: 1, borderColor: "divider", "&:last-child": { border: 0 } }}>
                        <FormControlLabel
                          control={<Checkbox checked={checked} disabled={!checked && selected.length >= 200} onChange={(_, include) => setSelected(
                            (current) => include ? [...current, row] : current.filter(({ id }) => id !== row.id),
                          )} />}
                          label={row.number + " · " + row.title}
                        />
                      </Box>
                    );
                  })}
                  {records.length === 0 && <Typography py={1}>{t("clientWorkspace.emptyPeriod")}</Typography>}
                </Box>
                {(recordPages > 1 || recordPage > 0) && (
                  <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1}>
                    <Button disabled={recordPage === 0} onClick={() => setRecordPage((page) => page - 1)}>{t("clientWorkspace.previousRecords")}</Button>
                    <Typography variant="body2">{t("clientWorkspace.recordPage", { page: recordPage + 1, total: recordPages })}</Typography>
                    <Button disabled={recordPage + 1 >= recordPages} onClick={() => setRecordPage((page) => page + 1)}>{t("clientWorkspace.nextRecords")}</Button>
                  </Stack>
                )}
                <Typography variant="body2" color="text.secondary">{t("clientWorkspace.includeSummary", { records: selected.length, agenda: data.agenda.length })}</Typography>
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} gap={1}>
                <Button onClick={() => setPreviewOpen(true)}>{t("clientWorkspace.preview")}</Button>
                <Button variant="contained" disabled={!shareLabel.trim() || expiry < 1 || expiry > 90 || publish.isPending}
                  onClick={() => { setError(""); publish.mutate(false); }}>{t("clientWorkspace.createLive")}</Button>
                <Button variant="outlined" disabled={!shareLabel.trim() || expiry < 1 || expiry > 90 || publish.isPending}
                  onClick={() => { setError(""); publish.mutate(true); }}>{t("clientWorkspace.publishSnapshot")}</Button>
              </Stack>
              <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} fullWidth maxWidth="lg"
                aria-labelledby="client-workspace-preview-title">
                <DialogTitle id="client-workspace-preview-title">{t("clientWorkspace.preview")}</DialogTitle>
                <DialogContent dividers>
                  <OverviewContent data={{
                    ...data,
                    truncated: false,
                    open_total: undefined,
                    finished_total: undefined,
                    open: selected.filter((row) => !row.finished),
                    finished: selected.filter((row) => row.finished),
                  }} />
                </DialogContent>
                <DialogActions><Button onClick={() => setPreviewOpen(false)}>Close</Button></DialogActions>
              </Dialog>
              {shareUrl && <TextField label="Share URL" fullWidth value={shareUrl} InputProps={{ readOnly: true,
                endAdornment: <Button onClick={() => void navigator.clipboard.writeText(shareUrl).catch(failed)}>Copy</Button>,
              }} />}
              <Typography component="h3" variant="h6">{t("clientWorkspace.history")}</Typography>
              {shares.isPending && <Typography color="text.secondary">{t("clientWorkspace.loadingHistory")}</Typography>}
              {shares.data?.length === 0 && <Typography color="text.secondary">{t("clientWorkspace.emptyHistory")}</Typography>}
              {(shares.data ?? []).map((share) => (
                <Stack key={share.id} direction="row" gap={1} alignItems="center" justifyContent="space-between">
                  <Typography>{share.label} · {share.snapshot ? "Published report" : "Live overview"} · {share.revoked_at ? "Revoked" : "Expires " + showDate(share.expires_at)}</Typography>
                  {!share.revoked_at && <Button disabled={revoke.isPending} onClick={() => { setError(""); revoke.mutate(share.id); }}>Revoke</Button>}
                </Stack>
              ))}
            </Stack>
          )}
        </Stack>
      </Stack>
      <Dialog open={Boolean(editor)} onClose={() => { if (!save.isPending) setEditor(null); }} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={submitItem}>
          <DialogTitle>{editor && "id" in editor ? "Edit Work Plan item" : "Add Work Plan item"}</DialogTitle>
          <DialogContent>
            {editor && <Stack gap={1.5} pt={1}>
              {error && <Alert severity="error">{error}</Alert>}
              <TextField required label="Title" value={editor.title} inputProps={{ maxLength: 250 }} onChange={(e) => update("title", e.target.value)} />
              <TextField label="Section" value={editor.section} inputProps={{ maxLength: 120 }} onChange={(e) => update("section", e.target.value)} />
              <TextField label="Details" value={editor.details} multiline minRows={3} inputProps={{ maxLength: 4000 }} onChange={(e) => update("details", e.target.value)} />
              <TextField label="Decision needed or next step" value={editor.next_step} inputProps={{ maxLength: 500 }} onChange={(e) => update("next_step", e.target.value)} />
              <TextField label="Owner" value={editor.owner} inputProps={{ maxLength: 150 }} onChange={(e) => update("owner", e.target.value)} />
              <TextField select label="Status" value={editor.status} onChange={(e) => update("status", e.target.value as PlanStatus)}>
                {Object.entries(statuses).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
              </TextField>
              <Stack direction="row" gap={1}>
                <TextField fullWidth label="Target date" type="date" value={editor.target_date ?? ""}
                  slotProps={{ inputLabel: { shrink: true } }} onChange={(e) => update("target_date", e.target.value || null)} />
                <TextField label="Agenda order" type="number" value={editor.position} inputProps={{ min: 0, max: 10000 }}
                  onChange={(e) => update("position", Number(e.target.value))} />
              </Stack>
              <FormControlLabel label="Include in meeting agenda" control={<Checkbox checked={editor.agenda} onChange={(_, checked) => update("agenda", checked)} />} />
              <FormControlLabel label="Publish these details to the client" control={<Checkbox checked={editor.published} onChange={(_, checked) => update("published", checked)} />} />
            </Stack>}
          </DialogContent>
          <DialogActions>
            <Button disabled={save.isPending} onClick={() => setEditor(null)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={save.isPending || !editor?.title.trim()}>Save</Button>
          </DialogActions>
        </Box>
      </Dialog>
      <Dialog open={Boolean(archive)} onClose={() => { if (!remove.isPending) setArchive(null); }}>
        <DialogTitle>Archive Work Plan item?</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error">{error}</Alert>}
          <Typography>{archive?.title}</Typography>
        </DialogContent>
        <DialogActions>
          <Button disabled={remove.isPending} onClick={() => setArchive(null)}>Cancel</Button>
          <Button color="error" disabled={remove.isPending} onClick={() => { if (archive) remove.mutate(archive); }}>Archive</Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
