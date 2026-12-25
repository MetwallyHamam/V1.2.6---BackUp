import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Checkbox, MenuItem, Paper, Pagination, Stack, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { getAllOptionPages } from "../api/optionPages";
import { useAuth } from "../auth/AuthContext";
import { bugLanes, type BugList, type BugRow, type BugScope, type BugStatus } from "../components/BugsOverview";

const priorities = ["P1", "P2", "P3", "P4"];
const statuses = Object.keys(bugLanes) as BugStatus[];
const batchSize = 12;
type Option = { id: number; name: string; full_name?: string };
type TicketDraft = BugScope & { bug_id?: number; title: string; observed: string };
type BugDetail = BugRow & {
  observed: string; expected: string; version: number; can_manage: boolean;
  assignee_id?: number; change_request_id?: number; public_summary?: string;
  next_statuses: BugStatus[];
  tickets: { id: number; number: string }[];
  history: { id: number; actor: string; status: BugStatus; note?: string; created_at: string }[];
};

function ScopeFields({ scope, setScope, ticketClient, fixedBranch }: {
  scope: BugScope; setScope: (scope: BugScope) => void; ticketClient?: boolean; fixedBranch?: boolean;
}) {
  const clients = useQuery({ queryKey: ["clients", "ticket-options"], enabled: !ticketClient,
    queryFn: async ({ signal }) => (await api.get<Option[]>("/clients/ticket-options", { signal })).data });
  const branches = useQuery({ queryKey: ["bugs", "branches", scope.client_id], enabled: Boolean(scope.client_id),
    queryFn: async ({ signal }) => (await api.get<Option[]>(`/clients/${scope.client_id}/branches`, { signal })).data });
  const products = useQuery({ queryKey: ["products"],
    queryFn: async ({ signal }) => (await api.get<Option[]>("/products", { signal })).data });
  const modules = useQuery({ queryKey: ["bugs", "modules", scope.product_id], enabled: Boolean(scope.product_id),
    queryFn: async ({ signal }) => (await api.get<Option[]>(`/products/${scope.product_id}/modules`, { signal })).data });
  const field = (key: keyof BugScope, label: string, options: Option[], disabled = false, reset?: keyof BugScope) => (
    <TextField select label={label} value={scope[key] ?? ""} disabled={disabled} fullWidth
      onChange={(event) => setScope({ ...scope, [key]: Number(event.target.value) || null, ...(reset ? { [reset]: null } : {}) })}>
      <MenuItem value="">Any</MenuItem>
      {scope[key] && !options.some((row) => row.id === scope[key]) && <MenuItem value={scope[key]!}>#{scope[key]}</MenuItem>}
      {options.map((row) => <MenuItem key={row.id} value={row.id}>{row.name}</MenuItem>)}
    </TextField>
  );
  return <Stack direction={{ xs: "column", md: "row" }} gap={1}>
    {field("client_id", "Client", clients.data ?? [], ticketClient, "branch_id")}
    {field("branch_id", "Branch", branches.data ?? [], fixedBranch || !scope.client_id)}
    {field("product_id", "Product", products.data ?? [], false, "product_module_id")}
    {field("product_module_id", "Module", modules.data ?? [], !scope.product_id)}
  </Stack>;
}

export function ReportBugDialog({ ticketId, changeRequestId, initialScope, onClose }: {
  ticketId?: number; changeRequestId?: number; initialScope?: BugScope; onClose: () => void;
}) {
  const { user } = useAuth();
  const draft = useQuery({
    queryKey: ["bugs", "ticket", user?.id, ticketId], enabled: Boolean(ticketId),
    queryFn: async ({ signal }) => (await api.get<TicketDraft>(`/bugs/by-ticket/${ticketId}`, { signal })).data,
  });
  return <Dialog open onClose={onClose} fullWidth maxWidth="md">
    <DialogTitle>{draft.data?.bug_id ? "Linked bug" : "Report bug"}</DialogTitle>
    {draft.isError ? <DialogContent><Alert severity="error">{apiErrorMessage(draft.error)}</Alert></DialogContent>
      : ticketId && !draft.data ? <DialogContent><CircularProgress size={24} /></DialogContent>
      : draft.data?.bug_id ? <DialogContent><Button component={Link} to={`/bugs/${draft.data.bug_id}`} onClick={onClose}>Open linked bug</Button></DialogContent>
      : <ReportBugForm draft={draft.data} ticketId={ticketId} changeRequestId={changeRequestId} initialScope={initialScope} onClose={onClose} />}
    {(draft.data?.bug_id || draft.isError || (ticketId && !draft.data)) && <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>}
  </Dialog>;
}

function ReportBugForm({ draft, ticketId, changeRequestId, initialScope, onClose }: {
  draft?: TicketDraft; ticketId?: number; changeRequestId?: number; initialScope?: BugScope; onClose: () => void;
}) {
  const [scope, setScope] = useState<BugScope>(draft ? {
    client_id: draft.client_id, branch_id: draft.branch_id, product_id: draft.product_id, product_module_id: draft.product_module_id,
  } : initialScope ?? {});
  const [clientLevel, setClientLevel] = useState(false);
  const cache = useQueryClient();
  const navigate = useNavigate();
  const create = useMutation({
    mutationFn: async (form: FormData) => (await api.post<{ id: number }>("/bugs", {
      ...scope, branch_id: clientLevel ? null : scope.branch_id,
      ticket_id: ticketId, change_request_id: changeRequestId,
      title: form.get("title"), observed: form.get("observed"), expected: form.get("expected"),
      priority: form.get("priority"),
    })).data,
    onSuccess: ({ id }) => {
      void cache.invalidateQueries({ queryKey: ["bugs"] });
      onClose();
      navigate(`/bugs/${id}`);
    },
  });
  return <Box component="form" onSubmit={(event) => {
    event.preventDefault();
    create.mutate(new FormData(event.currentTarget));
  }}>
    <DialogContent>
      <Stack gap={2} pt={1}>
        <ScopeFields scope={scope} setScope={setScope} ticketClient={Boolean(ticketId || changeRequestId)} fixedBranch={Boolean(ticketId)} />
        {ticketId && Boolean(scope.branch_id) && <FormControlLabel label="Affects the whole client" control={
          <Checkbox checked={clientLevel} onChange={(event) => setClientLevel(event.target.checked)} />
        } />}
        <TextField required name="title" label="Title" defaultValue={draft?.title.slice(0, 250)} inputProps={{ maxLength: 250 }} />
        <TextField required name="observed" label="What happened?" multiline minRows={3} defaultValue={draft?.observed.slice(0, 12000)} inputProps={{ maxLength: 12000 }} />
        <TextField required name="expected" label="What was expected?" multiline minRows={2} inputProps={{ maxLength: 12000 }} />
        <TextField select name="priority" label="Priority" defaultValue="P3">{priorities.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}</TextField>
        {create.isError && <Alert severity="error">{apiErrorMessage(create.error)}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions><Button onClick={onClose} disabled={create.isPending}>Cancel</Button>
      <Button type="submit" variant="contained" disabled={(!scope.client_id && !scope.product_id) || create.isPending}>Save bug</Button></DialogActions>
  </Box>;
}

function BugCard({ bug, portal }: { bug: BugRow; portal: boolean }) {
  return <Paper variant="outlined" sx={{ p: 1.5, overflowWrap: "anywhere" }}>
    <Stack gap={0.75}>
      <Stack direction="row" gap={0.75} flexWrap="wrap" alignItems="center">
        <Typography variant="caption" fontWeight={700}>{bug.number}</Typography>
        {bug.priority && <Chip label={bug.priority} size="small" />}
        {bug.blocks_release && bug.status !== "CLOSED" && <Chip size="small" color="warning" label="Blocks release" />}
      </Stack>
      {portal ? <Typography>{bug.title}</Typography> : <Typography component={Link} to={`/bugs/${bug.id}`} fontWeight={700}>{bug.title}</Typography>}
      <Typography variant="body2" color="text.secondary">
        {[bug.client_name, bug.branch_name, bug.product_name, bug.product_module_name].filter(Boolean).join(" / ")}
      </Typography>
      {bug.assignee_name && <Typography variant="body2">{bug.assignee_name}</Typography>}
    </Stack>
  </Paper>;
}

type Filters = BugScope & { search?: string; change_request_id?: number };

async function loadBugs(portal: boolean, filters: Filters, status?: BugStatus, offset = 0, limit = batchSize, signal?: AbortSignal) {
  return (await api.get<BugList>(portal ? "/portal/bugs" : "/bugs", { signal, params: { ...filters, status, offset, limit } })).data;
}

function Lane({ status, filters, portal }: { status: BugStatus; filters: Filters; portal: boolean }) {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["bugs", "lane", user?.id, portal, filters, status, page],
    queryFn: ({ signal }) => loadBugs(portal, filters, status, (page - 1) * batchSize, batchSize, signal),
  });
  const count = query.data?.counts[status] ?? 0;
  const pages = Math.max(1, Math.ceil(count / batchSize));
  return <Paper variant="outlined" sx={{ p: 1.5, bgcolor: "action.hover" }}>
    <Stack gap={1.25}>
      <Stack direction="row" alignItems="center" justifyContent="space-between"><Typography fontWeight={800}>{bugLanes[status]}</Typography><Chip size="small" label={count} /></Stack>
      {query.isLoading && <CircularProgress size={20} />}
      {query.isError && <Alert severity="error">{apiErrorMessage(query.error)}</Alert>}
      {query.data?.items.map((bug) => <BugCard bug={bug} key={bug.id} portal={portal} />)}
      {query.isSuccess && count === 0 && <Typography variant="body2" color="text.secondary">No bugs in this lane.</Typography>}
      {(pages > 1 || page > 1) && <Pagination count={pages} page={page} onChange={(_, selected) => setPage(selected)} size="small" />}
    </Stack>
  </Paper>;
}

