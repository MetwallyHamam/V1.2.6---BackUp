import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api, apiErrorMessage } from "../api/client";
import { SemanticLink } from "./SemanticLink";
import { serverDateInput } from "../utils/serverTime";

const categories = {
  SUPPORT: "Support",
  MEETINGS: "Meetings",
  CUSTOMIZATION: "Customization",
  IMPLEMENTATION: "Implementation",
  DEVELOPMENT: "Development",
  INVESTIGATION: "Investigation",
};
const sources = {
  TICKET_WORKLOGS: "Approved ticket and change request worklogs",
  OPERATIONS: "Completed client operations",
  WORK_ASSIGNMENTS: "Work assignments",
  DEPLOYMENTS: "Deployment time",
  UAT: "Internal UAT time",
  MANUAL: "Manual activities",
  HISTORICAL: "Confirmed historical totals",
  ESTIMATED: "Estimated monthly allocations",
};
type Category = keyof typeof categories;
type WorkingHoursEntry = {
  source: keyof typeof sources;
  minutes: number;
  work_date: string | null;
  reference: string | null;
  description: string | null;
  ticket_id: number | null;
};
type WorkingHours = {
  total_minutes: number;
  change_request_minutes?: number;
  categories: Record<Category, number>;
  historical: boolean;
  estimated?: boolean;
  sources?: Partial<Record<keyof typeof sources, number>>;
  historical_excluded_through: string[];
  pending_historical_worklogs?: { minutes: number; worklogs: number };
  entries?: WorkingHoursEntry[];
};

function duration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

