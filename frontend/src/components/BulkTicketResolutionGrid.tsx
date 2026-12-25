import {
  Alert, Button, MenuItem, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  SupportTicketResolutionDialog,
  type TicketResolutionFields,
  type TicketResolutionSnapshot,
} from "./SupportTicketResolutionDialog";

export type BulkResolutionTicket = TicketResolutionSnapshot & {
  id: number;
  subject: string;
  version: number;
};

export type BulkResolutionFailure = { ticket_id: number; code: string; message: string };
type Option = { id: number; name: string; name_ar?: string; requires_permanent_fix?: boolean };
type Cause = Option & { requires_resolution_outcome?: boolean };

export function bulkResolutionIssues(
  draft: TicketResolutionFields,
  options: { causes: Cause[]; outcomes: Option[]; requireDetails: boolean; changeRequest: boolean },
) {
  const { causes, outcomes, requireDetails, changeRequest } = options;
  const selected = causes.filter((cause) => draft.root_cause_ids?.includes(cause.id));
  const summary = draft.resolution_summary?.trim() ?? "";
  const customCause = draft.root_cause_summary?.trim() ?? "";
  const fix = draft.permanent_fix_summary?.trim() ?? "";
  const issues: string[] = [];
  if ((requireDetails || summary) && summary.length < 5) issues.push("ticketDetail.resolution");
  if (!changeRequest && !draft.root_cause_ids?.length && (requireDetails || customCause) && customCause.length < 5) {
    issues.push("ticketDetail.rootCauses");
  }
  if (selected.some((cause) => cause.requires_resolution_outcome) && !draft.resolution_outcome_id) {
    issues.push("ticketDetail.resolutionOutcome");
  }
  const fixRequired = selected.some((cause) => cause.requires_permanent_fix);
  const statusRequired = fixRequired || outcomes.some(
    (outcome) => outcome.id === draft.resolution_outcome_id && outcome.requires_permanent_fix,
  );
  if (statusRequired && !draft.permanent_fix_status) issues.push("ticketDetail.permanentFixStatus");
  if ((fixRequired || fix) && fix.length < 5) issues.push("ticketDetail.permanentFixEvidence");
  return issues;
}

function ids(value: string | number[]) {
  return typeof value === "string" ? value.split(",").filter(Boolean).map(Number) : value;
}

