import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/client";
import { defaultResolutionRootCause, defaultResolutionService, resolutionSelection } from "../utils/resolutionDefaults";

export type TicketResolutionFields = {
  resolution_summary?: string | null;
  root_cause_summary?: string | null;
  root_cause_ids?: number[];
  resolution_service_ids?: number[];
  resolution_outcome_id?: number | null;
  permanent_fix_status?: string | null;
  permanent_fix_summary?: string | null;
};

export type TicketResolutionSnapshot = TicketResolutionFields & {
  client_id?: number;
  ticket_type_id?: number;
  ticket_number: string;
  subject?: string;
};

type Option = {
  id: number;
  code?: string;
  name: string;
  is_default?: boolean;
  is_default_resolution_service?: boolean;
  requires_resolution_outcome?: boolean;
  requires_permanent_fix?: boolean;
};

function selectedIds(value: string | number[]) {
  return typeof value === "string" ? value.split(",").filter(Boolean).map(Number) : value;
}

export function SupportTicketResolutionDialog({ ticket, editing = false, draftOnly = false, pending, error, onCancel, onSubmit }: {
  ticket: TicketResolutionSnapshot;
  editing?: boolean;
  draftOnly?: boolean;
  pending: boolean;
  error?: string;
  onCancel: () => void;
  onSubmit: (details: TicketResolutionFields) => void;
}) {
  const { t } = useTranslation();
  const title = t(editing ? "supportWorkspace.editResolution" : "supportWorkspace.closeTicket");
  const [draft, setDraft] = useState<TicketResolutionFields>(ticket);
  const [customCause, setCustomCause] = useState<boolean | null>(null);
  const [causeDraft, setCauseDraft] = useState<number[] | null>(null);
  const [serviceDraft, setServiceDraft] = useState<number[] | null>(null);
  const ticketTypes = useQuery({
    queryKey: ["ticket-types"],
    queryFn: async () => (await api.get<Option[]>("/ticket-types")).data,
  });
  const changeRequest = ticketTypes.data?.find(({ id }) => id === ticket.ticket_type_id)?.code === "CHANGE_REQUEST";
  const causes = useQuery({
    queryKey: ["root-causes"],
    queryFn: async () => (await api.get<Option[]>("/root-causes")).data,
    enabled: !changeRequest,
  });
  const services = useQuery({
    queryKey: ["support-close-services", ticket.client_id],
    queryFn: async () => (await api.get<{ services: Option[] }>("/ticket-contract-catalog", {
      params: { client_id: ticket.client_id },
    })).data.services,
    enabled: !changeRequest && Boolean(ticket.client_id),
  });
  const outcomes = useQuery({
    queryKey: ["resolution-outcomes"],
    queryFn: async () => (await api.get<Option[]>("/resolution-outcomes")).data,
    enabled: !changeRequest,
  });

  const causeOptions = causes.data ?? [];
  const serviceOptions = services.data ?? [];
  const useCustomCause = customCause ?? (
    !ticket.root_cause_ids?.length &&
    (Boolean(ticket.root_cause_summary?.trim()) || (causes.isFetched && !causeOptions.length))
  );
  const causeIds = changeRequest || useCustomCause ? [] : resolutionSelection(
    causeDraft,
    ticket.root_cause_ids,
    draft.root_cause_summary?.trim() ? undefined : defaultResolutionRootCause(causeOptions),
  );
  const serviceIds = changeRequest ? [] : resolutionSelection(
    serviceDraft,
    ticket.resolution_service_ids,
    editing ? undefined : defaultResolutionService(serviceOptions),
  );
  const selectedCauses = causeOptions.filter(({ id }) => causeIds.includes(id));
  const outcomeRequired = selectedCauses.some((cause) => cause.requires_resolution_outcome);
  const permanentFixRequired = selectedCauses.some((cause) => cause.requires_permanent_fix);
  const fixStatusRequired = permanentFixRequired || Boolean(outcomes.data?.find(
    ({ id }) => id === draft.resolution_outcome_id,
  )?.requires_permanent_fix);
  const summary = draft.resolution_summary?.trim() ?? "";
  const rootCause = draft.root_cause_summary?.trim() ?? "";
  const fixSummary = draft.permanent_fix_summary?.trim() ?? "";
  const canSubmit = summary.length >= 5 &&
    (changeRequest || (useCustomCause ? rootCause.length >= 5 : causeIds.length > 0)) &&
    (!outcomeRequired || Boolean(draft.resolution_outcome_id)) &&
    (!fixStatusRequired || Boolean(draft.permanent_fix_status)) &&
    (!permanentFixRequired || fixSummary.length >= 5);

  return (
    <Dialog open onClose={pending ? undefined : onCancel} fullWidth maxWidth="sm">
      <DialogTitle>{title} · {ticket.ticket_number}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {draftOnly && ticket.subject && <Typography variant="body2">{ticket.subject}</Typography>}
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            required={!draftOnly} multiline minRows={3} inputProps={{ maxLength: 10000 }}
            label={t("ticketDetail.resolution", { defaultValue: "Resolution summary" })}
            value={draft.resolution_summary ?? ""}
            onChange={(event) => setDraft({ ...draft, resolution_summary: event.target.value })}
          />
          {!changeRequest && (
            <>
              <Stack spacing={0.5}>
                {useCustomCause ? (
                  <TextField
                    multiline required inputProps={{ maxLength: 10000 }}
                    label={t("ticketsList.fields.root_cause_summary")}
                    value={draft.root_cause_summary ?? ""}
                    onChange={(event) => setDraft({ ...draft, root_cause_summary: event.target.value })}
                  />
                ) : (
                  <TextField
                    select required label={t("ticketDetail.rootCauses")} value={causeIds}
                    SelectProps={{ multiple: true }}
                    onChange={(event) => setCauseDraft(selectedIds(event.target.value))}
                  >
                    {causeOptions.map((cause) => <MenuItem key={cause.id} value={cause.id}>{cause.name}</MenuItem>)}
                  </TextField>
                )}
                {causeOptions.length > 0 && (
                  <Button
                    size="small"
                    sx={{ alignSelf: "flex-start" }}
                    disabled={pending}
                    onClick={() => setCustomCause(!useCustomCause)}
                  >
                    {t(useCustomCause ? "supportWorkspace.chooseRootCause" : "supportWorkspace.enterRootCause")}
                  </Button>
                )}
              </Stack>
              {!!serviceOptions.length && (
                <TextField
                  select label={t("ticketDetail.serviceProvided")}
                  value={serviceIds} SelectProps={{ multiple: true }}
                  onChange={(event) => setServiceDraft(selectedIds(event.target.value))}
                >
                  {serviceOptions.map((service) => <MenuItem key={service.id} value={service.id}>{service.name}</MenuItem>)}
                </TextField>
              )}
              {(editing || outcomeRequired || Boolean(draft.resolution_outcome_id)) && (
                <TextField
                  select required={outcomeRequired} label={t("ticketDetail.resolutionOutcome")}
                  value={draft.resolution_outcome_id ?? ""}
                  onChange={(event) => setDraft({ ...draft, resolution_outcome_id: Number(event.target.value) || null })}
                >
                  <MenuItem value="">{t("ticketDetail.selectOutcome")}</MenuItem>
                  {(outcomes.data ?? []).map((outcome) => <MenuItem key={outcome.id} value={outcome.id}>{outcome.name}</MenuItem>)}
                </TextField>
              )}
              {(editing || fixStatusRequired) && (
                <>
                  <TextField
                    select required={fixStatusRequired} label={t("ticketDetail.permanentFixStatus")}
                    value={draft.permanent_fix_status ?? ""}
                    onChange={(event) => setDraft({ ...draft, permanent_fix_status: event.target.value || null })}
                  >
                    {!fixStatusRequired && <MenuItem value="">{t("supportWorkspace.noPermanentFixStatus")}</MenuItem>}
                    {["NOT_REQUIRED", "PLANNED", "IMPLEMENTED", "VERIFIED"].map((status) => (
                      <MenuItem key={status} value={status}>{status.replaceAll("_", " ")}</MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    multiline required={permanentFixRequired} inputProps={{ maxLength: 10000 }} label={t("ticketDetail.permanentFixEvidence")}
                    value={draft.permanent_fix_summary ?? ""}
                    onChange={(event) => setDraft({ ...draft, permanent_fix_summary: event.target.value })}
                  />
                </>
              )}
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button disabled={pending} onClick={onCancel}>{t("ticketsList.cancel")}</Button>
        <Button
          variant="contained" disabled={pending || (!draftOnly && !canSubmit)}
          onClick={() => onSubmit({
            resolution_summary: summary,
            root_cause_summary: !changeRequest && (useCustomCause || (causeDraft === null && Boolean(ticket.root_cause_ids?.length)))
              ? rootCause
              : null,
            root_cause_ids: causeIds,
            resolution_service_ids: serviceIds,
            resolution_outcome_id: changeRequest ? null : draft.resolution_outcome_id,
            permanent_fix_status: changeRequest ? null : draft.permanent_fix_status,
            permanent_fix_summary: changeRequest ? null : fixSummary,
          })}
        >
          {editing ? t("common.actions.save") : title}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
