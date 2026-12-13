import { ChevronRight, EditOutlined, FilterList, Search } from "@mui/icons-material";
import {
  Box, Button, Chip, Collapse, IconButton, InputAdornment, List, ListItemButton, MenuItem,
  Paper, Stack, TablePagination, TextField, Typography,
} from "@mui/material";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { handoverDateKinds, handoverDates, isFinalizedHandover, withinHandoverDateRange } from "./projectHandoverDates";
import type { HandoverDateKind, HandoverDateRanges } from "./projectHandoverDates";
import type { Handover } from "./ProjectHandoversPage";
import { serverDateInput } from "../utils/serverTime";

const statuses = ["DRAFT", "READY", "DELIVERED", "ACCEPTED", "ON_HOLD"];
const statusColors = { READY: "info", DELIVERED: "success", ACCEPTED: "success", ON_HOLD: "warning" } as const;
const rowColumns = { xs: "minmax(0, 1fr) auto", lg: "minmax(220px, 2fr) repeat(4, minmax(94px, 1fr)) 128px 24px" };

function attentionReasons(row: Handover, dates: ReturnType<typeof handoverDates>, today: string, soon: string) {
  const finalized = isFinalizedHandover(row.current_status);
  const reasons: string[] = [];
  if (row.client_name.trim().toLowerCase() === "millensys test") reasons.push("temporaryClient");
  if (row.current_status === "ON_HOLD") reasons.push("onHold");
  if (row.pending_points?.trim() || row.structured_pending_points.some(point => point.status === "OPEN")) reasons.push("pendingPoints");
  if (finalized && (!dates.delivery || !dates.acceptance)) reasons.push("missingDates");
  if (dates.warrantyEnd && dates.warrantyEnd <= soon) {
    reasons.push(dates.warrantyEnd < today ? "warrantyExpired" : "warrantySoon");
  }
  return reasons;
}

