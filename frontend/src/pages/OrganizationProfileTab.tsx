import { Download } from "@mui/icons-material";
import {
  Alert, Autocomplete, Box, Button, Checkbox, FormControlLabel, Link, MenuItem, Paper,
  Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow,
  TextField, Typography,
} from "@mui/material";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { serverDateInput } from "../utils/serverTime";

type Organization = { id: number; code: string; name: string };
type Client = Organization & { active: boolean };
type Metrics = {
  tickets: number; closed: number; sla_eligible: number; sla_breaches: number; sla_percent: number | null;
  sla_target_minutes: number; sla_used_minutes: number; minutes: number; hours: Record<string, number>;
  estimated: boolean; deliveries: number; uat: number; deployments: number; open_changes: number;
  contracts: number;
};
type Report = {
  organization: Organization; date_from: string; date_to: string; contract_as_of: string;
  summary: Metrics & { warranties_due: number }; clients: Array<Client & Metrics>; excluded: Client[];
  contracts: Array<{ id: number; number: string; name: string; type: string | null; end_date: string; client_ids: number[] }>;
};
type Scope = {
  organization_id: number; date_from: string; date_to: string; selection: "all" | "include" | "exclude";
  client_ids: number[]; include_inactive: boolean;
};
type ExportFormat = "docx" | "xlsx" | "pdf";

const endpoint = "/reports/organization-profile";
const hours = (minutes: number) => `${(minutes / 60).toLocaleString(undefined, { maximumFractionDigits: 1 })} h`;
const compliance = (percent: number | null) => percent === null ? "—" : `${percent}%`;
const sortFields = { name: "Client name", minutes: "Working hours", tickets: "Ticket volume", sla_breaches: "SLA breaches" } as const;

