import { Alert, Box, Button, Checkbox, CircularProgress, FormControlLabel, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";

type Counts = { tickets: number; opened: number; resolved: number; closed: number };
type TicketRow = {
  id: number;
  number: string;
  subject: string;
  client: string;
  branch: string | null;
  contract_name: string | null;
  contract_number: string | null;
  priority: string;
  status: string | null;
  created_at: string;
  resolved_at: string | null;
  closed_at: string | null;
  resolution: string | null;
};
type Activity = {
  totals: Counts;
  clients: Array<Counts & { id: number; name: string }>;
  branches: Array<Counts & { id: number | null; client_id: number; client: string; name: string | null }>;
  branch_options: Array<{ id: number; name: string; client: string }>;
  tickets: TicketRow[];
};
const endpoint = "/reports/client-ticket-activity";
const pageSize = 25;
const metrics = ["tickets", "opened", "resolved", "closed"] as const;

export function ClientTicketActivity({ clientId, from, to, canExport }: {
  clientId: number;
  from: string;
  to: string;
  canExport: boolean;
}) {
  const { t } = useTranslation();
  const [includeSubs, setIncludeSubs] = useState(false);
  const [branchId, setBranchId] = useState("");
  const period = `${from}/${to}`;
  const [pagination, setPagination] = useState({ period, page: 0 });
  const page = pagination.period === period ? pagination.page : 0;
  const setPage = (next: number) => setPagination({ period, page: next });
  const params = {
    client_id: clientId, date_from: from, date_to: to,
    include_sub_clients: includeSubs, branch_id: branchId || undefined,
  };
  const validDates = Boolean(from && to && from <= to);
  const report = useQuery({
    queryKey: ["client-ticket-activity", params, page],
    queryFn: async ({ signal }) => (await api.get<Activity>(endpoint, {
      params: { ...params, offset: page * pageSize, limit: pageSize }, signal,
    })).data,
    enabled: validDates,
  });
  const download = useMutation({
    mutationFn: async (format: "xlsx" | "pdf" | "docx") => {
      const response = await api.get<Blob>(`${endpoint}/export/${format}`, { params, responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Client-${clientId}-Ticket-Activity-${from}-${to}.${format}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });
  const data = report.data;
  const table = (kind: "clients" | "branches") => {
    const rows = kind === "clients" ? (data?.clients ?? []).map((row) => ({ ...row, client_id: row.id, client: row.name })) : data?.branches ?? [];
    return (
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="subtitle1" fontWeight={700}>{t(`clientTicketActivity.${kind}`)}</Typography>
        <TableContainer sx={{ maxHeight: 320 }}>
          <Table size="small" stickyHeader>
            <TableHead><TableRow>
              <TableCell>{t("clientTicketActivity.client")}</TableCell>
              {kind === "branches" && <TableCell>{t("clientTicketActivity.branch")}</TableCell>}
              {metrics.map((metric) => <TableCell key={metric} align="right">{t(`clientTicketActivity.${metric}`)}</TableCell>)}
            </TableRow></TableHead>
            <TableBody>{rows.map((row) => (
              <TableRow key={row.id ?? `unassigned-${row.client_id}`}>
                <TableCell>{row.client}</TableCell>
                {kind === "branches" && <TableCell>{row.name ?? t("clientTicketActivity.noBranch")}</TableCell>}
                {metrics.map((metric) => <TableCell key={metric} align="right">{row[metric]}</TableCell>)}
              </TableRow>
            ))}</TableBody>
          </Table>
        </TableContainer>
      </Box>
    );
  };
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
      <Stack spacing={2}>
        <Box>
          <Typography component="h2" variant="h6" fontWeight={800}>{t("clientTicketActivity.title")}</Typography>
          <Typography variant="body2" color="text.secondary">{t("clientTicketActivity.periodHelp")}</Typography>
        </Box>
        <Stack direction={{ xs: "column", md: "row" }} gap={1.5} alignItems={{ md: "center" }}>
          <FormControlLabel
            control={<Checkbox checked={includeSubs} onChange={(_, checked) => {
              setIncludeSubs(checked);
              setBranchId("");
              setPage(0);
            }} />}
            label={t("clientTicketActivity.includeSubs")}
          />
          <TextField
            select size="small" label={t("clientTicketActivity.branch")} sx={{ minWidth: 220 }}
            value={data ? branchId : ""} disabled={!data}
            onChange={(event) => { setBranchId(event.target.value); setPage(0); }}
          >
            <MenuItem value="">{t("clientTicketActivity.allBranches")}</MenuItem>
            {data?.branch_options.map((branch) => (
              <MenuItem key={branch.id} value={String(branch.id)}>
                {includeSubs ? `${branch.client} / ${branch.name}` : branch.name}
              </MenuItem>
            ))}
          </TextField>
          {canExport && (
            <Stack direction="row" flexWrap="wrap" gap={1}>
              {([["xlsx", "Excel"], ["pdf", "PDF"], ["docx", "Word"]] as const).map(([format, label]) => (
                <Button key={format} variant="outlined" size="small" disabled={!data || download.isPending}
                  onClick={() => download.mutate(format)}>{t("clientTicketActivity.export", { format: label })}</Button>
              ))}
            </Stack>
          )}
        </Stack>
        {!validDates && <Alert severity="info">{t("clientTicketActivity.invalidDates")}</Alert>}
        {report.isLoading && <CircularProgress size={26} aria-label={t("clientTicketActivity.title")} />}
        {report.isError && <Alert severity="error">{apiErrorMessage(report.error, t("clientTicketActivity.loadFailed"))}</Alert>}
        {download.isError && <Alert severity="error">{t("clientTicketActivity.exportFailed")}</Alert>}
        {data && <>
          <Stack direction="row" flexWrap="wrap" gap={2}>
            {metrics.map((metric) => (
              <Paper key={metric} variant="outlined" sx={{ p: 1.5, minWidth: 125 }}>
                <Typography variant="caption" color="text.secondary">{t(`clientTicketActivity.${metric}`)}</Typography>
                <Typography variant="h5" fontWeight={750}>{data.totals[metric]}</Typography>
              </Paper>
            ))}
          </Stack>
          {table("clients")}
          {table("branches")}
          <Typography variant="subtitle1" fontWeight={700}>{t("clientTicketActivity.details")}</Typography>
          {!data.tickets.length ? <Typography color="text.secondary">{t("clientTicketActivity.empty")}</Typography> : (
            <TableContainer>
              <Table size="small" sx={{ minWidth: 920 }}>
                <TableHead><TableRow>
                  {["number", "subject", "client", "branch", "contract", "priority", "status", "opened", "resolved", "closed"].map((key) => (
                    <TableCell key={key}>{t(`clientTicketActivity.${key}`)}</TableCell>
                  ))}
                </TableRow></TableHead>
                <TableBody>{data.tickets.map((ticket) => (
                  <TableRow key={ticket.id}>
                    <TableCell><Button component={Link} to={`/tickets/${ticket.id}`} size="small">{ticket.number}</Button></TableCell>
                    <TableCell sx={{ minWidth: 220 }}>
                      {ticket.subject}
                      {ticket.resolution && (
                        <Typography variant="caption" component="p" color="text.secondary">
                          {t("clientTicketActivity.resolution", { text: ticket.resolution })}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>{ticket.client}</TableCell>
                    <TableCell>{ticket.branch ?? t("clientTicketActivity.noBranch")}</TableCell>
                    <TableCell>{[ticket.contract_name, ticket.contract_number].filter(Boolean).join(" / ") || "-"}</TableCell>
                    <TableCell>{ticket.priority}</TableCell>
                    <TableCell>{ticket.status ?? "-"}</TableCell>
                    <TableCell>{ticket.created_at}</TableCell>
                    <TableCell>{ticket.resolved_at ?? "-"}</TableCell>
                    <TableCell>{ticket.closed_at ?? "-"}</TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
            </TableContainer>
          )}
          {data.totals.tickets > pageSize && (
            <Stack direction="row" gap={1} alignItems="center">
              <Button disabled={page === 0} onClick={() => setPage(page - 1)}>{t("ticketsList.previous")}</Button>
              <Typography variant="body2">{t("clientTicketActivity.page", { page: page + 1, pages: Math.ceil(data.totals.tickets / pageSize) })}</Typography>
              <Button disabled={(page + 1) * pageSize >= data.totals.tickets} onClick={() => setPage(page + 1)}>{t("ticketsList.next")}</Button>
            </Stack>
          )}
        </>}
      </Stack>
    </Paper>
  );
}
