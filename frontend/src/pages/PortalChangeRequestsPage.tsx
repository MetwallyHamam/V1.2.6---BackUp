import { Add } from "@mui/icons-material";
import {
  Alert, Button, Chip, LinearProgress, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TablePagination, TableRow, TextField, Typography,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useDeferredValue, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { SemanticLink } from "../components/SemanticLink";

type ChangeRequest = {
  id: number;
  ticket_number: string;
  subject: string;
  client_name: string;
  change_status: string;
  updated_at: string;
};
const pageSize = 25;

export function PortalChangeRequestsPage() {
  const { t, i18n } = useTranslation();
  const { hasPermission } = useAuth();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const query = useDeferredValue(search.trim());
  const requests = useQuery({
    queryKey: ["portal-change-requests", query, page],
    queryFn: async ({ signal }) => (await api.get<{ items: ChangeRequest[]; total: number }>("/portal/change-requests", {
      params: { search: query || undefined, limit: pageSize, offset: page * pageSize }, signal,
    })).data,
  });
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium", timeStyle: "short" });

  return (
    <Paper sx={{ p: { xs: 2, md: 3 } }}>
      <Stack spacing={2}>
        <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }} justifyContent="space-between" gap={1}>
          <Typography variant="h4" component="h1">{t("portalChangeRequests.title")}</Typography>
          {hasPermission("ticket.create") && <Button component={Link} to="/portal/change-requests/create"
            variant="contained" startIcon={<Add />}>{t("portalChangeRequests.create")}</Button>}
        </Stack>
        <TextField size="small" label={t("portalChangeRequests.search")} value={search} inputProps={{ maxLength: 100 }}
          sx={{ maxWidth: 420 }} onChange={(event) => { setSearch(event.target.value); setPage(0); }} />
        {requests.isPending && <LinearProgress aria-label={t("portalChangeRequests.title")} />}
        {requests.isError && <Alert severity="error">{t("portalChangeRequests.loadFailed")}</Alert>}
        {requests.data?.items.length === 0 && <Typography color="text.secondary">{t("portalChangeRequests.noMatches")}</Typography>}
        {!!requests.data?.items.length && <>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  {["number", "subject", "client", "status", "updated"].map((column) => (
                    <TableCell key={column}>{t(`portalChangeRequests.columns.${column}`)}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {requests.data.items.map((request) => (
                  <TableRow key={request.id} hover>
                    <TableCell>
                      <SemanticLink to={`/portal/change-requests/${request.id}`} data-technical-text="true">
                        {request.ticket_number}
                      </SemanticLink>
                    </TableCell>
                    <TableCell>{request.subject}</TableCell>
                    <TableCell>{request.client_name}</TableCell>
                    <TableCell><Chip size="small" label={t(`portalChangeRequests.status.${request.change_status}`, {
                      defaultValue: request.change_status.replaceAll("_", " "),
                    })} /></TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{date.format(new Date(request.updated_at))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination component="div" count={requests.data.total} page={page} rowsPerPage={pageSize}
            rowsPerPageOptions={[]} onPageChange={(_, next) => setPage(next)} />
        </>}
      </Stack>
    </Paper>
  );
}