export function ProjectHandoverList({ handovers, onOpen, canEdit, onEdit }: {
  handovers: Handover[];
  onOpen: (handover: Handover) => void;
  canEdit?: (handover: Handover) => boolean;
  onEdit?: (handover: Handover) => void;
}) {
  const { t, i18n } = useTranslation();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [client, setClient] = useState("");
  const [onlyAttention, setOnlyAttention] = useState(false);
  const [dateFiltersOpen, setDateFiltersOpen] = useState(false);
  const [ranges, setRanges] = useState<HandoverDateRanges>({});
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const dateLabel = (kind: HandoverDateKind) => t(`projectHandovers.list.dates.${kind}`);
  const statusLabel = (value: string) => t(`projectHandovers.statuses.${value}`, { defaultValue: value });
  const dateFormatter = new Intl.DateTimeFormat(i18n.resolvedLanguage === "ar" ? "ar-EG" : "en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
  const displayDate = (value: string | null) => {
    const date = value && new Date(`${value}T00:00:00Z`);
    return date && Number.isFinite(date.getTime()) ? dateFormatter.format(date) : "—";
  };
  const clients = useMemo(() => [...new Map(handovers.map(row => [row.client_id, row.client_name]))]
    .sort((a, b) => a[1].localeCompare(b[1])), [handovers]);
  const today = serverDateInput();
  const soon = new Date(Date.parse(today) + 30 * 86_400_000).toISOString().slice(0, 10);
  const datedRows = useMemo(() => handovers.map(row => {
    const dates = handoverDates(row);
    return { row, dates, attention: attentionReasons(row, dates, today, soon) };
  }), [handovers, today, soon]);
  const activeDateCount = handoverDateKinds.filter(kind => ranges[kind]?.from || ranges[kind]?.to).length;
  const invalidRange = (kind: HandoverDateKind) => {
    const range = ranges[kind];
    return Boolean(range?.from && range.to && range.from > range.to);
  };
  const hasInvalidRange = handoverDateKinds.some(invalidRange);
  const hasFilters = Boolean(search.trim() || status || client || activeDateCount || onlyAttention);
  const term = search.trim().toLocaleLowerCase();
  const matching = datedRows.filter(({ row, dates, attention }) =>
    (!status || row.current_status === status) &&
    (!client || String(row.client_id) === client) &&
    (!onlyAttention || attention.length > 0) &&
    (!term || [row.project_number, row.project_name, row.client_name, row.project_manager_name, row.company_project_number]
      .some(value => value?.toLocaleLowerCase().includes(term))) &&
    handoverDateKinds.every(kind => withinHandoverDateRange(dates[kind], ranges[kind])),
  );
  const currentPage = Math.min(page, Math.max(0, Math.ceil(matching.length / pageSize) - 1));
  const visible = matching.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const changeRange = (kind: HandoverDateKind, edge: "from" | "to", value: string) => {
    setRanges(previous => ({ ...previous, [kind]: { from: "", to: "", ...previous[kind], [edge]: value } }));
    setPage(0);
  };
  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setClient("");
    setOnlyAttention(false);
    setRanges({});
    setPage(0);
  };
  return (
    <Paper variant="outlined" sx={{ minWidth: 0, overflow: "hidden", borderTop: 3, borderTopColor: "primary.main" }}>
      <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Box sx={{ display: "grid", gap: 1.25, alignItems: "center", gridTemplateColumns: {
          xs: "minmax(0, 1fr)", sm: "minmax(0, 1fr) minmax(0, 1fr)", lg: "minmax(190px, 2fr) minmax(115px, 1fr) minmax(130px, 1fr) auto auto auto",
        } }}>
          <TextField size="small" label={t("projectHandovers.list.search")} value={search}
            onChange={event => { setSearch(event.target.value); setPage(0); }}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> } }} />
          <TextField select size="small" label={t("projectHandovers.status")} value={status}
            onChange={event => { setStatus(event.target.value); setPage(0); }}>
            <MenuItem value="">{t("projectHandovers.list.allStatuses")}</MenuItem>
            {statuses.map(value => <MenuItem key={value} value={value}>{statusLabel(value)}</MenuItem>)}
          </TextField>
          <TextField select size="small" label={t("projectHandovers.client")} value={client}
            onChange={event => { setClient(event.target.value); setPage(0); }}>
            <MenuItem value="">{t("projectHandovers.list.allClients")}</MenuItem>
            {clients.map(([id, name]) => <MenuItem key={id} value={String(id)}>{name}</MenuItem>)}
          </TextField>
          <Button variant={dateFiltersOpen || activeDateCount ? "contained" : "outlined"} disableElevation
            startIcon={<FilterList />} aria-expanded={dateFiltersOpen} aria-controls="handover-date-filters"
            onClick={() => setDateFiltersOpen(value => !value)}>
            {activeDateCount
              ? t("projectHandovers.list.activeDateFilters", { count: activeDateCount })
              : t("projectHandovers.list.dateFilters")}
          </Button>
          <Button variant={onlyAttention ? "contained" : "outlined"} disableElevation aria-pressed={onlyAttention}
            onClick={() => { setOnlyAttention(value => !value); setPage(0); }}>
            {t("projectHandovers.list.attention.filter")}
          </Button>
          <Button disabled={!hasFilters} onClick={clearFilters}>{t("projectHandovers.list.clearFilters")}</Button>
        </Box>
        <Collapse in={dateFiltersOpen} id="handover-date-filters">
          <Box sx={{ pt: 2, display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" } }}>
            {handoverDateKinds.map(kind => (
              <Box component="fieldset" key={kind} sx={{ m: 0, minWidth: 0, p: 1.25, border: 1, borderColor: "divider", borderRadius: 1 }}>
                <Typography component="legend" variant="subtitle2" sx={{ px: 0.5 }}>{dateLabel(kind)}</Typography>
                <Stack direction="row" gap={1}>
                  {(["from", "to"] as const).map(edge => (
                    <TextField key={edge} fullWidth size="small" type="date" error={invalidRange(kind)}
                      label={t(`projectHandovers.list.${edge}`, { date: dateLabel(kind) })}
                      value={ranges[kind]?.[edge] ?? ""} onChange={event => changeRange(kind, edge, event.target.value)}
                      slotProps={{ inputLabel: { shrink: true } }} sx={{ minWidth: 0 }} />
                  ))}
                </Stack>
                {invalidRange(kind) && (
                  <Typography variant="caption" color="error" role="alert">{t("projectHandovers.list.invalidRange")}</Typography>
                )}
              </Box>
            ))}
          </Box>
        </Collapse>
      </Box>
      <Box sx={{ px: { xs: 2, sm: 2.5 }, py: 1, bgcolor: "action.hover", borderBlock: 1, borderColor: "divider" }}>
        <Typography variant="subtitle2" aria-live="polite">
          {t("projectHandovers.list.results", { count: matching.length })}
        </Typography>
      </Box>
      <Box aria-hidden sx={{ display: { xs: "none", lg: "grid" }, gridTemplateColumns: rowColumns,
        columnGap: 1.5, px: 2.5, py: 1, borderBottom: 1, borderColor: "divider", color: "text.secondary" }}>
        <Typography variant="caption" fontWeight={700}>{t("projectHandovers.list.project")}</Typography>
        {handoverDateKinds.map(kind => <Typography key={kind} variant="caption" fontWeight={700}>{dateLabel(kind)}</Typography>)}
        <Typography variant="caption" fontWeight={700}>{t("projectHandovers.status")}</Typography>
      </Box>
      {visible.length > 0 ? (
        <List disablePadding aria-label={t("projectHandovers.title")}>
          {visible.map(({ row, dates, attention }) => (
            <Box component="li" key={row.id} sx={{ position: "relative" }}>
            <ListItemButton divider onClick={() => onOpen(row)}
              sx={{ display: "grid", gridTemplateColumns: rowColumns, columnGap: 1.5, rowGap: 0.75,
                px: { xs: 2, sm: 2.5 }, py: 1.35, alignItems: "center" }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2" fontWeight={700} sx={{ overflowWrap: "anywhere" }}>{row.project_name}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
                  {row.project_number} · {row.client_name}
                  {row.products.length > 0 && ` · ${t(isFinalizedHandover(row.current_status)
                    ? "projectHandovers.scopeDeliverySummary" : "projectHandovers.reviewFlow.reportedSummary", {
                    delivered: row.products.filter(item => item.delivery_status === "DELIVERED").length,
                    total: row.products.length,
                  })}`}
                </Typography>
                {attention.length > 0 && (
                  <Typography variant="caption" color="warning.main" component="div">
                    {attention.map(reason => t(`projectHandovers.list.attention.${reason}`)).join(" · ")}
                  </Typography>
                )}
              </Box>
              <Chip size="small" label={statusLabel(row.current_status)}
                color={statusColors[row.current_status as keyof typeof statusColors] ?? "default"}
                variant="outlined" sx={{ gridColumn: { xs: 2, lg: 6 }, gridRow: 1, justifySelf: "start",
                  marginInlineEnd: canEdit?.(row) ? { xs: 4, lg: 0 } : 0 }} />
              {handoverDateKinds.map((kind, index) => (
                <Box key={kind} sx={{ display: { xs: "none", lg: "block" }, gridColumn: index + 2, gridRow: 1 }}>
                  <Typography variant="body2" aria-label={`${dateLabel(kind)}: ${displayDate(dates[kind])}`}>
                    {displayDate(dates[kind])}
                  </Typography>
                </Box>
              ))}
              <Box sx={{ display: { xs: "grid", lg: "none" }, gridColumn: "1 / -1", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 0.5 }}>
                {handoverDateKinds.map(kind => (
                  <Box key={kind}>
                    <Typography variant="caption" color="text.secondary" component="div">{dateLabel(kind)}</Typography>
                    <Typography variant="caption">{displayDate(dates[kind])}</Typography>
                  </Box>
                ))}
              </Box>
              {!canEdit?.(row) && <ChevronRight fontSize="small" sx={{ display: { xs: "none", lg: "block" }, gridColumn: 7, gridRow: 1,
                color: "text.secondary", transform: theme => theme.direction === "rtl" ? "scaleX(-1)" : undefined }} />}
            </ListItemButton>
            {onEdit && canEdit?.(row) && (
              <IconButton aria-label={t("projectHandovers.list.editNamed", { project: row.project_number })}
                title={t("projectHandovers.editProject")} size="small" onClick={() => onEdit(row)}
                sx={{ position: "absolute", insetInlineEnd: { xs: 10, sm: 18 }, top: { xs: 13, lg: "50%" },
                  transform: { lg: "translateY(-50%)" } }}>
                <EditOutlined fontSize="small" />
              </IconButton>
            )}
            </Box>
          ))}
        </List>
      ) : (
        <Box sx={{ p: 3, textAlign: "center" }}>
          <Typography color="text.secondary">
            {t(hasInvalidRange ? "projectHandovers.list.invalidRange" : "projectHandovers.list.noMatches")}
          </Typography>
        </Box>
      )}
      <TablePagination component="div" count={matching.length} page={currentPage} rowsPerPage={pageSize}
        rowsPerPageOptions={[10, 25, 50]} onPageChange={(_, newPage) => setPage(newPage)}
        onRowsPerPageChange={event => { setPageSize(Number(event.target.value)); setPage(0); }}
        labelRowsPerPage={t("projectHandovers.list.rowsPerPage")}
        labelDisplayedRows={({ from, to, count }) => t("projectHandovers.list.pageRange", { from, to, count })}
        getItemAriaLabel={type => t(`projectHandovers.list.pages.${type}`)}
        sx={{ "& .MuiTablePagination-toolbar": { flexWrap: "wrap", columnGap: 0.75 } }} />
    </Paper>
  );
}