export function ClientWorkingHours({ clientId, portal = false, canRecord = false, dateFrom, dateTo }: {
  clientId: number;
  portal?: boolean;
  canRecord?: boolean;
  dateFrom?: string;
  dateTo?: string;
}) {
  const today = serverDateInput();
  const [portalFrom, setPortalFrom] = useState(`${today.slice(0, 4)}-01-01`);
  const [portalTo, setPortalTo] = useState(today);
  const localPeriod = portal && dateFrom === undefined && dateTo === undefined;
  const from = localPeriod ? portalFrom : dateFrom ?? "";
  const to = localPeriod ? portalTo : dateTo ?? "";
  const validPeriod = Boolean(from && to && from <= to);
  const [displayForm, setDisplayForm] = useState(false);
  const [detailCategory, setDetailCategory] = useState<Category | null>(null);
  const cache = useQueryClient();
  const key = ["client-working-hours", portal, clientId, from, to];
  const clientPath = `/clients/${clientId}/working-hours`;
  const reportingPath = portal ? "/portal/client-profile/working-hours" : clientPath;
  const periodParams = { client_id: portal ? clientId : undefined, date_from: from, date_to: to };
  const summary = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) => (await api.get<WorkingHours>(
      reportingPath, { params: periodParams, signal },
    )).data,
    enabled: validPeriod,
    retry: false,
  });
  const detail = useQuery({
    queryKey: [...key, detailCategory],
    queryFn: async ({ signal }) => (await api.get<WorkingHours>(
      reportingPath, { params: { ...periodParams, category: detailCategory }, signal },
    )).data,
    enabled: validPeriod && detailCategory !== null,
    retry: false,
  });
  const record = useMutation({
    mutationFn: async (values: FormData) => (await api.post<WorkingHours>(clientPath, {
      work_date: values.get("work_date"),
      category: values.get("category"),
      minutes: Number(values.get("minutes")),
      description: values.get("description"),
    })).data,
    onSuccess: () => {
      setDisplayForm(false);
      void cache.invalidateQueries({ queryKey: ["client-working-hours"] });
    },
  });
  const httpStatus = (summary.error as { response?: { status: number } } | null)?.response?.status;
  if (httpStatus === 403) return null;
  const data = summary.data;
  return (
    <Paper component="section" variant="outlined" sx={{ p: 2.5 }}>
      <Stack gap={2}>
        <Stack direction={{ xs: "column", sm: "row" }} gap={2} alignItems={{ sm: "center" }}>
          <Typography component="h2" variant="h6" flex={1}>Total working hours</Typography>
          {localPeriod && <>
            <TextField type="date" size="small" label="From" value={from} onChange={(event) => setPortalFrom(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }} />
            <TextField type="date" size="small" label="To" value={to} onChange={(event) => setPortalTo(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }} />
          </>}
          {canRecord && data && <Button onClick={() => { record.reset(); setDisplayForm(!displayForm); }}>
            {displayForm ? "Cancel" : "Add activity"}
          </Button>}
        </Stack>
        {!validPeriod && <Typography color="text.secondary">Select a valid start and end date.</Typography>}
        {validPeriod && summary.isPending && <Typography color="text.secondary">Loading working hours…</Typography>}
        {summary.isError && <Alert severity="error" action={
          <Button color="inherit" onClick={() => void summary.refetch()}>Retry</Button>
        }>Working hours could not be loaded.</Alert>}
        {data && <>
          <Typography variant="body2" color="text.secondary">
            Working hours measure time spent on client work. SLA business hours measure how long eligible tickets took to resolve on the SLA calendar.
          </Typography>
          <Typography variant="body2" color="text.secondary">Select a category to see its work records.</Typography>
          <Typography variant="h4" fontWeight={800}>{duration(data.total_minutes)}</Typography>
          {!portal && data.pending_historical_worklogs && (
            <Alert severity="info">
              <Typography fontWeight={700}>
                Historical estimates awaiting review · {duration(data.pending_historical_worklogs.minutes)}
              </Typography>
              <Typography variant="body2">
                {data.pending_historical_worklogs.worklogs} worklogs. Approved estimates will count toward total working hours.
              </Typography>
            </Alert>
          )}
          <Stack direction="row" flexWrap="wrap" columnGap={4} rowGap={1}>
            {(Object.entries(categories) as [Category, string][]).map(([category, label]) => (
              <Button key={category} variant="text" onClick={() => setDetailCategory(category)}
                aria-label={`View ${label} working hours details: ${duration(data.categories[category] ?? 0)}`}
                sx={{ textTransform: "none", justifyContent: "flex-start", minWidth: 84, px: 1 }}>
                <Stack gap={0.5} alignItems="flex-start">
                  <Typography color="text.secondary">{label}</Typography>
                  <Typography fontWeight={700} sx={{ textDecoration: "underline", textUnderlineOffset: 3 }}>
                    {duration(data.categories[category] ?? 0)}
                  </Typography>
                </Stack>
              </Button>
            ))}
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Includes {duration(data.change_request_minutes ?? 0)} of approved Change Request work
          </Typography>
          {data.sources && data.total_minutes > 0 && <Stack gap={0.5}>
            <Typography variant="subtitle2">Where the hours came from</Typography>
            {(Object.entries(sources) as [keyof typeof sources, string][]).map(([source, label]) => {
              const minutes = data.sources?.[source] ?? 0;
              return minutes > 0 && <Typography key={source} variant="body2">{label} · {duration(minutes)}</Typography>;
            })}
          </Stack>}
          {data.historical && <Typography variant="body2" color="text.secondary">
            Includes confirmed historical hours for the selected period.
          </Typography>}
          {data.estimated && <Typography variant="body2" color="text.secondary">
            Includes estimated monthly allocations of confirmed historical hours. Estimates are recorded at month end or on the import date for the final month.
          </Typography>}
          {data.total_minutes === 0 && <Typography variant="body2" color="text.secondary">
            No approved or confirmed working hours for this period.
          </Typography>}
          {data.historical_excluded_through?.map((cutoff) => <Typography key={cutoff} variant="body2" color="text.secondary">
            The imported totals have no daily breakdown. Select {cutoff.slice(0, 4)}-01-01 through {cutoff} to include them.
          </Typography>)}
        </>}
        {displayForm && <Stack component="form" gap={2} onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          record.mutate(new FormData(event.currentTarget));
        }}>
          <Typography variant="body2">Enter confirmed work that is missing from the total.</Typography>
          <Stack direction={{ xs: "column", sm: "row" }} gap={2}>
            <TextField required type="date" name="work_date" label="Work date"
              defaultValue={today >= from && today <= to ? today : undefined}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: {
                min: from, max: to < today ? to : today,
              } }} />
            <TextField select name="category" label="Category" defaultValue="SUPPORT" sx={{ minWidth: 160 }}>
              {Object.entries(categories).map(([value, label]) => (
                <MenuItem key={value} value={value}>{label}</MenuItem>
              ))}
            </TextField>
            <TextField required type="number" name="minutes" label="Minutes worked"
              slotProps={{ htmlInput: { min: 1, max: 1440, step: 1 } }} />
          </Stack>
          <TextField required name="description" label="Work performed" slotProps={{ htmlInput: { maxLength: 500 } }} />
          {record.isError && <Alert severity="error">{apiErrorMessage(record.error, "Activity could not be saved.")}</Alert>}
          <Button type="submit" variant="contained" disabled={record.isPending} sx={{ alignSelf: "flex-start" }}>
            Save activity
          </Button>
        </Stack>}
      </Stack>
      <Dialog open={detailCategory !== null} onClose={() => setDetailCategory(null)} fullWidth maxWidth="md">
        <DialogTitle>{detailCategory ? categories[detailCategory] : ""} working hours</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {from} to {to}
            {detailCategory && detail.data && ` · ${duration(detail.data.categories[detailCategory] ?? 0)}`}
          </Typography>
          {detail.isPending && <Typography>Loading effort details…</Typography>}
          {detail.isError && <Alert severity="error" action={
            <Button color="inherit" onClick={() => void detail.refetch()}>Retry</Button>
          }>Effort details could not be loaded.</Alert>}
          {detail.isSuccess && !detail.data.entries?.length && (
            <Typography color="text.secondary">No recorded effort for this category in the selected period.</Typography>
          )}
          {!!detail.data?.entries?.length && (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Work date</TableCell>
                    <TableCell>Source</TableCell>
                    <TableCell>Reference</TableCell>
                    <TableCell align="right">Time</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {detail.data.entries.map((entry, index) => (
                    <TableRow key={index}>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>{entry.work_date ?? "Historical total"}</TableCell>
                      <TableCell>{sources[entry.source]}</TableCell>
                      <TableCell>
                        {entry.ticket_id && entry.reference ? (
                          <SemanticLink to={`${portal ? "/portal" : ""}/tickets/${entry.ticket_id}`} onClick={() => setDetailCategory(null)}>
                            {entry.reference}
                          </SemanticLink>
                        ) : entry.reference}
                        {entry.description && <Typography variant="body2" color="text.secondary">{entry.description}</Typography>}
                        {!entry.reference && !entry.description && "—"}
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>{duration(entry.minutes)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setDetailCategory(null)}>Close</Button></DialogActions>
      </Dialog>
    </Paper>
  );
}