function csvCell(value: unknown) {
  const text = String(value ?? "");
  const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

const reviewLabels = {
  PENDING: "Awaiting review",
  APPROVED: "Confirmed bug",
  NOT_A_BUG: "Normal support ticket",
} as const;

type ReviewStatus = keyof typeof reviewLabels;
type PortalReport = {
  ticket_id: number;
  ticket_number: string;
  title: string;
  status: ReviewStatus;
};
type ReviewItem = PortalReport & { observed: string; expected: string; review_note?: string };

function PortalBugReports() {
  const { user } = useAuth();
  const reports = useQuery({
    queryKey: ["bugs", "portal-reports", user?.id],
    queryFn: async ({ signal }) => (await api.get<PortalReport[]>("/portal/bug-reports", { signal })).data,
  });
  return <Paper variant="outlined" sx={{ p: 2 }}>
    <Stack gap={1.25}>
      <Typography variant="h6">My bug reports</Typography>
      {reports.isError && <Alert severity="error">{apiErrorMessage(reports.error)}</Alert>}
      {reports.isLoading && <CircularProgress size={20} />}
      {reports.isSuccess && !reports.data.length && <Typography color="text.secondary">No bug reports submitted.</Typography>}
      {reports.data?.map((row) => <Stack key={row.ticket_id} direction="row" gap={1} alignItems="center" flexWrap="wrap">
        <Link to={`/portal/tickets/${row.ticket_id}`}>{row.ticket_number} {row.title}</Link>
        <Chip size="small" label={reviewLabels[row.status]} />
      </Stack>)}
    </Stack>
  </Paper>;
}

function BugReviewQueue() {
  const { user } = useAuth();
  const [status, setStatus] = useState<ReviewStatus>("PENDING");
  const [page, setPage] = useState(1);
  const [selection, setSelection] = useState<{ item: ReviewItem; action: "APPROVED" | "NOT_A_BUG" }>();
  const cache = useQueryClient();
  const reports = useQuery({
    queryKey: ["bugs", "review", user?.id, status, page],
    queryFn: async ({ signal }) => (await api.get<{ total: number; items: ReviewItem[] }>("/bugs/review", {
      signal, params: { status, offset: (page - 1) * 20 },
    })).data,
  });
  const review = useMutation({
    mutationFn: ({ item, action, note }: { item: ReviewItem; action: "APPROVED" | "NOT_A_BUG"; note: string }) =>
      api.post(`/bugs/review/${item.ticket_id}`, { status: action, note: note || null }),
    onSuccess: () => {
      setSelection(undefined);
      void cache.invalidateQueries({ queryKey: ["bugs"] });
      void cache.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
  return <Paper variant="outlined" sx={{ p: 2 }}>
    <Stack gap={1.5}>
      <Typography variant="h6">Client bug review</Typography>
      <TextField select size="small" label="Review status" value={status} sx={{ maxWidth: 300 }}
        onChange={(event) => { setStatus(event.target.value as ReviewStatus); setPage(1); }}>
        {Object.entries(reviewLabels).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
      </TextField>
      {reports.isLoading && <CircularProgress size={20} />}
      {reports.isError && <Alert severity="error">{apiErrorMessage(reports.error)}</Alert>}
      {reports.isSuccess && !reports.data.items.length && <Typography color="text.secondary">No reports in this view.</Typography>}
      {reports.data?.items.map((item) => <Paper key={item.ticket_id} variant="outlined" sx={{ p: 1.5 }}>
        <Stack gap={0.75}>
          <Link to={`/tickets/${item.ticket_id}`}>{item.ticket_number} {item.title}</Link>
          <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>Observed: {item.observed}</Typography>
          <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>Expected: {item.expected}</Typography>
          {item.review_note && <Typography variant="body2" color="text.secondary">{item.review_note}</Typography>}
          <Stack direction="row" gap={1}>
            {status !== "APPROVED" && <Button onClick={() => { review.reset(); setSelection({ item, action: "APPROVED" }); }}>Approve bug</Button>}
            {status !== "NOT_A_BUG" && <Button color="warning" onClick={() => { review.reset(); setSelection({ item, action: "NOT_A_BUG" }); }}>Not a bug</Button>}
          </Stack>
        </Stack>
      </Paper>)}
      {((reports.data?.total ?? 0) > 20 || page > 1) && <Pagination count={Math.max(1, Math.ceil((reports.data?.total ?? 0) / 20))}
        page={page} onChange={(_, selected) => setPage(selected)} />}
    </Stack>
    <Dialog open={Boolean(selection)} onClose={() => !review.isPending && setSelection(undefined)} fullWidth maxWidth="sm">
      {selection && <Box component="form" onSubmit={(event) => {
        event.preventDefault();
        review.mutate({ ...selection, note: String(new FormData(event.currentTarget).get("note")).trim() });
      }}>
        <DialogTitle>{selection.action === "APPROVED" ? "Approve bug" : "Mark as not a bug"}</DialogTitle>
        <DialogContent>
          <Typography>{selection.item.ticket_number} {selection.item.title}</Typography>
          <TextField name="note" label="Review note" required={selection.action === "NOT_A_BUG"} multiline minRows={2} fullWidth margin="normal" />
          {review.isError && <Alert severity="error">{apiErrorMessage(review.error)}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button disabled={review.isPending} onClick={() => setSelection(undefined)}>Cancel</Button>
          <Button disabled={review.isPending} variant="contained" type="submit">
            {selection.action === "APPROVED" ? "Approve" : "Keep as normal ticket"}
          </Button>
        </DialogActions>
      </Box>}
    </Dialog>
  </Paper>;
}

export function BugsPage({ portal = false, report = false }: { portal?: boolean; report?: boolean }) {
  const { user, hasPermission } = useAuth();
  const [params] = useSearchParams();
  const [scope, setScope] = useState<BugScope>({ client_id: Number(params.get("client_id")) || undefined });
  const [search, setSearch] = useState("");
  const [reporting, setReporting] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<BugStatus | "">("");
  const changeRequestId = portal ? undefined : Number(params.get("change_request_id")) || undefined;
  const filters = { ...scope, search: !portal ? search.trim() || undefined : undefined, change_request_id: changeRequestId };
  const exporting = useMutation({
    mutationFn: async () => {
      const rows: BugRow[] = [];
      let offset = 0;
      let total = 0;
      do {
        const result = await loadBugs(false, filters, selectedStatus || undefined, offset, 100);
        total = Object.values(result.counts).reduce((sum, count) => sum + count, 0);
        rows.push(...result.items);
        if (result.items.length < 100) break;
        offset += result.items.length;
      } while (offset < total);
      const content = [
        ["Bug", "Title", "Status", "Priority", "Client", "Branch", "Product", "Module", "Engineer", "Blocks release"],
        ...rows.map((bug) => [bug.number, bug.title, bugLanes[bug.status], bug.priority, bug.client_name, bug.branch_name, bug.product_name, bug.product_module_name, bug.assignee_name, bug.blocks_release ? "Yes" : "No"]),
      ].map((row) => row.map(csvCell).join(",")).join("\r\n");
      const url = URL.createObjectURL(new Blob(["\ufeff", content], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "mihub-bugs.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });
  if (portal ? user?.user_type !== "CLIENT_PORTAL" : user?.user_type !== "EMPLOYEE") return <Alert severity="warning">This view is unavailable.</Alert>;
  const canReview = !portal && hasPermission("ticket.view.all") && hasPermission("ticket.assign.team");
  const canReport = canReview && hasPermission("ticket.create");
  return <Stack gap={2}>
    <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap">
      <Typography variant="h4">{report ? "Bug report" : "Bugs"}</Typography>
      <Stack direction="row" gap={1}>
        {report && <Button onClick={() => exporting.mutate()} disabled={exporting.isPending}>Export CSV</Button>}
        {canReport && !report && <Button variant="contained" onClick={() => setReporting(true)}>Report bug</Button>}
        {portal && hasPermission("ticket.create") && <Button component={Link} to="/portal/tickets/create?report=bug" variant="contained">Report a bug</Button>}
      </Stack>
    </Stack>
    {portal && <PortalBugReports />}
    {canReview && !report && <BugReviewQueue />}
    {changeRequestId && <Chip label={`Change Request #${changeRequestId}`} clickable component={Link} to="/bugs" />}
    {!portal && <ScopeFields scope={scope} setScope={setScope} />}
    <Stack direction={{ xs: "column", sm: "row" }} gap={1}>
      {!portal && <TextField label="Search bug titles" value={search} onChange={(event) => setSearch(event.target.value)} inputProps={{ maxLength: 250 }} sx={{ minWidth: 260 }} />}
      <TextField select label="Status" value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value as BugStatus | "")} sx={{ minWidth: 180 }}>
        <MenuItem value="">All statuses</MenuItem>
        {statuses.map((status) => <MenuItem key={status} value={status}>{bugLanes[status]}</MenuItem>)}
      </TextField>
    </Stack>
    {exporting.isError && <Alert severity="error">{apiErrorMessage(exporting.error)}</Alert>}
    <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: selectedStatus ? "1fr" : { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" } }}>
      {(selectedStatus ? [selectedStatus] : statuses).map((status) => <Lane key={`${status}:${JSON.stringify(filters)}`} status={status} filters={filters} portal={portal} />)}
    </Box>
    {reporting && <ReportBugDialog initialScope={scope} changeRequestId={changeRequestId} onClose={() => setReporting(false)} />}
  </Stack>;
}

export function BugDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const cache = useQueryClient();
  const bug = useQuery({ queryKey: ["bugs", "detail", user?.id, id], enabled: user?.user_type === "EMPLOYEE",
    queryFn: async ({ signal }) => (await api.get<BugDetail>(`/bugs/${id}`, { signal })).data });
  const save = useMutation({
    mutationFn: ({ path, data }: { path?: string; data: object }) => path
      ? api.post(`/bugs/${id}/${path}`, data) : api.put(`/bugs/${id}`, data),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["bugs"] }),
  });
  const assignees = useQuery({ queryKey: ["ticket-assignees"], enabled: Boolean(bug.data?.can_manage),
    queryFn: ({ signal }) => getAllOptionPages<Option>("/ticket-assignees", signal) });
  if (user?.user_type !== "EMPLOYEE") return <Alert severity="warning">This view is unavailable.</Alert>;
  if (bug.isError) return <Alert severity="error">{apiErrorMessage(bug.error)}</Alert>;
  if (!bug.data) return <CircularProgress size={24} />;
  const row = bug.data;
  return <Stack gap={2}>
    <Button component={Link} to="/bugs" sx={{ alignSelf: "start" }}>Back to Bugs</Button>
    <Typography variant="h4">{row.number} {row.title}</Typography>
    <Stack direction="row" flexWrap="wrap" gap={1}>
      <Chip label={bugLanes[row.status]} />
      <Chip label={row.priority} />
      {row.blocks_release && row.status !== "CLOSED" && <Chip color="warning" label="Blocks release" />}
    </Stack>
    <Typography color="text.secondary">{[row.client_name, row.branch_name, row.product_name, row.product_module_name].filter(Boolean).join(" / ")}</Typography>
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack gap={1}>
        <Typography fontWeight={800}>What happened</Typography><Typography sx={{ whiteSpace: "pre-wrap" }}>{row.observed}</Typography>
        <Typography fontWeight={800}>What was expected</Typography><Typography sx={{ whiteSpace: "pre-wrap" }}>{row.expected}</Typography>
        <Typography fontWeight={800}>Engineer</Typography><Typography>{row.assignee_name ?? "Unassigned"}</Typography>
        {row.change_request_id && <Link to={`/tickets/${row.change_request_id}/change-request`}>Change Request #{row.change_request_id}</Link>}
        {row.tickets.map((ticket) => <Link key={ticket.id} to={`/tickets/${ticket.id}`}>{ticket.number ?? `Ticket #${ticket.id}`}</Link>)}
      </Stack>
    </Paper>
    {save.isError && <Alert severity="error">{apiErrorMessage(save.error)} <Button onClick={() => void bug.refetch()}>Refresh</Button></Alert>}
    {row.can_manage && <Paper key={row.version} variant="outlined" sx={{ p: 2 }} component="form" onSubmit={(event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      save.mutate({ data: { version: row.version, assignee_id: Number(form.get("assignee_id")) || null, priority: form.get("priority"),
        change_request_id: Number(form.get("change_request_id")) || null, blocks_release: form.has("blocks_release"),
        public_summary: String(form.get("public_summary")).trim() || null } });
    }}>
      <Stack gap={1.5}>
        <Typography variant="h6">Triage and visibility</Typography>
        <TextField select name="assignee_id" label="Engineer" defaultValue={row.assignee_id ?? ""}>
          <MenuItem value="">Unassigned</MenuItem>
          {row.assignee_id && !assignees.data?.some((engineer) => engineer.id === row.assignee_id) && <MenuItem value={row.assignee_id}>{row.assignee_name}</MenuItem>}
          {assignees.data?.map((engineer) => <MenuItem key={engineer.id} value={engineer.id}>{engineer.full_name ?? engineer.name}</MenuItem>)}
        </TextField>
        <TextField select name="priority" label="Priority" defaultValue={row.priority}>{priorities.map((priority) => <MenuItem key={priority} value={priority}>{priority}</MenuItem>)}</TextField>
        <TextField type="number" name="change_request_id" label="Change Request ID (optional)" defaultValue={row.change_request_id} InputLabelProps={{ shrink: true }} inputProps={{ min: 1 }} />
        <FormControlLabel label="Blocks release" control={<Checkbox name="blocks_release" defaultChecked={row.blocks_release} />} />
        <TextField name="public_summary" label="Client portal summary" defaultValue={row.public_summary} multiline
          helperText="Leave blank to keep this bug internal. Write a customer-facing summary to publish it." inputProps={{ maxLength: 500 }} />
        <Button type="submit" variant="contained" disabled={save.isPending} sx={{ alignSelf: "start" }}>Save triage</Button>
      </Stack>
    </Paper>}
    {row.next_statuses.length > 0 && <Paper variant="outlined" sx={{ p: 2 }} component="form" key={`transition:${row.version}`} onSubmit={(event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      save.mutate({ path: "transition", data: { version: row.version, status: form.get("status"), note: String(form.get("note")).trim() || null } });
    }}>
      <Stack gap={1.5}>
        <Typography variant="h6">Move bug</Typography>
        <TextField required select name="status" label="Next status" defaultValue={row.next_statuses[0]}>
          {row.next_statuses.map((status) => <MenuItem key={status} value={status}>{bugLanes[status]}</MenuItem>)}
        </TextField>
        <TextField name="note" label="Fix or verification note" multiline helperText="Required when submitting a fix or recording a retest." />
        <Button type="submit" variant="contained" disabled={save.isPending} sx={{ alignSelf: "start" }}>Move bug</Button>
      </Stack>
    </Paper>}
    {row.can_manage && <Paper variant="outlined" sx={{ p: 2 }} component="form" onSubmit={(event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      save.mutate({ path: "tickets", data: { ticket: String(form.get("ticket")).trim() } });
    }}>
      <Stack direction={{ xs: "column", sm: "row" }} gap={1}>
        <TextField required name="ticket" label="Existing ticket number or ID" inputProps={{ maxLength: 40 }} />
        <Button type="submit" variant="outlined" disabled={save.isPending}>Link ticket</Button>
      </Stack>
    </Paper>}
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack gap={1.5}>
        <Typography variant="h6">History</Typography>
        {row.history.map((item) => <Box key={item.id}>
          <Typography fontWeight={700}>{bugLanes[item.status]} · {item.actor}</Typography>
          <Typography variant="caption">{new Date(item.created_at).toLocaleString()}</Typography>
          {item.note && <Typography sx={{ whiteSpace: "pre-wrap" }}>{item.note}</Typography>}
        </Box>)}
      </Stack>
    </Paper>
  </Stack>;
}