export function BulkTicketResolutionGrid({
  tickets, drafts, defaultResolutionText = "", causes, issues, failures,
  changeRequest, onUpdate, onApplyCause, onApplyResolution, onRefresh, pending,
}: {
  tickets: BulkResolutionTicket[];
  drafts: Record<number, TicketResolutionFields>;
  defaultResolutionText?: string;
  causes: Cause[];
  issues: Record<number, string[]>;
  failures: Record<number, BulkResolutionFailure>;
  changeRequest: (ticket: BulkResolutionTicket) => boolean;
  onUpdate: (ticketId: number, draft: TicketResolutionFields) => void;
  onApplyCause: (causeIds: number[]) => void;
  onApplyResolution: (summary: string) => void;
  onRefresh: (ticket: BulkResolutionTicket) => void;
  pending: boolean;
}) {
  const { t, i18n } = useTranslation();
  const [commonCause, setCommonCause] = useState<number[]>([]);
  const [resolutionOverride, setResolutionOverride] = useState<string | null>(null);
  const commonResolution = resolutionOverride ?? defaultResolutionText;
  const canFillResolution = tickets.some((ticket) =>
    failures[ticket.id]?.code !== "CONCURRENT_UPDATE" &&
    !(drafts[ticket.id] ?? ticket).resolution_summary?.trim(),
  );
  const [editingId, setEditingId] = useState<number | null>(null);
  const editing = tickets.find((ticket) => ticket.id === editingId);
  const name = (option: Option) => i18n.language.startsWith("ar") && option.name_ar ? option.name_ar : option.name;
  const causeOptions = causes.map((cause) => <MenuItem key={cause.id} value={cause.id}>{name(cause)}</MenuItem>);

  return (
    <Stack gap={2} sx={{ mt: 2 }}>
      <Stack direction={{ xs: "column", sm: "row" }} gap={1} alignItems={{ sm: "center" }}>
        <TextField
          select size="small" fullWidth
          label={t("ticketsList.bulkSharedRootCause")}
          value={commonCause} SelectProps={{ multiple: true }}
          onChange={(event) => setCommonCause(ids(event.target.value))}
          disabled={pending || !tickets.some((ticket) => !changeRequest(ticket))}
        >
          {causeOptions}
        </TextField>
        <Button
          variant="outlined" sx={{ flexShrink: 0 }}
          disabled={pending || !commonCause.length}
          onClick={() => onApplyCause(commonCause)}
        >
          {t("ticketsList.bulkApplyRootCause")}
        </Button>
      </Stack>
      <Stack direction={{ xs: "column", sm: "row" }} gap={1} alignItems={{ sm: "center" }}>
        <TextField
          fullWidth multiline minRows={2} size="small"
          label={t("ticketsList.bulkSharedResolution")}
          value={commonResolution}
          inputProps={{ maxLength: 10000 }}
          onChange={(event) => setResolutionOverride(event.target.value)}
          disabled={pending}
        />
        <Button
          variant="outlined" sx={{ flexShrink: 0 }}
          disabled={pending || !canFillResolution || commonResolution.trim().length < 5}
          onClick={() => onApplyResolution(commonResolution.trim())}
        >
          {t("ticketsList.bulkApplyResolution")}
        </Button>
      </Stack>
      <TableContainer>
        <Table size="small" sx={{ minWidth: 760 }}>
          <TableHead>
            <TableRow>
              <TableCell>{t("ticketsList.fields.ticket_number")}</TableCell>
              <TableCell sx={{ minWidth: 140 }}>{t("ticketsList.fields.subject")}</TableCell>
              <TableCell sx={{ width: "25%" }}>{t("ticketDetail.rootCauses")}</TableCell>
              <TableCell sx={{ width: "33%" }}>{t("ticketDetail.resolution")}</TableCell>
              <TableCell>{t("common.actions.edit")}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tickets.map((ticket) => {
              const draft = drafts[ticket.id] ?? ticket;
              const missing = issues[ticket.id] ?? [];
              const failure = failures[ticket.id];
              const canEdit = !pending && failure?.code !== "CONCURRENT_UPDATE";
              return (
                <TableRow
                  key={ticket.id} hover={canEdit}
                  onClick={canEdit ? () => setEditingId(ticket.id) : undefined}
                  sx={{ verticalAlign: "top", cursor: canEdit ? "pointer" : undefined }}
                >
                  <TableCell>
                    <Typography variant="body2" fontWeight={700}>{ticket.ticket_number}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{ticket.subject}</Typography>
                    {!!missing.length && (
                      <Typography component="div" variant="caption" color="error">
                        {t("ticketsList.bulkResolutionMissing", { fields: missing.map((key) => t(key)).join(", ") })}
                      </Typography>
                    )}
                    {failure && <Alert severity="error" sx={{ mt: 1 }}>{failure.message}</Alert>}
                  </TableCell>
                  <TableCell onClick={(event) => event.stopPropagation()}>
                    {changeRequest(ticket) ? "—" : (
                      <>
                        <TextField
                          select fullWidth size="small"
                          label={t("ticketDetail.rootCauses")}
                          value={draft.root_cause_ids ?? []} SelectProps={{ multiple: true }}
                          onChange={(event) => onUpdate(ticket.id, {
                            ...draft, root_cause_ids: ids(event.target.value), root_cause_summary: null,
                          })}
                          disabled={!canEdit}
                        >
                          {causeOptions}
                        </TextField>
                        {!draft.root_cause_ids?.length && draft.root_cause_summary && (
                          <Typography variant="caption">{draft.root_cause_summary}</Typography>
                        )}
                      </>
                    )}
                  </TableCell>
                  <TableCell onClick={(event) => event.stopPropagation()}>
                    <TextField
                      fullWidth multiline minRows={2} size="small"
                      label={t("ticketDetail.resolution")}
                      value={draft.resolution_summary ?? ""}
                      inputProps={{ maxLength: 10000 }}
                      onChange={(event) => onUpdate(ticket.id, { ...draft, resolution_summary: event.target.value })}
                      disabled={!canEdit}
                    />
                  </TableCell>
                  <TableCell onClick={(event) => event.stopPropagation()}>
                    {failure?.code === "CONCURRENT_UPDATE" ? (
                      <Button size="small" disabled={pending} onClick={() => onRefresh(ticket)}>
                        {t("ticketsList.bulkRefreshTicket")}
                      </Button>
                    ) : (
                      <Button size="small" disabled={!canEdit} onClick={() => setEditingId(ticket.id)}>
                        {t("common.actions.edit")}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      {editing && (
        <SupportTicketResolutionDialog
          key={editing.id}
          ticket={{ ...editing, ...drafts[editing.id] }}
          editing draftOnly pending={pending}
          onCancel={() => setEditingId(null)}
          onSubmit={(draft) => {
            onUpdate(editing.id, draft);
            setEditingId(null);
          }}
        />
      )}
    </Stack>
  );
}
