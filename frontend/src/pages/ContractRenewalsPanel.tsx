import {
  Alert,
  Button,
  Chip,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api, apiErrorMessage } from "../api/client";
import { randomUuid } from "../utils/randomUuid";

type Coverage = {
  id: number;
  product_id?: number;
  service_id?: number;
  product_module_id?: number;
  is_covered?: boolean;
  retired_at?: string;
  effective_from?: string | null;
  effective_until?: string | null;
  label?: string;
};
type Employee = { id: number; full_name: string };
type RenewalLine = {
  id: number;
  coverage_id: number;
  outcome: string;
  successor_coverage_id?: number | null;
  reason?: string | null;
};
type Renewal = {
  id: number;
  stage: string;
  outcome?: string | null;
  successor_contract_id?: number | null;
  owner_user_id: number;
  target_close_date: string;
  reason: string;
  version: number;
  lines: RenewalLine[];
};
type Contract = {
  id: number;
  client_id: number;
  linked_client_ids?: number[];
  applies_to_all_clients?: boolean;
  contract_number: string;
  start_date: string;
  end_date: string;
  status: string;
  is_active: boolean;
};

function ServiceDraftDialog({ contractId, warrantyEnd, coverage, item, onClose, onSaved }: {
  contractId: number;
  warrantyEnd: string;
  coverage: Coverage[];
  item: Renewal;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const firstServiceDay = new Date(Date.parse(`${warrantyEnd}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  const available = coverage.filter((row) => row.is_covered && !row.retired_at
    && (!row.effective_from || row.effective_from <= warrantyEnd)
    && (!row.effective_until || row.effective_until >= warrantyEnd)
    && item.lines.some((line) => line.coverage_id === row.id));
  const [selected, setSelected] = useState(() => available.map((row) => row.id));
  const [draft, setDraft] = useState({ contract_number: "", name: "", start_date: firstServiceDay, end_date: "" });
  const create = useMutation({
    mutationFn: () => api.post(`/contracts/${contractId}/renewal-opportunities/${item.id}/service-draft`, {
      ...draft, coverage_ids: selected, version: item.version,
    }),
    onSuccess: async () => {
      await onSaved();
      onClose();
    },
  });
  return (
    <Dialog open onClose={create.isPending ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Create Service contract draft</DialogTitle>
      <DialogContent>
        <Stack gap={2} pt={1}>
          <Typography variant="body2">
            Warranty ends {warrantyEnd}. Select the coverage to carry into Service and configure the Service SLA after creating the draft.
          </Typography>
          {create.isError && <Alert severity="error">{apiErrorMessage(create.error, "The Service draft could not be created.")}</Alert>}
          <TextField label="Service contract number" value={draft.contract_number} disabled={create.isPending}
            onChange={(event) => setDraft({ ...draft, contract_number: event.target.value })} />
          <TextField label="Service contract name" value={draft.name} disabled={create.isPending}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
          <Stack direction={{ xs: "column", sm: "row" }} gap={2}>
            <TextField fullWidth type="date" label="Service start date" value={draft.start_date} disabled={create.isPending}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: firstServiceDay } }}
              onChange={(event) => setDraft({ ...draft, start_date: event.target.value })} />
            <TextField fullWidth type="date" label="Service end date" value={draft.end_date} disabled={create.isPending}
              slotProps={{ inputLabel: { shrink: true } }}
              onChange={(event) => setDraft({ ...draft, end_date: event.target.value })} />
          </Stack>
          {draft.start_date > firstServiceDay && <Alert severity="warning">
            The Service draft starts after the day following warranty expiry. This transition has a coverage gap.
          </Alert>}
          {available.map((row) => (
            <FormControlLabel key={row.id} label={row.label || `Coverage #${row.id}`} control={
              <Checkbox checked={selected.includes(row.id)} disabled={create.isPending}
                onChange={(_, checked) => setSelected((current) => checked
                  ? [...current, row.id] : current.filter((id) => id !== row.id))} />
            } />
          ))}
          {item.lines.length > 0 && available.length === 0 && <Alert severity="info">
            No coverage lines are eligible on the warranty end date.
          </Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={create.isPending}>Cancel</Button>
        <Button variant="contained" onClick={() => create.mutate()} disabled={create.isPending
          || draft.contract_number.trim().length < 2 || draft.name.trim().length < 2
          || draft.start_date < firstServiceDay || draft.end_date <= draft.start_date
          || (item.lines.length > 0 && selected.length === 0)}>
          Create and link draft
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function RenewalEditor({
  item,
  contractId,
  employees,
  contracts,
  onSaved,
}: {
  item: Renewal;
  contractId: number;
  employees: Employee[];
  contracts: Contract[];
  onSaved: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(item);
  const current = contracts.find((contract) => contract.id === contractId);
  const successors = contracts.filter(
    (contract) =>
      current &&
      contract.id !== contractId &&
      (contract.applies_to_all_clients || (!current.applies_to_all_clients &&
        (current.linked_client_ids?.length ? current.linked_client_ids : [current.client_id]).every(id =>
          (contract.linked_client_ids?.length ? contract.linked_client_ids : [contract.client_id]).includes(id)))) &&
      contract.start_date > current.end_date &&
      contract.is_active &&
      ["DRAFT", "ACTIVE"].includes(contract.status),
  );
  const coverage = useQuery({
    queryKey: ["renewal-successor-coverage", draft.successor_contract_id],
    queryFn: async () =>
      (
        await api.get<Coverage[]>(
          `/contracts/${draft.successor_contract_id}/coverage`,
        )
      ).data,
    enabled: Boolean(draft.successor_contract_id),
  });
  const save = useMutation({
    mutationFn: async () =>
      api.put(`/contracts/${contractId}/renewal-opportunities/${item.id}`, {
        stage: draft.stage,
        outcome: draft.stage === "CLOSED" ? draft.outcome : null,
        successor_contract_id: draft.successor_contract_id || null,
        owner_user_id: draft.owner_user_id,
        target_close_date: draft.target_close_date,
        reason: draft.reason,
        version: item.version,
        lines: draft.lines.map(
          ({ coverage_id, outcome, successor_coverage_id, reason }) => ({
            coverage_id,
            outcome,
            successor_coverage_id: successor_coverage_id || null,
            reason,
          }),
        ),
      }),
    onSuccess: onSaved,
  });
  const changeLine = (id: number, changes: Partial<RenewalLine>) =>
    setDraft((previous) => ({
      ...previous,
      lines: previous.lines.map((line) =>
        line.id === id ? { ...line, ...changes } : line,
      ),
    }));
  return (
    <Stack
      component="form"
      spacing={2}
      mt={2}
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      {save.isError && (
        <Alert severity="error">
          {apiErrorMessage(save.error, t("contractRenewals.editor.saveFailed"))}
        </Alert>
      )}
      <Stack direction={{ xs: "column", md: "row" }} gap={2}>
        <TextField
          select
          fullWidth
          label={t("contractRenewals.editor.stage")}
          value={draft.stage}
          onChange={(event) =>
            setDraft({ ...draft, stage: event.target.value, outcome: null })
          }
        >
          {[
            "IDENTIFIED",
            "QUALIFYING",
            "PROPOSAL",
            "NEGOTIATION",
            "CLOSED",
          ].map((stage) => (
            <MenuItem key={stage} value={stage}>
              {stage}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          fullWidth
          label={t("contractRenewals.editor.owner")}
          value={draft.owner_user_id}
          onChange={(event) =>
            setDraft({ ...draft, owner_user_id: Number(event.target.value) })
          }
        >
          {employees.map((employee) => (
            <MenuItem key={employee.id} value={employee.id}>
              {employee.full_name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          required
          fullWidth
          type="date"
          label={t("contractRenewals.editor.targetDate")}
          value={draft.target_close_date}
          onChange={(event) =>
            setDraft({ ...draft, target_close_date: event.target.value })
          }
          slotProps={{ inputLabel: { shrink: true } }}
        />
      </Stack>
      {draft.stage === "CLOSED" && (
        <TextField
          select
          required
          label={t("contractRenewals.editor.outcome")}
          value={draft.outcome || ""}
          onChange={(event) =>
            setDraft({
              ...draft,
              outcome: event.target.value,
              successor_contract_id: ["LOST", "CANCELLED"].includes(
                event.target.value,
              )
                ? null
                : draft.successor_contract_id,
            })
          }
        >
          {["RENEWED", "PARTIAL", "LOST", "CANCELLED"].map((outcome) => (
            <MenuItem key={outcome} value={outcome}>
              {outcome}
            </MenuItem>
          ))}
        </TextField>
      )}
      <TextField
        select
        label={t("contractRenewals.editor.successor")}
        value={draft.successor_contract_id || ""}
        disabled={["LOST", "CANCELLED"].includes(draft.outcome || "")}
        onChange={(event) =>
          setDraft({
            ...draft,
            successor_contract_id: Number(event.target.value) || null,
            lines: draft.lines.map((line) => ({
              ...line,
              successor_coverage_id: null,
            })),
          })
        }
        helperText={t("contractRenewals.editor.successorHelp")}
      >
        <MenuItem value="">{t("contractRenewals.editor.none")}</MenuItem>
        {successors.map((contract) => (
          <MenuItem key={contract.id} value={contract.id}>
            {contract.contract_number} · {contract.start_date} —{" "}
            {contract.end_date}
          </MenuItem>
        ))}
      </TextField>
      {coverage.isError && (
        <Alert severity="error">
          {t("contractRenewals.editor.coverageFailed")}
        </Alert>
      )}
      {draft.lines.map((line) => (
        <Paper key={line.id} variant="outlined" sx={{ p: 2 }}>
          <Stack spacing={1}>
            <Typography>
              {t("contractRenewals.editor.coverage", { id: line.coverage_id })}
            </Typography>
            <TextField
              select
              label={t("contractRenewals.editor.coverageOutcome")}
              value={line.outcome}
              onChange={(event) =>
                changeLine(line.id, {
                  outcome: event.target.value,
                  ...(["LOST", "EXCLUDED", "PENDING"].includes(
                    event.target.value,
                  )
                    ? { successor_coverage_id: null }
                    : {}),
                })
              }
            >
              {["PENDING", "RENEWED", "CHANGED", "LOST", "EXCLUDED"].map(
                (outcome) => (
                  <MenuItem key={outcome} value={outcome}>
                    {outcome}
                  </MenuItem>
                ),
              )}
            </TextField>
            {["RENEWED", "CHANGED"].includes(line.outcome) && (
              <TextField
                select
                required
                label={t("contractRenewals.editor.successorCoverage")}
                value={line.successor_coverage_id || ""}
                onChange={(event) =>
                  changeLine(line.id, {
                    successor_coverage_id: Number(event.target.value),
                  })
                }
              >
                {coverage.data
                  ?.filter((row) => row.is_covered && !row.retired_at)
                  .map((row) => (
                    <MenuItem key={row.id} value={row.id}>
                      {t("contractRenewals.editor.coverageOption", {
                        id: row.id,
                        product:
                          row.product_id || t("contractRenewals.editor.any"),
                        module:
                          row.product_module_id ||
                          t("contractRenewals.editor.any"),
                        service:
                          row.service_id || t("contractRenewals.editor.any"),
                      })}
                    </MenuItem>
                  ))}
              </TextField>
            )}
            <TextField
              label={t("contractRenewals.editor.coverageNote")}
              value={line.reason || ""}
              onChange={(event) =>
                changeLine(line.id, { reason: event.target.value })
              }
            />
          </Stack>
        </Paper>
      ))}
      <TextField
        required
        label={t("contractRenewals.editor.reason")}
        multiline
        minRows={2}
        value={draft.reason}
        onChange={(event) => setDraft({ ...draft, reason: event.target.value })}
        inputProps={{ minLength: 5, maxLength: 1000 }}
      />
      <Button type="submit" variant="contained" disabled={save.isPending}>
        {t("contractRenewals.editor.save")}
      </Button>
    </Stack>
  );
}

export function ContractRenewalsPanel({
  contractId,
  coverage,
  canManage,
  warrantyEnd,
}: {
  contractId: number;
  coverage: Coverage[];
  canManage: boolean;
  warrantyEnd?: string;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [creationKey, setCreationKey] = useState(() => randomUuid());
  const [serviceDraftFor, setServiceDraftFor] = useState<Renewal | null>(null);
  const renewals = useQuery({
    queryKey: ["renewal-opportunities", contractId],
    queryFn: async () =>
      (
        await api.get<Renewal[]>(
          `/contracts/${contractId}/renewal-opportunities`,
        )
      ).data,
  });
  const employees = useQuery({
    queryKey: ["renewal-owners", contractId],
    queryFn: async () =>
      (await api.get<Employee[]>(`/contracts/${contractId}/renewal-owners`))
        .data,
    enabled: canManage,
  });
  const contracts = useQuery({
    queryKey: ["renewal-contract-options"],
    queryFn: async () => (await api.get<Contract[]>("/contracts")).data,
    enabled: canManage,
  });
  const refresh = async () => {
    await Promise.all(
      [
        "renewal-opportunities",
        "contract-lifecycle-board",
        "contracts",
        "contract-renewals",
        "renewal-contract-options",
      ].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
    );
  };
  const create = useMutation({
    mutationFn: async (payload: Record<string, unknown>) =>
      api.post(`/contracts/${contractId}/renewal-opportunities`, payload),
    onSuccess: async () => {
      setCreationKey(randomUuid());
      await refresh();
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    create.mutate(
      {
        idempotency_key: creationKey,
        owner_user_id: Number(data.owner_user_id),
        target_close_date: data.target_close_date,
        reason: String(data.reason),
        lines: coverage
          .filter((row) => !row.retired_at)
          .map((row) => ({ coverage_id: row.id, outcome: "PENDING" })),
      },
      { onSuccess: () => form.reset() },
    );
  }
  return (
    <Stack spacing={2}>
      <Alert severity="info">{t("contractRenewals.notice")}</Alert>
      {(renewals.isError || contracts.isError || employees.isError) && (
        <Alert severity="error">
          {t("contractRenewals.editor.loadFailed")}
        </Alert>
      )}
      {create.isError && (
        <Alert severity="error">
          {apiErrorMessage(
            create.error,
            t("contractRenewals.editor.createFailed"),
          )}
        </Alert>
      )}
      {renewals.data?.map((item) => (
        <Paper key={item.id} variant="outlined" sx={{ p: 2 }}>
          <Stack direction="row" gap={1}>
            <Typography fontWeight={800} flex={1}>
              Renewal #{item.id} · {item.target_close_date}
            </Typography>
            <Chip label={item.stage} />
            {item.outcome && <Chip label={item.outcome} />}
          </Stack>
          {warrantyEnd && (
            <Stack direction="row" gap={1} flexWrap="wrap" mt={1}>
              {canManage && item.stage !== "CLOSED" && !item.successor_contract_id && (
                <Button onClick={() => setServiceDraftFor(item)}>Create Service contract draft</Button>
              )}
              {item.successor_contract_id && (
                <Button component={Link} to={`/contracts?contract_id=${item.successor_contract_id}`}>Open successor</Button>
              )}
            </Stack>
          )}
          {canManage && item.stage !== "CLOSED" ? (
            <RenewalEditor
              key={`${item.id}:${item.version}`}
              item={item}
              contractId={contractId}
              employees={employees.data || []}
              contracts={contracts.data || []}
              onSaved={refresh}
            />
          ) : (
            <>
              <Typography>{item.reason}</Typography>
              {item.lines.map((line) => (
                <Typography key={line.id}>
                  Coverage #{line.coverage_id}: {line.outcome}
                  {line.successor_coverage_id
                    ? ` → #${line.successor_coverage_id}`
                    : ""}
                </Typography>
              ))}
            </>
          )}
        </Paper>
      ))}
      {warrantyEnd && serviceDraftFor && <ServiceDraftDialog
        contractId={contractId} warrantyEnd={warrantyEnd} item={serviceDraftFor} coverage={coverage}
        onClose={() => setServiceDraftFor(null)} onSaved={refresh}
      />}
      {!renewals.isPending && !renewals.data?.length && (
        <Typography>{t("contractRenewals.empty")}</Typography>
      )}
      {canManage && (
        <Paper
          component="form"
          onSubmit={submit}
          variant="outlined"
          sx={{ p: 2 }}
        >
          <Typography fontWeight={800}>
            {t("contractRenewals.create")}
          </Typography>
          {warrantyEnd && <Typography variant="body2" color="text.secondary">
            Use a separate renewal opportunity for each Service contract when branches will transition separately.
          </Typography>}
          <TextField
            select
            required
            name="owner_user_id"
            label={t("contractRenewals.owner")}
            defaultValue=""
            fullWidth
            margin="normal"
          >
            <MenuItem value="" disabled>
              {t("contractRenewals.editor.owner")}
            </MenuItem>
            {employees.data?.map((item) => (
              <MenuItem key={item.id} value={item.id}>
                {item.full_name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            required
            type="date"
            name="target_close_date"
            label={t("contractRenewals.targetClose")}
            fullWidth
            margin="normal"
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            required
            name="reason"
            label={t("contractRenewals.context")}
            fullWidth
            multiline
            rows={2}
            margin="normal"
            inputProps={{ minLength: 5, maxLength: 1000 }}
          />
          <Button type="submit" variant="contained" disabled={create.isPending}>
            {t("contractRenewals.createLines")}
          </Button>
        </Paper>
      )}
    </Stack>
  );
}