export function OrganizationProfileTab() {
  const { hasPermission } = useAuth();
  const today = serverDateInput();
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [from, setFrom] = useState(`${today.slice(0, 8)}01`);
  const [to, setTo] = useState(today);
  const [selection, setSelection] = useState<Scope["selection"]>("all");
  const [chosen, setChosen] = useState<Client[]>([]);
  const [inactive, setInactive] = useState(false);
  const [section, setSection] = useState<"summary" | "details">("summary");
  const [sort, setSort] = useState<keyof typeof sortFields>("name");
  const [page, setPage] = useState(0);
  const [submitted, setSubmitted] = useState<Scope | null>(null);
  const [format, setFormat] = useState<ExportFormat>("docx");
  const organizations = useQuery({
    queryKey: ["organization-report-options"],
    queryFn: ({ signal }) => api.get<Organization[]>(`${endpoint}/organizations`, { signal }).then(response => response.data),
  });
  const members = useQuery({
    queryKey: ["organization-report-clients", organization?.id],
    enabled: !!organization,
    queryFn: ({ signal }) => api.get<Client[]>(`${endpoint}/clients`, {
      signal, params: { organization_id: organization?.id },
    }).then(response => response.data),
  });
  const report = useQuery({
    queryKey: ["organization-report", submitted],
    enabled: !!submitted,
    queryFn: ({ signal }) => api.post<Report>(endpoint, submitted, { signal }).then(response => response.data),
  });
  const download = useMutation({
    mutationFn: async (detail: "summary" | "detailed") => {
      if (!submitted) return;
      const response = await api.post(`${endpoint}/export`, { ...submitted, detail, format }, { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Organization-${submitted.organization_id}-${submitted.date_from}-${submitted.date_to}-${detail}.${format}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });
  const current: Scope | null = organization ? {
    organization_id: organization.id, date_from: from, date_to: to, selection,
    client_ids: selection === "all" ? [] : chosen.map(client => client.id).sort((a, b) => a - b),
    include_inactive: inactive,
  } : null;
  const scopeChanged = JSON.stringify(current) !== JSON.stringify(submitted);
  const available = (members.data ?? []).filter(client => inactive || client.active);
  const count = selection === "all" ? available.length
    : selection === "include" ? chosen.length : available.length - chosen.length;
  const data = report.data;
  const summary = data?.summary;
  const ordered = [...(data?.clients ?? [])].sort((left, right) =>
    sort === "name" ? left.name.localeCompare(right.name) : right[sort] - left[sort] || left.name.localeCompare(right.name));
  const cards = summary ? [
    ["Working hours", hours(summary.minutes)], ["Tickets", summary.tickets.toLocaleString()],
    ["SLA compliance", compliance(summary.sla_percent)], ["SLA breaches", summary.sla_breaches.toLocaleString()],
    ["Delivered projects", summary.deliveries.toLocaleString()], ["Open change requests", summary.open_changes.toLocaleString()],
    ["Current contracts", summary.contracts.toLocaleString()], ["Warranties expiring in 30 days", summary.warranties_due.toLocaleString()],
  ] : [];
  return (
    <Stack spacing={2.5}>
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderTop: 3, borderTopColor: "primary.main" }}>
        <Stack spacing={2} component="form" onSubmit={event => {
          event.preventDefault();
          if (current) { setPage(0); setSubmitted(current); }
        }}>
          <Typography variant="h5" component="h2">Organization Profile</Typography>
          <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "2fr 1fr 1fr" } }}>
            <Autocomplete options={organizations.data ?? []} value={organization} loading={organizations.isFetching}
              getOptionLabel={option => `${option.name} · ${option.code}`} isOptionEqualToValue={(a, b) => a.id === b.id}
              onChange={(_, value) => { setOrganization(value); setChosen([]); }}
              renderInput={params => <TextField {...params} size="small" label="Organization" required />} />
            <TextField type="date" size="small" label="From" required value={from}
              onChange={event => setFrom(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
            <TextField type="date" size="small" label="To" required value={to} error={to < from}
              onChange={event => setTo(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          </Box>
          <Stack direction={{ xs: "column", md: "row" }} gap={1.5} alignItems={{ md: "center" }}>
            <TextField size="small" select label="Clients" value={selection} sx={{ minWidth: { md: 240 } }}
              onChange={event => { setSelection(event.target.value as Scope["selection"]); setChosen([]); }}>
              <MenuItem value="all">All eligible clients</MenuItem>
              <MenuItem value="include">Selected clients only</MenuItem>
              <MenuItem value="exclude">All except selected clients</MenuItem>
            </TextField>
            {selection !== "all" && <Autocomplete multiple options={available} value={chosen} fullWidth size="small" limitTags={2}
              filterSelectedOptions isOptionEqualToValue={(a, b) => a.id === b.id}
              getOptionLabel={option => `${option.name} · ${option.code}${option.active ? "" : " (inactive)"}`}
              onChange={(_, value) => setChosen(value)}
              renderInput={params => <TextField {...params} label={selection === "include" ? "Include clients" : "Exclude clients"} />} />}
            <FormControlLabel sx={{ flexShrink: 0 }} label="Include inactive clients" control={<Checkbox checked={inactive}
              onChange={(_, value) => { setInactive(value); if (!value) setChosen(items => items.filter(item => item.active)); }} />} />
          </Stack>
          <Stack direction={{ xs: "column", sm: "row" }} gap={1.5} alignItems={{ sm: "center" }}>
            <Button type="submit" variant="contained" disabled={!organization || !count || !from || !to || to < from || report.isFetching}>
              {report.isFetching ? "Generating report…" : "Generate report"}
            </Button>
            {organization && !members.isFetching && <Typography variant="body2" color="text.secondary">{count} clients selected</Typography>}
          </Stack>
          {(organizations.isError || members.isError || report.isError || download.isError) && (
            <Alert severity="error">{apiErrorMessage(report.error ?? download.error ?? members.error ?? organizations.error, "Unable to load the organization report.")}</Alert>
          )}
        </Stack>
      </Paper>
      {data && summary && (
        <Stack spacing={2.5}>
          <Stack direction={{ xs: "column", md: "row" }} gap={1.5} justifyContent="space-between">
            <Box>
              <Typography variant="h6">{data.organization.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {data.date_from} to {data.date_to} · {data.clients.length} included · {data.excluded.length} excluded
              </Typography>
            </Box>
            {hasPermission("report.export") && <Stack direction={{ xs: "column", sm: "row" }} gap={1}>
              <TextField select size="small" label="Export format" value={format} sx={{ minWidth: 130 }}
                onChange={event => setFormat(event.target.value as ExportFormat)}>
                <MenuItem value="docx">Word</MenuItem>
                <MenuItem value="xlsx">Excel</MenuItem>
                <MenuItem value="pdf">PDF</MenuItem>
              </TextField>
              <Button variant="outlined" startIcon={<Download />} disabled={scopeChanged || download.isPending} onClick={() => download.mutate("summary")}>Export summary</Button>
              <Button variant="outlined" startIcon={<Download />} disabled={scopeChanged || download.isPending} onClick={() => download.mutate("detailed")}>Export details</Button>
            </Stack>}
          </Stack>
          {scopeChanged && <Alert severity="info">Generate the report to apply your updated selection.</Alert>}
          <Stack direction="row" gap={1}>
            <Button variant={section === "summary" ? "contained" : "outlined"} aria-pressed={section === "summary"} onClick={() => setSection("summary")}>Summary</Button>
            <Button variant={section === "details" ? "contained" : "outlined"} aria-pressed={section === "details"} onClick={() => setSection("details")}>Client details</Button>
          </Stack>
          {section === "summary" ? (
            <Stack spacing={2}>
              <Paper variant="outlined" sx={{ display: "grid", gap: 2, p: 2.5, gridTemplateColumns: { xs: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" } }}>
                {cards.map(([label, value]) => <Box key={label}>
                  <Typography variant="caption" color="text.secondary">{label}</Typography>
                  <Typography variant="h6">{value}</Typography>
                </Box>)}
              </Paper>
              <Paper variant="outlined" sx={{ p: 2.5 }}>
                <Typography variant="h6">Working hours by activity</Typography>
                <Box sx={{ mt: 1, display: "grid", gap: 1, gridTemplateColumns: { xs: "repeat(2, 1fr)", lg: "repeat(6, 1fr)" } }}>
                  {Object.entries(summary.hours).map(([activity, minutes]) => <Box key={activity}>
                    <Typography variant="caption" sx={{ textTransform: "capitalize" }}>{activity.toLowerCase().replaceAll("_", " ")}</Typography>
                    <Typography>{hours(minutes)}</Typography>
                  </Box>)}
                </Box>
                {summary.estimated && <Typography variant="caption" color="text.secondary">Includes estimated historical worklogs.</Typography>}
              </Paper>
              <Typography variant="body2" color="text.secondary">
                {summary.sla_eligible.toLocaleString()} SLA-eligible tickets · SLA target {hours(summary.sla_target_minutes)} · Used {hours(summary.sla_used_minutes)} ·
                {" "}{summary.uat} UAT cycles · {summary.deployments} deployments · Contracts as of {data.contract_as_of}
              </Typography>
            </Stack>
          ) : (
            <Stack spacing={2}>
              <TextField select size="small" label="Sort clients" value={sort} sx={{ alignSelf: "flex-start", minWidth: 175 }}
                onChange={event => { setSort(event.target.value as keyof typeof sortFields); setPage(0); }}>
                {Object.entries(sortFields).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
              </TextField>
              <Paper variant="outlined">
                <TableContainer><Table size="small" aria-label="Organization client breakdown">
                  <TableHead><TableRow>{["Client", "Hours", "Tickets", "SLA", "Breaches", "Deliveries", "Open changes", "Contracts"].map(label =>
                    <TableCell key={label}>{label}</TableCell>)}</TableRow></TableHead>
                  <TableBody>{ordered.slice(page * 25, (page + 1) * 25).map(client => (
                    <TableRow hover key={client.id}>
                      <TableCell><Link component={RouterLink} to={`/clients/${client.id}/profile?date_from=${data.date_from}&date_to=${data.date_to}`}>{client.name} · {client.code}</Link></TableCell>
                      <TableCell>{hours(client.minutes)}</TableCell><TableCell>{client.tickets}</TableCell><TableCell>{compliance(client.sla_percent)}</TableCell>
                      <TableCell>{client.sla_breaches}</TableCell><TableCell>{client.deliveries}</TableCell>
                      <TableCell>{client.open_changes}</TableCell><TableCell>{client.contracts}</TableCell>
                    </TableRow>
                  ))}</TableBody>
                </Table></TableContainer>
                <TablePagination component="div" count={ordered.length} page={page} rowsPerPage={25} rowsPerPageOptions={[25]} onPageChange={(_, value) => setPage(value)} />
              </Paper>
              {!!data.contracts.length && <TableContainer component={Paper} variant="outlined">
                <Table size="small" aria-label="Current contracts and warranties">
                  <TableHead><TableRow>{["Contract", "Type", "Expiry", "Included clients"].map(label => <TableCell key={label}>{label}</TableCell>)}</TableRow></TableHead>
                  <TableBody>{data.contracts.map(contract => <TableRow key={contract.id}>
                    <TableCell>{contract.number} · {contract.name}</TableCell><TableCell>{contract.type ?? "—"}</TableCell>
                    <TableCell>{contract.end_date}</TableCell><TableCell>{contract.client_ids.length}</TableCell>
                  </TableRow>)}</TableBody>
                </Table>
              </TableContainer>}
              {!!data.excluded.length && <Box component="details">
                <Typography component="summary" variant="subtitle2">Excluded clients ({data.excluded.length})</Typography>
                <Typography variant="body2" color="text.secondary">{data.excluded.map(client => `${client.name} (${client.code})`).join(", ")}</Typography>
              </Box>}
            </Stack>
          )}
        </Stack>
      )}
    </Stack>
  );
}
