import { getAllOptionPages } from "../api/optionPages";
import { Add, DeleteOutline, Edit } from "@mui/icons-material";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { api, apiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { getLocalizedName } from "../i18n/localizedMasterData";
import { ProjectPageHeader } from "../components/ProjectPageHeader";
import { ProjectHandoverList } from "./ProjectHandoverList";
import { QuickCreateClientDialog } from "./QuickCreateClientDialog";
import { serverDateInput } from '../utils/serverTime'
import { estimatedWarrantyEnd, isFinalizedHandover } from "./projectHandoverDates";

type Option = {
  id: number;
  name: string;
  name_ar?: string;
  full_name?: string;
};
type ClientOption = Option & { code?: string };

type Line = {
  product_id: string;
  moduleIds: string[];
  service_id: string;
  delivery_status: string;
  delivered_version: string;
  delivery_percent: string;
  delivery_date: string;
  notes: string;
};
type PendingPoint = {
  product_id: string;
  product_module_id: string;
  service_id: string;
  description: string;
  status: string;
};
type ScopeCatalog = {
  modules: Array<Option & { product_id: number }>;
  services: Option[];
  templates: Array<Option & { version: number }>;
};
const customizationKinds = ["ui", "reports", "integrations", "other"] as const;
type Customizations = Partial<Record<(typeof customizationKinds)[number], string | null>>;
const wizardSteps = ["project", "people", "scope", "customizations", "readiness", "review"] as const;

export type Handover = {
  company_project_number?: string | null;
  id: number;
  project_number: string;
  project_name: string;
  client_id: number;
  client_name: string;
  delivered_by_name: string;
  current_status: string;
  review_revision?: string | null;
  can_review?: boolean;
  created_at: string;
  project_manager_user_id?: number;
  project_manager_id?: number;
  customizations?: Customizations | null;
  project_manager_name?: string;
  project_manager_email?: string;
  project_manager_phone?: string;
  warranty_start_date?: string;
  acceptance_date?: string;
  warranty_months?: number;
  pending_points?: string;
  notes?: string;
  source_template_id?: number;
  source_template_version?: number;
  source_templates: Array<{ template_id: number; template_version: number }>;
  structured_pending_points: Array<{
    product_id: number;
    product_module_id?: number;
    service_id?: number;
    description: string;
    status: string;
  }>;
  recipients: Array<{ user_id: number; name: string; accepted: boolean }>;
  products: Array<{
    id?: number;
    product_id: number;
    product: string;
    product_module_id?: number;
    module?: string;
    service_id?: number;
    service?: string;
    delivery_status: string;
    delivered_version?: string;
    delivery_percent?: number;
    delivery_date?: string;
    notes?: string;
  }>;
  comments: Array<{ author: string; body: string }>;
  documents?: Array<{
    id: number;
    original_filename: string;
    size_bytes: number;
    uploaded_by: string;
  }>;
};
const blankLine = (): Line => ({
  product_id: "",
  moduleIds: [],
  service_id: "",
  delivery_status: "PENDING",
  delivered_version: "",
  delivery_percent: "",
  delivery_date: "",
  notes: "",
});
const blankPoint = (): PendingPoint => ({
  product_id: "",
  product_module_id: "",
  service_id: "",
  description: "",
  status: "OPEN",
});

function scopeKey(scope: Pick<PendingPoint, "product_id" | "product_module_id" | "service_id">) {
  return [scope.product_id, scope.product_module_id, scope.service_id].join(":");
}

function expandScope(lines: Line[]) {
  return lines.filter((line) => line.product_id).flatMap(({ moduleIds, ...line }) =>
    (moduleIds.length ? moduleIds : [""]).map((product_module_id) => ({ ...line, product_module_id })),
  );
}

function groupScopedLines(lines: Line[]) {
  const groups = new Map<string, Line>();
  const result: Line[] = [];
  for (const line of lines) {
    const { moduleIds, ...details } = line;
    if (!moduleIds.length) {
      result.push(line);
      continue;
    }
    const key = JSON.stringify(details);
    const group = groups.get(key);
    if (group) {
      group.moduleIds.push(...moduleIds);
    } else {
      const entry = { ...details, moduleIds: [...moduleIds] };
      groups.set(key, entry);
      result.push(entry);
    }
  }
  return result;
}

export function ProjectHandoversPage() {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage === "ar" ? "ar" : "en";
  const locale = language === "ar" ? "ar-EG" : "en-GB";
  const statusLabel = (v: string) =>
    t(`projectHandovers.statuses.${v}`, { defaultValue: v });
  const deliveryLabel = (v: string) =>
    t(`projectHandovers.deliveryStatuses.${v}`, { defaultValue: v });
  const { hasPermission } = useAuth();
  const canSubmit = hasPermission("project_handover.manage") || hasPermission("project_handover.submit");
  const qc = useQueryClient();
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState("");
  const [review, setReview] = useState<FormData | null>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (open && step > 0) stepHeading.current?.focus();
  }, [open, step]);
  const [managerId, setManagerId] = useState("");
  const [templateLoading, setTemplateLoading] = useState(false);
  const [editing, setEditing] = useState<Handover | null>(null);
  const [selected, setSelected] = useState<Handover | null>(null);
  const [reviewing, setReviewing] = useState<Handover | null>(null);
  const [reviewDecisions, setReviewDecisions] = useState<Record<number, "DELIVERED" | "PENDING" | "HOLD">>({});
  const [reviewNotes, setReviewNotes] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Handover | null>(null);
  const [clientDialog, setClientDialog] = useState(false);
  const [client, setClient] = useState<ClientOption | null>(null);
  const [clientSearchInput, setClientSearchInput] = useState("");
  const [clientSearch, setClientSearch] = useState("");
  const [recipientIds, setRecipientIds] = useState<number[]>([]);
  const [notice, setNotice] = useState<string>("");
  const [lines, setLines] = useState<Line[]>([blankLine()]);
  const [points, setPoints] = useState<PendingPoint[]>([]);
  const [sourceTemplates, setSourceTemplates] = useState<
    Array<{ template_id: number; template_version: number }>
  >([]);
  const [comment, setComment] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [failedDocuments, setFailedDocuments] = useState<string[]>([]);
  const handovers = useQuery({
    queryKey: ["project-handovers"],
    queryFn: async () => (await api.get<Handover[]>("/project-handovers")).data,
  });
  useEffect(() => {
    const timeout = window.setTimeout(() => setClientSearch(clientSearchInput.trim()), 250);
    return () => window.clearTimeout(timeout);
  }, [clientSearchInput]);
  const clientsQuery = useQuery({
    queryKey: ["project-handover-clients", clientSearch],
    enabled: open && step === 0 && clientSearch === clientSearchInput.trim(),
    queryFn: ({ signal }) => getAllOptionPages<ClientOption>("/project-handovers/options/clients", signal, { search: clientSearch || undefined }),
  });
  const clientSearchPending = clientSearch !== clientSearchInput.trim();
  const products = useQuery({
    queryKey: ["project-handover-products", language],
    enabled: canSubmit || hasPermission("project_handover.edit_pending"),
    queryFn: async () =>
      (await api.get<Option[]>("/project-handovers/options/products")).data.map(
        (x) => ({ ...x, name: getLocalizedName(x, language) }),
      ),
  });
  const engineers = useQuery({
    queryKey: ["handover-engineers"],
    queryFn: async () =>
      (await api.get<Option[]>("/project-handovers/options/engineers")).data,
  });
  const managerOptions = useQuery({
    queryKey: ["handover-project-managers"],
    queryFn: async () =>
      (await api.get<Option[]>("/project-handovers/options/project-managers")).data,
    enabled: open,
  });
  const scopeCatalog = useQuery({
    queryKey: ["project-handover-scope-catalog"],
    enabled: canSubmit || hasPermission("project_handover.edit_pending"),
    queryFn: async () =>
      (await api.get<ScopeCatalog>("/project-handovers/options/scope-catalog"))
        .data,
  });
  const create = useMutation({
    mutationFn: async (payload: object) => {
      let row = (await api.post<Handover>("/project-handovers", payload)).data;
      const failedFiles: string[] = [];
      for (const file of files) {
        const form = new FormData();
        form.append("upload", file);
        try {
          row = (await api.post<Handover>(`/project-handovers/${row.id}/documents`, form)).data;
        } catch {
          failedFiles.push(file.name);
        }
      }
      return { row, failedFiles };
    },
    onSuccess: async ({ row, failedFiles }) => {
      setFailedDocuments(failedFiles);
      setOpen(false);
      setSelected(row);
      await qc.invalidateQueries({ queryKey: ["project-handovers"] });
    },
  });
  const update = useMutation({
    mutationFn: async (payload: object) =>
      (await api.patch<Handover>(`/project-handovers/${editing?.id}`, payload))
        .data,
    onSuccess: async (row) => {
      setOpen(false);
      setEditing(null);
      setSelected(row);
      await qc.invalidateQueries({ queryKey: ["project-handovers"] });
    },
  });
  const deliveryReview = useMutation({
    mutationFn: async (decision: "CONFIRM" | "RETURN") => {
      if (!reviewing) throw new Error(t("projectHandovers.reviewFlow.failed"));
      return (await api.post<Handover>(`/project-handovers/${reviewing.id}/review`, {
        revision: reviewing.review_revision, decision, notes: reviewNotes.trim() || null,
        products: Object.entries(reviewDecisions).map(([id, status]) => ({ product_line_id: Number(id), status })),
      })).data;
    },
    onSuccess: async row => {
      setReviewing(null);
      setSelected(row);
      await qc.invalidateQueries({ queryKey: ["project-handovers"] });
    },
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/project-handovers/${id}`),
    onSuccess: async (_, id) => {
      setDeleteTarget(null);
      setSelected(null);
      qc.setQueryData<Handover[]>(["project-handovers"], rows => rows?.filter(row => row.id !== id));
      await qc.invalidateQueries({ queryKey: ["project-handovers"] });
      setNotice(t("projectHandovers.deleted"));
    },
  });
  const addComment = useMutation({
    mutationFn: async () =>
      (
        await api.post<Handover>(
          `/project-handovers/${selected?.id}/comments`,
          { body: comment },
        )
      ).data,
    onSuccess: (row) => {
      setSelected(row);
      setComment("");
    },
  });
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("upload", file);
      return (
        await api.post<Handover>(
          `/project-handovers/${selected?.id}/documents`,
          form,
        )
      ).data;
    },
    onSuccess: (row) => setSelected(row),
  });
  const applyTemplates = async (ids: number[]) => {
    if (!ids.length) {
      setSourceTemplates([]);
      setLines([blankLine()]);
      setPoints([]);
      return;
    }
    const scopes = await Promise.all(
      ids.map(async (id) =>
        (
          await api.get<{
            template_id: number;
            template_version: number;
            rows: Array<{
              product_id: number;
              product_module_id?: number;
              service_id?: number;
            }>;
          }>(`/project-handovers/options/templates/${id}/scope`)
        ).data,
      ),
    );
    setSourceTemplates(
      scopes.map((scope) => ({
        template_id: scope.template_id,
        template_version: scope.template_version,
      })),
    );
    const uniqueRows = new Map<string, (typeof scopes)[number]["rows"][number]>();
    scopes.flatMap((scope) => scope.rows).forEach((row) => {
      uniqueRows.set(
        `${row.product_id}:${row.product_module_id ?? ""}:${row.service_id ?? ""}`,
        row,
      );
    });
    setLines(
      groupScopedLines([...uniqueRows.values()].map((row) => ({
        ...blankLine(),
        product_id: String(row.product_id),
        moduleIds: row.product_module_id ? [String(row.product_module_id)] : [],
        service_id: row.service_id ? String(row.service_id) : "",
      }))),
    );
    setPoints([]);
  };
  const resetWizard = () => {
    create.reset();
    update.reset();
    setStep(0);
    setStepError("");
    setReview(null);
    setFailedDocuments([]);
  };
  const startCreate = () => {
    resetWizard();
    setManagerId("");
    setEditing(null);
    setClient(null);
    setClientSearchInput("");
    setRecipientIds([]);
    setLines([blankLine()]);
    setPoints([]);
    setSourceTemplates([]);
    setFiles([]);
    setOpen(true);
  };
  const startEdit = (row: Handover) => {
    resetWizard();
    setManagerId(row.project_manager_user_id ? String(row.project_manager_user_id) : "");
    setFiles([]);
    setEditing(row);
    setClient({ id: row.client_id, name: row.client_name });
    setClientSearchInput("");
    setRecipientIds(row.recipients.map((x) => x.user_id));
    setSourceTemplates(
      row.source_templates?.length
        ? row.source_templates
        : row.source_template_id && row.source_template_version
          ? [{ template_id: row.source_template_id, template_version: row.source_template_version }]
          : [],
    );
    setLines(
      row.products.length
        ? groupScopedLines(row.products.map((x) => ({
            product_id: String(x.product_id),
            moduleIds: x.product_module_id ? [String(x.product_module_id)] : [],
            service_id: x.service_id ? String(x.service_id) : "",
            delivery_status: x.delivery_status,
            delivered_version: x.delivered_version ?? "",
            delivery_percent:
              x.delivery_percent == null ? "" : String(x.delivery_percent),
            delivery_date: x.delivery_date ?? "",
            notes: x.notes ?? "",
          })))
        : [blankLine()],
    );
    setPoints(
      row.structured_pending_points.map((x) => ({
        product_id: String(x.product_id),
        product_module_id: x.product_module_id
          ? String(x.product_module_id)
          : "",
        service_id: x.service_id ? String(x.service_id) : "",
        description: x.description,
        status: x.status,
      })),
    );
    setSelected(null);
    setOpen(true);
  };
  const deliveryScopes = expandScope(lines);
  const scopeLabel = (scope: (typeof deliveryScopes)[number]) => {
    const historical = editing?.products.find((row) =>
      row.product_id === Number(scope.product_id) && (row.product_module_id ?? 0) === Number(scope.product_module_id),
    );
    return [
      products.data?.find((item) => item.id === Number(scope.product_id))?.name ?? historical?.product ?? scope.product_id,
      scopeCatalog.data?.modules.find((item) => item.id === Number(scope.product_module_id))?.name ?? historical?.module ?? scope.product_module_id,
      scopeCatalog.data?.services.find((item) => item.id === Number(scope.service_id))?.name ?? scope.service_id,
    ].filter(Boolean).join(" / ");
  };
  const saving = create.isPending || update.isPending;
  const isReview = step === wizardSteps.length - 1;
  const warrantyMonths = Number(review?.get("warranty_months") ?? 0);
  const acceptanceDate = String(review?.get("acceptance_date") ?? "");
  const enteredWarrantyStart = String(review?.get("warranty_start_date") ?? "");
  const usesAcceptanceDate = warrantyMonths > 0 && !enteredWarrantyStart && Boolean(acceptanceDate);
  const warrantyStart = enteredWarrantyStart || (usesAcceptanceDate ? acceptanceDate : "");
  const warrantyEnd = estimatedWarrantyEnd(warrantyStart, warrantyMonths);
  const canLinkProject = hasPermission("client.view") && hasPermission("project.portfolio.view");
  const linkedProjectNumber = String(review?.get("company_project_number") ?? "").trim();
  const linkedWarrantyTerms = useQuery({
    queryKey: ["handover-warranty-terms", client?.id, linkedProjectNumber],
    enabled: isReview && canLinkProject && hasPermission("contract.view") && Boolean(client && linkedProjectNumber),
    queryFn: async ({ signal }) => (await api.get<{
      id: number; number: string; start_date: string; end_date: string;
    }[]>("/project-handovers/options/warranty-terms", {
      params: { client_id: client?.id, project_number: linkedProjectNumber }, signal,
    })).data,
  });
  const editingFinalized = editing != null && isFinalizedHandover(editing.current_status);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setStepError("");
    if (!isReview) {
      const fields = event.currentTarget.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        `[data-delivery-step="${step}"] input:not([type="hidden"]), [data-delivery-step="${step}"] textarea`,
      );
      for (const field of fields) if (!field.reportValidity()) return;
      if (step === 0 && (!client || String(form.get("project_name") ?? "").trim().length < 3)) {
        setStepError(t("projectHandovers.projectRequired"));
        return;
      }
      if (step === 2 && !editingFinalized) {
        if (deliveryScopes.length > 100 || new Set(deliveryScopes.map(scopeKey)).size !== deliveryScopes.length) {
          setStepError(t("projectHandovers.uniqueScopes"));
          return;
        }
      }
      if (step === 4 && points.some((point) =>
        point.description.trim().length < 2 || !deliveryScopes.some((scope) => scopeKey(scope) === scopeKey(point)),
      )) {
        setStepError(t("projectHandovers.pendingScopeRequired"));
        return;
      }
      setReview(form);
      setStep(step + 1);
      return;
    }
    if (usesAcceptanceDate && !form.has("confirm_warranty_start")) {
      setStepError(t("projectHandovers.confirmWarrantyStart"));
      return;
    }
    if (linkedWarrantyTerms.isFetching) return;
    const customizations = Object.fromEntries(customizationKinds.map((kind) => [
      kind, String(form.get(`customization_${kind}`) ?? "").trim() || null,
    ]));
    const payload = {
      source_template_id: sourceTemplates[0]?.template_id ?? null,
      source_template_version: sourceTemplates[0]?.template_version ?? null,
      source_templates: sourceTemplates,
      project_name: String(form.get("project_name") ?? "").trim(),
      ...(canLinkProject && (linkedProjectNumber || editing?.company_project_number)
        ? { company_project_number: linkedProjectNumber || null }
        : {}),
      client_id: client?.id,
      recipient_user_ids: recipientIds,
      project_manager_user_id: managerId ? Number(managerId) : null,
      project_manager_id: managerId ? null : editing?.project_manager_id ?? null,
      ...(!managerId && editing && !editing.project_manager_user_id && !editing.project_manager_id
        ? { project_manager_name: editing.project_manager_name, project_manager_email: editing.project_manager_email, project_manager_phone: editing.project_manager_phone }
        : {}),
      customizations: Object.values(customizations).some(Boolean) ? customizations : null,
      warranty_months: form.get("warranty_months")
        ? Number(form.get("warranty_months"))
        : null,
      warranty_start_date: warrantyStart || null,
      acceptance_date: form.get("acceptance_date") || null,
      pending_points: editing?.pending_points ?? null,
      structured_pending_points: points
        .filter((x) => x.product_id && x.description.trim())
        .map((x) => ({
          ...x,
          product_id: Number(x.product_id),
          product_module_id: x.product_module_id
            ? Number(x.product_module_id)
            : null,
          service_id: x.service_id ? Number(x.service_id) : null,
        })),
      current_status: editingFinalized ? editing.current_status : form.get("current_status"),
      notes: form.get("notes") || null,
      products: editingFinalized ? editing.products : deliveryScopes
        .map((x) => ({
          ...x,
          product_id: Number(x.product_id),
          product_module_id: x.product_module_id
            ? Number(x.product_module_id)
            : null,
          service_id: x.service_id ? Number(x.service_id) : null,
          delivery_date:
            x.delivery_status === "DELIVERED"
              ? x.delivery_date || serverDateInput()
              : null,
          delivery_percent: x.delivery_percent
            ? Number(x.delivery_percent)
            : null,
        })),
    };
    if (editing) update.mutate(payload);
    else create.mutate(payload);
  };
  const canEdit = (row: Handover) => isFinalizedHandover(row.current_status)
    ? hasPermission("project_handover.manage")
    : hasPermission("project_handover.edit_pending") && ["DRAFT", "READY", "ON_HOLD"].includes(row.current_status);
  return (
    <Stack spacing={2.5}>
      <QuickCreateClientDialog
        open={clientDialog}
        onClose={() => setClientDialog(false)}
        onCreated={(client, warning) => {
          setClientDialog(false);
          setClient(client);
          setClientSearchInput("");
          void qc.invalidateQueries({ queryKey: ["project-handover-clients"] });
          setNotice(
            warning ??
              t("projectHandovers.clientCreated", { name: client.name }),
          );
        }}
      />
      <ProjectPageHeader
        title={t("projectHandovers.title")}
        description={t("projectHandovers.subtitle")}
        actions={canSubmit && (
          <Button variant="contained" startIcon={<Add />} onClick={startCreate}>
            {t("projectHandovers.reviewFlow.newHandover")}
          </Button>
        )}
      />
      {notice && <Alert onClose={() => setNotice("")}>{notice}</Alert>}
      {handovers.isError && (
        <Alert severity="error">{t("projectHandovers.loadFailed")}</Alert>
      )}
      {handovers.isPending && <LinearProgress aria-label={t("projectHandovers.loading")} />}
      {handovers.isSuccess && !handovers.data.length && <Alert severity="info">{t("projectHandovers.empty")}</Alert>}
      {!!handovers.data?.length && (
        <ProjectHandoverList handovers={handovers.data ?? []}
          canEdit={canEdit} onEdit={startEdit}
          onOpen={row => { setFailedDocuments([]); setSelected(row); }} />
      )}
      <Dialog
        open={!!selected}
        onClose={() => setSelected(null)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>
          {selected?.project_number} — {selected?.project_name}
        </DialogTitle>
        <DialogContent dividers>
          {selected && (
            <Stack spacing={2}>
              {failedDocuments.length > 0 && (
                <Alert severity="warning" onClose={() => setFailedDocuments([])}>
                  {t("projectHandovers.documentPartialFailure", { files: failedDocuments.join(", ") })}
                </Alert>
              )}
              {upload.isError && <Alert severity="error">{apiErrorMessage(upload.error, t("projectHandovers.uploadFailed"))}</Alert>}
              <Typography>
                <b>{t("projectHandovers.client")}:</b> {selected.client_name} ·{" "}
                <b>{t("projectHandovers.status")}:</b>{" "}
                {statusLabel(selected.current_status)}
              </Typography>
              <Typography>
                <b>{t("projectHandovers.supportRecipients")}:</b>{" "}
                {selected.recipients.map((x) => x.name).join(", ")}
              </Typography>
              <Typography>
                <b>{t("projectHandovers.warranty")}:</b>{" "}
                {selected.warranty_months ?? "—"} {t("projectHandovers.months")}{" "}
                · <b>{t("projectHandovers.acceptance")}:</b>{" "}
                {selected.acceptance_date
                  ? new Date(selected.acceptance_date).toLocaleDateString(
                      locale,
                    )
                  : "—"}
              </Typography>
              {selected.project_manager_name && (
                <Typography>
                  <b>{t("projectHandovers.projectManagerEmployee")}</b>{" · "}
                  {[selected.project_manager_name, selected.project_manager_email, selected.project_manager_phone].filter(Boolean).join(" · ")}
                </Typography>
              )}
              {customizationKinds.some((kind) => selected.customizations?.[kind]) && (
                <Stack spacing={1}>
                  <Typography variant="h6">{t("projectHandovers.wizard.customizations")}</Typography>
                  {customizationKinds.map((kind) => selected.customizations?.[kind] && (
                    <Box key={kind}>
                      <Typography variant="subtitle2">{t(`projectHandovers.customizationKinds.${kind}`)}</Typography>
                      <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{selected.customizations[kind]}</Typography>
                    </Box>
                  ))}
                </Stack>
              )}
              {selected.pending_points && (
                <Alert severity="warning">{selected.pending_points}</Alert>
              )}
              {selected.products.map((x, i) => (
                <Paper key={i} variant="outlined" sx={{ p: 1.5 }}>
                  {x.product}
                  {x.module ? ` / ${x.module}` : ""} —{" "}
                  <Chip size="small" label={x.delivery_status === "DELIVERED" && !isFinalizedHandover(selected.current_status)
                    ? t("projectHandovers.reviewFlow.reportedDelivered") : deliveryLabel(x.delivery_status)} />{" "}
                  {x.delivery_percent != null && `${x.delivery_percent}%`}
                </Paper>
              ))}
              {selected.notes && <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{selected.notes}</Typography>}
              <Typography variant="h6">
                {t("projectHandovers.deliveryAttachments")}
              </Typography>
              {(selected.documents ?? []).map((doc) => (
                <Stack key={doc.id} direction="row">
                  <Typography sx={{ flexGrow: 1 }}>
                    {doc.original_filename} ·{" "}
                    {(doc.size_bytes / 1024).toFixed(1)} KB
                  </Typography>
                  <Button
                    onClick={async () => {
                      const response = await api.get(
                        `/project-handovers/${selected.id}/documents/${doc.id}/download`,
                        { responseType: "blob" },
                      );
                      const url = URL.createObjectURL(response.data);
                      const anchor = document.createElement("a");
                      anchor.href = url;
                      anchor.download = doc.original_filename;
                      anchor.click();
                      URL.revokeObjectURL(url);
                    }}
                  >
                    {t("projectHandovers.download")}
                  </Button>
                </Stack>
              ))}
              <Button component="label" variant="outlined">
                {t("projectHandovers.attachDocument")}
                <input
                  hidden
                  type="file"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) upload.mutate(file);
                  }}
                />
              </Button>
              <Typography variant="h6">
                {t("projectHandovers.comments")}
              </Typography>
              {selected.comments.map((x, i) => (
                <Paper key={i} variant="outlined" sx={{ p: 1 }}>
                  <b>{x.author}</b> · {x.body}
                </Paper>
              ))}
              <Stack direction="row">
                <TextField
                  fullWidth
                  label={t("projectHandovers.addComment")}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <Button
                  disabled={comment.trim().length < 2}
                  onClick={() => addComment.mutate()}
                >
                  {t("projectHandovers.add")}
                </Button>
              </Stack>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          {selected?.can_review && selected.review_revision && (
            <Button variant="contained" onClick={() => {
              deliveryReview.reset();
              setReviewing(selected);
              setReviewDecisions({});
              setReviewNotes("");
            }}>{t("projectHandovers.reviewFlow.open")}</Button>
          )}
          {selected && hasPermission("project_handover.delete") && (
            <Button color="error" startIcon={<DeleteOutline />} onClick={() => {
              remove.reset();
              setDeleteTarget(selected);
            }}>
              {t("projectHandovers.deleteHandover")}
            </Button>
          )}
          {selected && canEdit(selected) && (
            <Button
              startIcon={<Edit />}
              variant="contained"
              onClick={() => startEdit(selected)}
            >
              {t("projectHandovers.editProject", { defaultValue: "Edit project" })}
            </Button>
          )}
          <Button onClick={() => setSelected(null)}>
            {t("projectHandovers.close")}
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!reviewing} fullWidth maxWidth="md" aria-labelledby="handover-review-title"
        onClose={() => { if (!deliveryReview.isPending) setReviewing(null); }}>
        <DialogTitle id="handover-review-title">{t("projectHandovers.reviewFlow.open")}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="subtitle2">{reviewing?.project_name} · {reviewing?.client_name}</Typography>
            {reviewing?.products.map(product => product.id != null && (
              <Stack key={product.id} direction={{ xs: "column", sm: "row" }} gap={1} alignItems={{ sm: "center" }}>
                <Box flexGrow={1}>
                  <Typography>{[product.product, product.module, product.service].filter(Boolean).join(" / ")}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t("projectHandovers.reviewFlow.reported", { status: deliveryLabel(product.delivery_status) })}
                    {product.delivery_date ? ` · ${product.delivery_date}` : ""}
                  </Typography>
                </Box>
                <TextField select size="small" label={t("projectHandovers.reviewFlow.productDecision")}
                  value={reviewDecisions[product.id] ?? ""} sx={{ minWidth: 190 }}
                  onChange={event => setReviewDecisions(previous => ({
                    ...previous, [product.id!]: event.target.value as "DELIVERED" | "PENDING" | "HOLD",
                  }))}>
                  <MenuItem value="DELIVERED">{t("projectHandovers.reviewFlow.confirmedProduct")}</MenuItem>
                  <MenuItem value="PENDING">{t("projectHandovers.reviewFlow.notDelivered")}</MenuItem>
                  <MenuItem value="HOLD">{deliveryLabel("HOLD")}</MenuItem>
                </TextField>
              </Stack>
            ))}
            <TextField multiline minRows={2} label={t("projectHandovers.reviewFlow.notes")} value={reviewNotes}
              onChange={event => setReviewNotes(event.target.value)} slotProps={{ htmlInput: { maxLength: 2000 } }} />
            {deliveryReview.isError && <Alert severity="error">{apiErrorMessage(deliveryReview.error, t("projectHandovers.reviewFlow.failed"))}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ flexWrap: "wrap" }}>
          <Button disabled={deliveryReview.isPending} onClick={() => setReviewing(null)}>{t("projectHandovers.cancel")}</Button>
          <Button disabled={deliveryReview.isPending || !reviewNotes.trim() || Object.keys(reviewDecisions).length !== reviewing?.products.length}
            onClick={() => deliveryReview.mutate("RETURN")}>{t("projectHandovers.reviewFlow.return")}</Button>
          <Button variant="contained" disabled={deliveryReview.isPending || !reviewing?.products.length ||
            !reviewing.products.every(product => product.id != null && reviewDecisions[product.id] === "DELIVERED")}
            onClick={() => deliveryReview.mutate("CONFIRM")}>{t("projectHandovers.reviewFlow.confirm")}</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!deleteTarget} onClose={() => { if (!remove.isPending) setDeleteTarget(null); }}
        aria-labelledby="delete-handover-title">
        <DialogTitle id="delete-handover-title">{t("projectHandovers.deleteHandover")}</DialogTitle>
        <DialogContent>
          <Typography>{t("projectHandovers.deleteConfirmation", {
            project: deleteTarget?.project_number,
            name: deleteTarget?.project_name,
          })}</Typography>
          {remove.isError && <Alert severity="error" sx={{ mt: 2 }}>
            {apiErrorMessage(remove.error, t("projectHandovers.deleteFailed"))}
          </Alert>}
        </DialogContent>
        <DialogActions>
          <Button autoFocus disabled={remove.isPending} onClick={() => setDeleteTarget(null)}>
            {t("projectHandovers.cancel")}
          </Button>
          <Button color="error" variant="contained" disabled={!deleteTarget || remove.isPending}
            onClick={() => { if (deleteTarget) remove.mutate(deleteTarget.id); }}>
            {t("projectHandovers.deleteHandover")}
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={open}
        onClose={() => { if (!saving && !templateLoading) setOpen(false); }}
        fullWidth
        fullScreen={mobile}
        maxWidth="lg"
        aria-labelledby="delivery-wizard-title"
      >
        <Box component="form" key={editing?.id ?? "new"} onSubmit={submit} noValidate
          sx={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1 }}>
          <DialogTitle id="delivery-wizard-title">
            {editing
              ? t("projectHandovers.editProjectTitle", {
                  number: editing.project_number,
                  defaultValue: "Edit project · {{number}}",
                })
              : t("projectHandovers.deliverImplementation")}
          </DialogTitle>
          <Box sx={{ px: { xs: 2, sm: 3 }, pb: 2 }}>
            {mobile ? (
              <LinearProgress variant="determinate" value={(step + 1) * 100 / wizardSteps.length}
                aria-label={t("projectHandovers.stepProgress", { step: step + 1, total: wizardSteps.length })} />
            ) : (
              <Stepper activeStep={step}>
                {wizardSteps.map((key) => <Step key={key}><StepLabel>{t(`projectHandovers.wizard.${key}`)}</StepLabel></Step>)}
              </Stepper>
            )}
          </Box>
          <DialogContent dividers>
            <Stack spacing={2.5}>
              <Box>
                <Typography component="h2" variant="h6" tabIndex={-1} ref={stepHeading}>
                  {t(`projectHandovers.wizard.${wizardSteps[step]}`)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {t(`projectHandovers.wizardHelp.${wizardSteps[step]}`)}
                </Typography>
              </Box>
              {stepError && <Alert severity="error">{stepError}</Alert>}
              <Stack spacing={2} data-delivery-step="0" sx={{ display: step === 0 ? "flex" : "none" }}>
              {!editing && (
                <Alert severity="info">
                  {t("projectHandovers.numberAutomatic")}
                </Alert>
              )}
              <TextField
                required
                name="project_name"
                label={t("projectHandovers.projectName")}
                defaultValue={editing?.project_name ?? ""}
                slotProps={{ htmlInput: { maxLength: 200, minLength: 3 } }}
                fullWidth
              />
              {canLinkProject && <TextField
                name="company_project_number"
                label={t("projectHandovers.linkedProjectNumber")}
                defaultValue={editing?.company_project_number ?? ""}
                slotProps={{ htmlInput: { maxLength: 50 } }}
              />}
              <Stack direction="row" gap={1}>
                <Autocomplete
                  fullWidth
                  value={client}
                  options={clientSearchPending ? [] : clientsQuery.data ?? []}
                  loading={clientSearchPending || clientsQuery.isFetching}
                  loadingText={t("projectHandovers.clientsLoading")}
                  noOptionsText={t(clientsQuery.isError ? "projectHandovers.clientsLoadFailed" : "projectHandovers.noClientsFound")}
                  filterOptions={(options) => options}
                  getOptionKey={(option) => option.id}
                  getOptionLabel={(option) => option.code ? `${option.name} · ${option.code}` : option.name}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  onInputChange={(_, value, reason) => setClientSearchInput(reason === "input" ? value : "")}
                  onChange={(_, value) => setClient(value)}
                  renderInput={(params) => (
                    <TextField {...params} label={t("projectHandovers.client")} required
                      inputProps={{ ...params.inputProps, maxLength: 100 }} />
                  )}
                />
                {hasPermission("project_handover.client.create") && (
                  <Button onClick={() => setClientDialog(true)}>
                    {t("projectHandovers.createClient")}
                  </Button>
                )}
              </Stack>
              </Stack>
              <Stack spacing={2} data-delivery-step="1" sx={{ display: step === 1 ? "flex" : "none" }}>
              <TextField
                select
                name="recipient_user_ids"
                label={t("projectHandovers.deliverToEngineers")}
                value={recipientIds.map(String)}
                onChange={(e) =>
                  setRecipientIds(
                    (typeof e.target.value === "string"
                      ? e.target.value.split(",")
                      : e.target.value
                    ).map(Number),
                  )
                }
                helperText={engineers.isError ? t("projectHandovers.peopleLoadFailed") :
                  engineers.isSuccess && !engineers.data.length ? t("projectHandovers.noSupportEmployees") : undefined}
                slotProps={{ select: { multiple: true } }}
              >
                {editing?.recipients.filter((x) => recipientIds.includes(x.user_id) && !engineers.data?.some((option) => option.id === x.user_id)).map((x) => (
                  <MenuItem key={x.user_id} value={String(x.user_id)}>{x.name}</MenuItem>
                ))}
                {(engineers.data ?? []).map((x) => (
                  <MenuItem key={x.id} value={String(x.id)}>
                    {x.full_name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label={t("projectHandovers.projectManagerEmployee")}
                value={managerId}
                onChange={(e) => setManagerId(e.target.value)}
                fullWidth
                helperText={managerOptions.isError ? t("projectHandovers.peopleLoadFailed") :
                  managerOptions.isSuccess && !managerOptions.data.length ? t("projectHandovers.noProjectManagers") :
                  t("projectHandovers.managerProfileHelp")}
              >
                <MenuItem value="">{t("projectHandovers.none")}</MenuItem>
                {editing?.project_manager_user_id && managerId === String(editing.project_manager_user_id) && !managerOptions.data?.some((x) => x.id === editing.project_manager_user_id) && (
                  <MenuItem value={String(editing.project_manager_user_id)}>{editing.project_manager_name}</MenuItem>
                )}
                {managerOptions.data?.map((x) => (
                  <MenuItem key={x.id} value={String(x.id)}>{x.full_name}</MenuItem>
                ))}
              </TextField>
              {!managerId && editing?.project_manager_name && !editing.project_manager_user_id && (
                <Typography variant="body2" color="text.secondary">{editing.project_manager_name}</Typography>
              )}
              </Stack>
              <Stack spacing={2} data-delivery-step="2" sx={{ display: step === 2 ? "flex" : "none" }}>
              {editingFinalized ? (
                <Stack gap={0.75}>
                  <Alert severity="info">{t("projectHandovers.reviewFlow.confirmedScope")}</Alert>
                  {editing.products.map((product, index) => (
                    <Typography key={product.id ?? index} variant="body2">
                      {[product.product, product.module, product.service, deliveryLabel(product.delivery_status)].filter(Boolean).join(" · ")}
                    </Typography>
                  ))}
                </Stack>
              ) : <>
              <TextField
                select
                label={t("projectHandovers.contractTemplate", { defaultValue: "Contract templates" })}
                disabled={templateLoading || !hasPermission("project_handover.contract_template.apply")}
                value={sourceTemplates.map((item) => String(item.template_id))}
                onChange={(e) => {
                  const value = e.target.value;
                  const ids = (typeof value === "string" ? value.split(",") : value).map(Number);
                  setTemplateLoading(true);
                  setStepError("");
                  void applyTemplates(ids)
                    .catch((error: unknown) => setStepError(apiErrorMessage(error, t("projectHandovers.templateLoadFailed"))))
                    .finally(() => setTemplateLoading(false));
                }}
                helperText={t("projectHandovers.multipleTemplatesHelp", {
                  defaultValue:
                    "Selected templates are merged; duplicate product/module/service rows appear once.",
                })}
                slotProps={{ select: { multiple: true } }}
              >
                {(scopeCatalog.data?.templates ?? []).map((x) => (
                  <MenuItem key={x.id} value={String(x.id)}>
                    {x.name} · v{x.version}
                  </MenuItem>
                ))}
              </TextField>
              <Typography variant="h6">
                {t("projectHandovers.productsModules", { defaultValue: "Products and modules" })}
              </Typography>
              {lines.map((line, index) => (
                <Stack
                  key={index}
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "minmax(0,1fr)", sm: "repeat(2,minmax(0,1fr))", lg: "repeat(4,minmax(0,1fr))" },
                    gap: 1.5, p: 1.5, border: 1, borderColor: "divider", borderRadius: 2,
                  }}
                >
                  <TextField
                    select
                    required={!editing || editing.products.length > 0}
                    fullWidth
                    label={t("projectHandovers.product", { defaultValue: "Product" })}
                    value={line.product_id}
                    onChange={(e) =>
                      setLines((v) =>
                        v.map((x, i) =>
                          i === index
                            ? { ...x, product_id: String(e.target.value), moduleIds: [] }
                            : x,
                        ),
                      )
                    }
                  >
                    <MenuItem value="" disabled>{t("projectHandovers.selectProduct")}</MenuItem>
                    {products.data?.map((x) => (
                      <MenuItem key={x.id} value={x.id}>
                        {x.name}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    select
                    fullWidth
                    label={t("projectHandovers.multipleModules")}
                    value={line.moduleIds}
                    disabled={!line.product_id}
                    slotProps={{ select: { multiple: true } }}
                    onChange={(event) => {
                      const value = event.target.value;
                      const moduleIds = typeof value === "string" ? value.split(",") : value;
                      setLines((current) => current.map((item, i) => i === index ? { ...item, moduleIds } : item));
                    }}
                  >
                    {line.moduleIds.filter((id) => !scopeCatalog.data?.modules.some((item) =>
                      item.id === Number(id) && item.product_id === Number(line.product_id),
                    )).map((id) => (
                      <MenuItem key={id} value={id}>
                        {editing?.products.find((item) => item.product_module_id === Number(id))?.module ?? id}
                      </MenuItem>
                    ))}
                    {scopeCatalog.data?.modules
                      .filter((x) => x.product_id === Number(line.product_id))
                      .map((x) => (
                        <MenuItem key={x.id} value={String(x.id)}>{getLocalizedName(x, language)}</MenuItem>
                      ))}
                  </TextField>
                  <TextField
                    select
                    fullWidth
                    label={t("projectHandovers.service", { defaultValue: "Service" })}
                    value={line.service_id}
                    onChange={(e) =>
                      setLines((v) =>
                        v.map((x, i) =>
                          i === index
                            ? { ...x, service_id: e.target.value }
                            : x,
                        ),
                      )
                    }
                  >
                    <MenuItem value="">{t("projectHandovers.none", { defaultValue: "None" })}</MenuItem>
                    {scopeCatalog.data?.services.map((x) => (
                      <MenuItem key={x.id} value={x.id}>
                        {x.name}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    select
                    fullWidth
                    label={t("projectHandovers.deliveryStatus")}
                    value={line.delivery_status}
                    onChange={(e) =>
                      setLines((v) =>
                        v.map((x, i) =>
                          i === index
                            ? { ...x, delivery_status: e.target.value }
                            : x,
                        ),
                      )
                    }
                  >
                    {["DELIVERED", "PENDING", "HOLD"].map((x) => (
                      <MenuItem key={x} value={x}>
                        {deliveryLabel(x)}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    fullWidth
                    label={t("projectHandovers.version")}
                    value={line.delivered_version}
                    onChange={(e) =>
                      setLines((v) =>
                        v.map((x, i) =>
                          i === index
                            ? { ...x, delivered_version: e.target.value }
                            : x,
                        ),
                      )
                    }
                  />
                  <TextField
                    type="date"
                    fullWidth
                    label={t("projectHandovers.deliveryDate")}
                    value={line.delivery_date}
                    disabled={line.delivery_status !== "DELIVERED"}
                    slotProps={{ inputLabel: { shrink: true } }}
                    onChange={(e) =>
                      setLines((v) =>
                        v.map((x, i) =>
                          i === index
                            ? { ...x, delivery_date: e.target.value }
                            : x,
                        ),
                      )
                    }
                  />
                  <TextField
                    label={t("projectHandovers.deliveryPercent")}
                    type="number"
                    slotProps={{ htmlInput: { min: 0, max: 100, step: "any" } }}
                    fullWidth
                    value={line.delivery_percent}
                    onChange={(e) =>
                      setLines((v) =>
                        v.map((x, i) =>
                          i === index
                            ? { ...x, delivery_percent: e.target.value }
                            : x,
                        ),
                      )
                    }
                  />
                  <Button
                    color="error"
                    onClick={() =>
                      setLines((v) => v.filter((_, i) => i !== index))
                    }
                  >
                    {t("projectHandovers.remove")}
                  </Button>
                </Stack>
              ))}
              <Button onClick={() => setLines((v) => [...v, blankLine()])}>
                {t("projectHandovers.addProductModule")}
              </Button>
              </>}
              </Stack>
              <Stack spacing={2} data-delivery-step="3" sx={{ display: step === 3 ? "flex" : "none" }}>
                {customizationKinds.map((kind) => (
                  <TextField key={kind} name={`customization_${kind}`}
                    label={t(`projectHandovers.customizationKinds.${kind}`)}
                    helperText={t(`projectHandovers.customizationHints.${kind}`)}
                    defaultValue={editing?.customizations?.[kind] ?? ""} multiline minRows={2}
                    slotProps={{ htmlInput: { maxLength: 5000 } }} />
                ))}
              </Stack>
              <Stack spacing={2} data-delivery-step="4" sx={{ display: step === 4 ? "flex" : "none" }}>
              <Stack direction={{ xs: "column", sm: "row" }} gap={1}>
                <TextField
                  name="warranty_months"
                  type="number"
                  slotProps={{ htmlInput: { min: 0, max: 120, step: 1 } }}
                  label={t("projectHandovers.warrantyMonths")}
                  defaultValue={editing?.warranty_months ?? ""}
                />
                <TextField
                  name="warranty_start_date"
                  type="date"
                  label={t("projectHandovers.warrantyStarts")}
                  defaultValue={editing?.warranty_start_date ?? ""}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
                <TextField
                  name="acceptance_date"
                  type="date"
                  label={t("projectHandovers.acceptanceDate")}
                  defaultValue={editing?.acceptance_date ?? ""}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
                <TextField
                  select
                  name="current_status"
                  label={t("projectHandovers.currentStatus")}
                  defaultValue={editing?.current_status ?? "READY"}
                  disabled={editingFinalized}
                >
                  {(editingFinalized ? [editing.current_status] : ["DRAFT", "READY", "ON_HOLD"]).map(
                    (x) => (
                      <MenuItem key={x} value={x}>
                        {statusLabel(x)}
                      </MenuItem>
                    ),
                  )}
                </TextField>
              </Stack>
              <Divider />
              <Typography variant="subtitle1" fontWeight={700}>
                {t("projectHandovers.structuredPendingPoints", { defaultValue: "Pending points" })}
              </Typography>
              {points.map((point, index) => (
                <Stack key={index} direction={{ xs: "column", md: "row" }} gap={1}>
                  <TextField
                    select
                    fullWidth
                    sx={{ minWidth: { md: 280 }, flex: { md: "1 1 320px" } }}
                    label={t("projectHandovers.product", { defaultValue: "Product / module / service" })}
                    value={deliveryScopes.some((scope) => scopeKey(scope) === scopeKey(point)) ? scopeKey(point) : ""}
                    onChange={(event) => {
                      const scope = deliveryScopes.find((item) => scopeKey(item) === event.target.value);
                      if (scope) setPoints((current) => current.map((item, i) => i === index ? {
                        ...item,
                        product_id: scope.product_id,
                        product_module_id: scope.product_module_id,
                        service_id: scope.service_id,
                      } : item));
                    }}
                  >
                    {deliveryScopes.map((scope) => (
                      <MenuItem key={scopeKey(scope)} value={scopeKey(scope)}>
                        {scopeLabel(scope)}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    required
                    label={t("projectHandovers.pendingPointDescription", { defaultValue: "Pending point description" })}
                    value={point.description}
                    onChange={(e) =>
                      setPoints((v) =>
                        v.map((x, i) =>
                          i === index
                            ? { ...x, description: e.target.value }
                            : x,
                        ),
                      )
                    }
                    fullWidth
                  />
                  <TextField
                    select
                    fullWidth
                    sx={{ minWidth: { md: 160 }, flex: { md: "0 1 180px" } }}
                    label={t("projectHandovers.pendingPointStatus", { defaultValue: "Point status" })}
                    value={point.status}
                    onChange={(e) =>
                      setPoints((v) =>
                        v.map((x, i) =>
                          i === index ? { ...x, status: e.target.value } : x,
                        ),
                      )
                    }
                  >
                    <MenuItem value="OPEN">
                      {t("projectHandovers.open")}
                    </MenuItem>
                    <MenuItem value="RESOLVED">
                      {t("projectHandovers.resolved")}
                    </MenuItem>
                  </TextField>
                  <Button
                    color="error"
                    onClick={() =>
                      setPoints((v) => v.filter((_, i) => i !== index))
                    }
                  >
                    {t("projectHandovers.remove")}
                  </Button>
                </Stack>
              ))}
              <Button disabled={!deliveryScopes.length} onClick={() => setPoints((v) => [...v, blankPoint()])}>
                {t("projectHandovers.addPendingPoint", { defaultValue: "Add pending point" })}
              </Button>
              <TextField
                name="notes"
                label={t("projectHandovers.statusNotes")}
                defaultValue={editing?.notes ?? ""}
                multiline
              />
              {!editing && (
                <Button component="label">
                  {t("projectHandovers.selectDocuments")}
                  <input
                    hidden
                    multiple
                    type="file"
                    onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
                  />
                </Button>
              )}
              {files.length > 0 && <Typography variant="body2">{files.map((file) => file.name).join(", ")}</Typography>}
              </Stack>
              {isReview && review && (
                <Stack spacing={2} divider={<Divider flexItem />}>
                  <Box>
                    <Typography variant="subtitle1" fontWeight={700}>{String(review.get("project_name"))}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {client?.name} · {statusLabel(editingFinalized ? editing.current_status : String(review.get("current_status") ?? "READY"))}
                    </Typography>
                  </Box>
                  <Stack spacing={1}>
                    <Typography variant="body2">
                      <strong>{t("projectHandovers.projectManagerEmployee")}</strong>{" · "}
                      {managerOptions.data?.find((item) => item.id === Number(managerId))?.full_name ??
                        (managerId === String(editing?.project_manager_user_id ?? "") ? editing?.project_manager_name : null) ?? "—"}
                    </Typography>
                    <Typography variant="body2">
                      <strong>{t("projectHandovers.supportRecipients")}</strong>{" · "}
                      {recipientIds.map((id) => engineers.data?.find((item) => item.id === id)?.full_name ??
                        editing?.recipients.find((item) => item.user_id === id)?.name ?? id).join(", ") || "—"}
                    </Typography>
                    <Typography variant="body2">
                      {t("projectHandovers.reviewCounts", { scope: deliveryScopes.length, pending: points.length, files: files.length })}
                    </Typography>
                  </Stack>
                  {deliveryScopes.length > 0 && (
                    <Stack spacing={0.5}>
                      <Typography variant="subtitle2">{t("projectHandovers.wizard.scope")}</Typography>
                      {deliveryScopes.map((scope) => (
                        <Typography key={scopeKey(scope)} variant="body2">
                          {scopeLabel(scope)} · {deliveryLabel(scope.delivery_status)}
                          {scope.delivered_version && ` · ${scope.delivered_version}`}
                        </Typography>
                      ))}
                    </Stack>
                  )}
                  {(points.length > 0 || Boolean(review.get("warranty_months")) || Boolean(acceptanceDate) || Boolean(warrantyStart)) && (
                    <Stack spacing={0.5}>
                      <Typography variant="subtitle2">{t("projectHandovers.wizard.readiness")}</Typography>
                      {Boolean(review.get("warranty_months")) && <Typography variant="body2">
                        {t("projectHandovers.warranty")} · {String(review.get("warranty_months"))} {t("projectHandovers.months")}
                      </Typography>}
                      {Boolean(review.get("acceptance_date")) && <Typography variant="body2">
                        {t("projectHandovers.acceptance")} · {String(review.get("acceptance_date"))}
                      </Typography>}
                      {warrantyStart && <Typography variant="body2">
                        {t("projectHandovers.warrantyStarts")} · {warrantyStart}
                      </Typography>}
                      {warrantyEnd && <Typography variant="body2">
                        {t("projectHandovers.estimatedWarrantyEnd")} · {warrantyEnd}
                      </Typography>}
                      {usesAcceptanceDate && <FormControlLabel
                        control={<Checkbox name="confirm_warranty_start" />}
                        label={t("projectHandovers.confirmWarrantyStart")}
                      />}
                      {points.map((point, index) => <Typography key={index} variant="body2">{point.description}</Typography>)}
                    </Stack>
                  )}
                  {linkedProjectNumber && linkedWarrantyTerms.isFetching && <LinearProgress
                    aria-label={t("projectHandovers.checkingLinkedWarrantyTerms")}
                  />}
                  {linkedWarrantyTerms.isError && <Alert severity="warning">
                    {apiErrorMessage(linkedWarrantyTerms.error, t("projectHandovers.linkedWarrantyTermsFailed"))}
                  </Alert>}
                  {linkedWarrantyTerms.data?.map((term) => {
                    const differs = (warrantyStart && term.start_date !== warrantyStart)
                      || (warrantyEnd && term.end_date !== warrantyEnd);
                    return <Alert severity={differs ? "warning" : "info"} key={term.id}>
                      {t(differs ? "projectHandovers.linkedWarrantyDateMismatch" : "projectHandovers.linkedWarrantyTerm", term)}
                    </Alert>;
                  })}
                  {customizationKinds.some((kind) => String(review.get(`customization_${kind}`) ?? "").trim()) &&
                    <Stack spacing={1}>
                      {customizationKinds.map((kind) => {
                        const value = String(review.get(`customization_${kind}`) ?? "").trim();
                        return value && <Box key={kind}>
                          <Typography variant="subtitle2">{t(`projectHandovers.customizationKinds.${kind}`)}</Typography>
                          <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{value}</Typography>
                        </Box>;
                      })}
                    </Stack>}
                </Stack>
              )}
              {(create.isError || update.isError) && isReview && (
                <Alert severity="error">
                  {apiErrorMessage(editing ? update.error : create.error,
                    t(editing ? "projectHandovers.updateFailed" : "projectHandovers.createFailed"))}
                </Alert>
              )}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 1.5 }}>
            <Button onClick={() => setOpen(false)} disabled={saving || templateLoading}>
              {t("projectHandovers.cancel")}
            </Button>
            <Box flexGrow={1} />
            {step > 0 && <Button onClick={() => { setStepError(""); setStep(step - 1); }} disabled={saving || templateLoading}>
              {t("projectHandovers.back")}
            </Button>}
            <Button type="submit" variant="contained" disabled={saving || templateLoading || (isReview && linkedWarrantyTerms.isFetching)}>
              {isReview
                ? t(editing ? "projectHandovers.saveChanges"
                  : review?.get("current_status") === "DRAFT" ? "projectHandovers.saveDraft"
                  : review?.get("current_status") === "READY" ? "projectHandovers.reviewFlow.submit"
                  : "projectHandovers.saveHandover")
                : t("projectHandovers.next")}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
