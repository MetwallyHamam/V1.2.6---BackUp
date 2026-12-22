import { Alert, Box, Button, CircularProgress, Divider, MenuItem, Paper, Stack, Step, StepLabel, Stepper, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { getLocalizedName } from "../i18n/localizedMasterData";

type Option = { id: number; name: string; name_ar?: string | null; code?: string };
type Catalog = {
  clients?: Option[];
  products: Option[];
  modules: (Option & { product_id: number })[];
  services: (Option & { module_ids?: number[]; estimated_effort_minutes?: number | null })[];
};
type FormField = { field_key: string; is_required: boolean; is_visible: boolean };
type Contact = { id: number; full_name: string; is_active: boolean };
type ExtraScope = {
  requester_contact_id: string; branch_id: string; category_id: string;
  subcategory_id: string; environment_id: string; affected_users: string; first_occurred_at: string;
};
const emptyScope: ExtraScope = {
  requester_contact_id: "", branch_id: "", category_id: "", subcategory_id: "",
  environment_id: "", affected_users: "", first_occurred_at: "",
};

const steps = ["Scope", "Business need", "Acceptance criteria", "Review"];
const defaultChangeServiceCode = "10027";
const priorities = { LOW: "P4", MEDIUM: "P3", HIGH: "P2", CRITICAL: "P1" } as const;

export function CreateChangeRequestPage({ portal = false }: { portal?: boolean }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [params] = useSearchParams();
  const navigation = state as {
    returnTo?: string;
    workPlan?: { id: number; version: number; clientId: number; subject: string; description: string };
  } | null;
  const workPlan = !portal && navigation?.workPlan?.id === Number(params.get("work_plan")) ? navigation?.workPlan : undefined;
  const queryClient = useQueryClient();
  const { t, i18n } = useTranslation();
  const label = (item?: Option) => item ? getLocalizedName(item, i18n.language) : "None selected";
  const [step, setStep] = useState(0);
  const [scope, setScope] = useState({
    client: workPlan ? String(workPlan.clientId) : "", product: "", module: "", service: null as string | null, estimate: null as string | null,
  });
  const [extraScope, setExtraScope] = useState(emptyScope);
  const [screen, setScreen] = useState("");
  const [screenUrl, setScreenUrl] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [createdTicketId, setCreatedTicketId] = useState<number | null>(null);
  const [details, setDetails] = useState({
    kind: "UPDATE_EXISTING_FEATURE", subject: workPlan?.subject ?? "", purpose: "", description: workPlan?.description ?? "", impact: "",
    result: "", access: "", priority: "MEDIUM" as keyof typeof priorities,
  });
  const [creationKey] = useState(() => globalThis.crypto?.randomUUID?.() ?? `change-request-${Date.now()}-${Math.random()}`);
  const backToList = portal ? "/portal/change-requests" : navigation?.returnTo ?? "/tickets";
  const clients = useQuery({
    queryKey: ["change-request-client-options", portal],
    queryFn: async () => portal
      ? (await api.get<Catalog>("/portal/catalog")).data.clients ?? []
      : (await api.get<Option[]>("/clients/ticket-options")).data,
  });
  const clientId = scope.client || (clients.data?.length === 1 ? String(clients.data[0].id) : "");
  const catalog = useQuery({
    queryKey: ["change-request-create-catalog", portal, clientId],
    enabled: Boolean(clientId),
    queryFn: async () => (await api.get<Catalog>(portal ? "/portal/catalog" : "/ticket-contract-catalog", {
      params: { client_id: Number(clientId) },
    })).data,
  });
  const types = useQuery({
    queryKey: ["change-request-ticket-type"],
    queryFn: async () => (await api.get<(Option & { is_active?: boolean })[]>("/ticket-types")).data
      .find((type) => type.code === "CHANGE_REQUEST" && type.is_active !== false) ?? null,
  });
  const formSettings = useQuery({
    queryKey: ["ticket-form-fields"],
    enabled: !portal,
    queryFn: async () => (await api.get<FormField[]>("/system/ticket-form-fields")).data,
  });
  const required = (key: string) => !portal && Boolean(formSettings.data?.some(
    (field) => field.field_key === key && field.is_required && field.is_visible,
  ));
  const scopeOptionEndpoints = {
    branch_id: `/clients/${clientId}/branches`,
    category_id: "/ticket-categories",
    subcategory_id: `/ticket-categories/${extraScope.category_id}/subcategories`,
    environment_id: "/environments",
  };
  const contacts = useQuery({
    queryKey: ["change-request-contacts", clientId],
    enabled: Boolean(clientId) && required("requester_contact_id"),
    queryFn: async () => (await api.get<Contact[]>("/contacts", { params: { client_id: Number(clientId) } })).data
      .filter((contact) => contact.is_active)
      .map(({ id, full_name }) => ({ id, name: full_name })),
  });
  const branchOptions = useScopeOptions(scopeOptionEndpoints.branch_id, Boolean(clientId) && required("branch_id"));
  const categoryOptions = useScopeOptions(scopeOptionEndpoints.category_id, required("category_id") || required("subcategory_id"));
  const subcategoryOptions = useScopeOptions(scopeOptionEndpoints.subcategory_id, Boolean(extraScope.category_id) && required("subcategory_id"));
  const environmentOptions = useScopeOptions(scopeOptionEndpoints.environment_id, required("environment_id"));
  const modules = catalog.data?.modules.filter((item) => item.product_id === Number(scope.product)) ?? [];
  const services = catalog.data?.services.filter((item) =>
    !scope.product || !item.module_ids?.length || modules.some((module) =>
      item.module_ids?.includes(module.id) && (!scope.module || module.id === Number(scope.module)),
    ),
  ) ?? [];
  const defaultService = services.find((item) => item.code === defaultChangeServiceCode);
  const selectedService = scope.service === null ? defaultService : services.find((item) => item.id === Number(scope.service));
  const estimate = scope.estimate ?? (selectedService?.estimated_effort_minutes?.toString() ?? "");
  const needsModule = Boolean(selectedService?.module_ids?.length);
  const scopeReady = Boolean(clientId && catalog.isSuccess && (portal || formSettings.isSuccess)
    && (!required("product_id") || scope.product)
    && (!(needsModule || required("product_module_id")) || scope.module)
    && (!required("service_id") || selectedService)
    && Object.entries(extraScope).every(([key, value]) => !required(key) || value.trim()));
  const requestedChange = [
    details.description.trim(),
    screen.trim() && `Screen or menu path: ${screen.trim()}`,
    screenUrl.trim() && `Screen URL: ${screenUrl.trim()}`,
  ].filter(Boolean).join("\n\n");
  const detailsReady = requestedChange.length <= 20000 && details.subject.trim().length >= 5 && details.purpose.trim().length >= 3
    && details.description.trim().length >= 10 && details.impact.trim().length >= 3;
  const acceptanceReady = details.result.trim().length >= 3;
  const create = useMutation({
    mutationFn: async () => {
      const ticket = createdTicketId ? { id: createdTicketId } : (await api.post<{ id: number }>(portal ? "/portal/tickets" : "/tickets", {
        creation_idempotency_key: creationKey,
        work_plan_item_id: workPlan?.id,
        work_plan_item_version: workPlan?.version,
        ticket_type_id: types.data?.id,
        client_id: Number(clientId),
        product_id: scope.product ? Number(scope.product) : null,
        product_module_id: scope.module ? Number(scope.module) : null,
        service_id: selectedService?.id ?? null,
        ...(!portal ? {
          requester_contact_id: Number(extraScope.requester_contact_id) || null,
          branch_id: Number(extraScope.branch_id) || null,
          category_id: Number(extraScope.category_id) || null,
          subcategory_id: Number(extraScope.subcategory_id) || null,
          environment_id: Number(extraScope.environment_id) || null,
          affected_users: extraScope.affected_users.trim() || null,
          first_occurred_at: extraScope.first_occurred_at ? new Date(extraScope.first_occurred_at).toISOString() : null,
        } : {}),
        ...(!portal && estimate ? { estimated_effort_minutes: Number(estimate) } : {}),
        ...(portal ? { priority: priorities[details.priority] } : {}),
        impact: "MEDIUM",
        urgency: "MEDIUM",
        subject: details.subject.trim(),
        description: requestedChange,
        change_request: {
          guided_workflow: true,
          request_kind: details.kind,
          purpose: details.purpose.trim(),
          detailed_description: requestedChange,
          business_impact: details.impact.trim(),
          expected_result: details.result.trim(),
          required_permissions: details.access.trim() || null,
          requested_priority: details.priority,
        },
      })).data;
      setCreatedTicketId(ticket.id);
      if (workPlan) void queryClient.invalidateQueries({ queryKey: ["client-workspace", workPlan.clientId] });
      const failedFiles: File[] = [];
      for (const file of files) {
        const body = new FormData();
        body.append("file", file);
        try {
          await api.post(`/tickets/${ticket.id}/attachments`, body);
        } catch {
          failedFiles.push(file);
        }
      }
      return { ticket, failedFiles };
    },
    onSuccess: ({ ticket, failedFiles }) => {
      void queryClient.invalidateQueries({ queryKey: [portal ? "portal-tickets" : "tickets"] });
      void queryClient.invalidateQueries({ queryKey: ["change-requests"] });
      if (portal) void queryClient.invalidateQueries({ queryKey: ["portal-change-requests"] });
      if (failedFiles.length) {
        setFiles(failedFiles);
      } else {
        openRequest(ticket.id);
      }
    },
  });
  const canContinue = [scopeReady, detailsReady, acceptanceReady, scopeReady && detailsReady && acceptanceReady][step];

  function openRequest(ticketId: number) {
    navigate(portal ? `/portal/change-requests/${ticketId}` : `/tickets/${ticketId}/change-request`, { replace: true });
  }

  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (create.isPending) return;
    if (createdTicketId) {
      create.mutate();
      return;
    }
    if (!canContinue) return;
    if (step < steps.length - 1) setStep(step + 1);
    else if (types.data) create.mutate();
  }

  const field = (key: "subject" | "purpose" | "description" | "impact" | "result" | "access",
    title: string, minLength: number, maxLength: number) => (
    <TextField
      key={key}
      label={title}
      value={details[key]}
      onChange={(event) => setDetails({ ...details, [key]: event.target.value })}
      required={minLength > 0}
      multiline={key !== "subject"}
      minRows={key === "description" || key === "result" ? 3 : undefined}
      inputProps={{ minLength, maxLength }}
      fullWidth
    />
  );

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 860, mx: "auto", width: "100%" }}>
      <Button onClick={() => navigate(backToList)} disabled={create.isPending} sx={{ alignSelf: "start" }}>
        {portal ? t("portalChangeRequests.back") : "Back to Tickets"}
      </Button>
      <Typography variant="h4" component="h1">New Change Request</Typography>
      <Box sx={{ overflowX: "auto", pb: 1 }}>
        <Stepper activeStep={step} alternativeLabel sx={{ minWidth: 350 }}>
          {steps.map((name) => <Step key={name}><StepLabel>{name}</StepLabel></Step>)}
        </Stepper>
      </Box>
      {(clients.isError || types.isError || catalog.isError || (!portal && formSettings.isError)
        || contacts.isError || branchOptions.isError || categoryOptions.isError || subcategoryOptions.isError
        || environmentOptions.isError) && <Alert severity="error">The request options could not be loaded. Try refreshing the page.</Alert>}
      {types.isSuccess && !types.data && <Alert severity="warning">Change Requests are currently unavailable.</Alert>}
      <Paper component="form" onSubmit={advance} variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack spacing={2.5}>
          <Typography variant="h6" component="h2">{steps[step]}</Typography>
          {step === 0 && <>
            <TextField select label="Client" required value={clientId}
              onChange={(event) => {
                setScope({ client: event.target.value, product: "", module: "", service: null, estimate: null });
                setExtraScope(emptyScope);
              }}
              disabled={clients.isLoading || clients.data?.length === 1}>
              <MenuItem value="">Select a client</MenuItem>
              {clients.data?.map((item) => <MenuItem value={String(item.id)} key={item.id}>{label(item)}</MenuItem>)}
            </TextField>
            {catalog.isFetching && <CircularProgress size={20} aria-label="Loading request scope" />}
            <TextField select label="Product" value={scope.product} disabled={!catalog.isSuccess} required={required("product_id") || needsModule}
              onChange={(event) => setScope({ ...scope, product: event.target.value, module: "", service: null, estimate: null })}>
              <MenuItem value="">None selected</MenuItem>
              {catalog.data?.products.map((item) => <MenuItem value={String(item.id)} key={item.id}>{label(item)}</MenuItem>)}
            </TextField>
            {(modules.length > 0 || required("product_module_id")) && <TextField select label="Module" value={scope.module}
              required={needsModule || required("product_module_id")} disabled={!scope.product}
              onChange={(event) => {
                const module = catalog.data?.modules.find((item) => String(item.id) === event.target.value);
                const compatible = !selectedService?.module_ids?.length
                  || !module || selectedService.module_ids.includes(module.id);
                setScope({ ...scope, module: event.target.value,
                  service: compatible ? scope.service : null, estimate: compatible ? scope.estimate : null });
              }}>
              <MenuItem value="">None selected</MenuItem>
              {modules.map((item) => <MenuItem value={String(item.id)} key={item.id}>{label(item)}</MenuItem>)}
            </TextField>}
            <TextField select label="Service provided" value={selectedService ? String(selectedService.id) : ""} disabled={!catalog.isSuccess} required={required("service_id")}
              helperText={needsModule && !scope.module ? "Select a product and module linked to this service." : undefined}
              onChange={(event) => {
                setScope({ ...scope, service: event.target.value, estimate: null });
              }}>
              <MenuItem value="">None selected</MenuItem>
              {services.map((item) => <MenuItem value={String(item.id)} key={item.id}>{label(item)}</MenuItem>)}
            </TextField>
            {!portal && selectedService && <TextField label="Estimated effort (minutes)" type="number" value={estimate}
              inputProps={{ min: 1, max: 525600, step: 1 }}
              onChange={(event) => setScope({ ...scope, estimate: event.target.value })} />}
            {([
              ["requester_contact_id", "Caller", contacts.data],
              ["branch_id", "Branch or site", branchOptions.data],
              ["category_id", "Category", categoryOptions.data],
              ["subcategory_id", "Subcategory", subcategoryOptions.data],
              ["environment_id", "Environment", environmentOptions.data],
            ] as const).filter(([key]) => required(key) || (key === "category_id" && required("subcategory_id")))
              .map(([key, title, options]) => (
                <TextField select required key={key} label={title} value={extraScope[key]}
                  disabled={!options}
                  onChange={(event) => setExtraScope({ ...extraScope, [key]: event.target.value,
                    ...(key === "category_id" ? { subcategory_id: "" } : {}) })}>
                  {options?.map((item) => <MenuItem value={String(item.id)} key={item.id}>{label(item)}</MenuItem>)}
                </TextField>
              ))}
            {required("affected_users") && <TextField required label="Affected users or branches"
              value={extraScope.affected_users} inputProps={{ maxLength: 500 }}
              onChange={(event) => setExtraScope({ ...extraScope, affected_users: event.target.value })} />}
            {required("first_occurred_at") && <TextField required label="First occurred" type="datetime-local"
              value={extraScope.first_occurred_at} slotProps={{ inputLabel: { shrink: true } }}
              onChange={(event) => setExtraScope({ ...extraScope, first_occurred_at: event.target.value })} />}
            <TextField label="Exact screen or menu path" value={screen}
              placeholder="Billing / Invoices / Export"
              slotProps={{ htmlInput: { maxLength: 300 } }}
              onChange={(event) => setScreen(event.target.value)} />
            <TextField label="Screen URL" type="url" value={screenUrl}
              placeholder="https://example.com/reports"
              helperText="Paste the address of the affected screen, if available."
              slotProps={{ htmlInput: { maxLength: 2048 } }}
              onChange={(event) => setScreenUrl(event.target.value)} />
          </>}
          {step === 1 && <>
            <TextField select label="Change type" value={details.kind} onChange={(event) => setDetails({ ...details, kind: event.target.value })}>
              <MenuItem value="NEW_FEATURE">New feature</MenuItem>
              <MenuItem value="UPDATE_EXISTING_FEATURE">Update an existing feature</MenuItem>
            </TextField>
            {field("subject", "Request title", 5, 300)}
            {field("purpose", "Why is this change needed?", 3, 20000)}
            {field("description", "What needs to change?", 10, 20000)}
            {field("impact", "Business impact", 3, 20000)}
          </>}
          {step === 2 && <>
            {field("result", "How will we know the change is successful?", 3, 20000)}
            {field("access", "Required access or permissions", 0, 10000)}
            <TextField select label="Requested priority" value={details.priority}
              onChange={(event) => setDetails({ ...details, priority: event.target.value as keyof typeof priorities })}>
              {Object.keys(priorities).map((priority) => <MenuItem key={priority} value={priority}>{priority.toLowerCase().replace(/^./, (initial) => initial.toUpperCase())}</MenuItem>)}
            </TextField>
          </>}
          {step === 3 && <>
            <Typography variant="h6">{details.subject}</Typography>
            <Box component="dl" sx={{ m: 0, display: "grid", gridTemplateColumns: { xs: "1fr", sm: "minmax(130px, auto) 1fr" }, gap: 1 }}>
              {[
                ["Client", label(clients.data?.find((client) => client.id === Number(clientId)))],
                ["Product", label(catalog.data?.products.find((item) => item.id === Number(scope.product)))],
                ["Module", label(modules.find((item) => item.id === Number(scope.module)))],
                ["Service provided", label(selectedService)],
                ...(screen.trim() ? [["Exact screen or menu path", screen.trim()]] : []),
                ...(screenUrl.trim() ? [["Screen URL", screenUrl.trim()]] : []),
                ...(!portal && estimate ? [["Estimated effort", `${estimate} min`]] : []),
                ["Change type", details.kind === "NEW_FEATURE" ? "New feature" : "Update an existing feature"],
                ["Purpose", details.purpose], ["Requested change", details.description], ["Business impact", details.impact],
                ["Acceptance criteria", details.result], ["Requested priority", details.priority.toLowerCase()],
                ...(details.access.trim() ? [["Required access", details.access]] : []),
              ].map(([name, value]) => <Box key={name} sx={{ display: "contents" }}>
                <Typography component="dt" fontWeight={600}>{name}</Typography>
                <Typography component="dd" sx={{ m: 0, mb: { xs: 1, sm: 0 }, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{value}</Typography>
              </Box>)}
            </Box>
            <Stack spacing={1} alignItems="flex-start">
              <Typography fontWeight={600}>Attachments</Typography>
              {!createdTicketId && <Button component="label" variant="outlined" disabled={create.isPending}>
                Add attachments
                <input hidden type="file" multiple aria-label="Add attachments"
                  onChange={(event) => {
                    const selected = Array.from(event.target.files ?? []);
                    setFiles((previous) => [...previous, ...selected]);
                    event.target.value = "";
                  }} />
              </Button>}
              {files.map((file, index) => (
                <Stack key={index} direction="row" spacing={1} alignItems="center">
                  <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>{file.name}</Typography>
                  {!createdTicketId && <Button size="small" disabled={create.isPending}
                    aria-label={`Remove ${file.name}`}
                    onClick={() => setFiles((previous) => previous.filter((_, itemIndex) => itemIndex !== index))}>
                    Remove
                  </Button>}
                </Stack>
              ))}
              {createdTicketId && !create.isPending && files.length > 0 && (
                <Alert severity="warning">The request was created. Retry the listed attachments or open the request.</Alert>
              )}
            </Stack>
          </>}
          {requestedChange.length > 20000 && <Alert severity="error">
            Shorten the requested change and screen details to 20,000 characters total.
          </Alert>}
          {create.isError && <Alert severity="error">{apiErrorMessage(create.error)}</Alert>}
          <Divider />
          <Stack direction="row" justifyContent="space-between" gap={1}>
            <Button disabled={create.isPending} onClick={() => {
              if (createdTicketId) openRequest(createdTicketId);
              else if (step === 0) navigate(backToList);
              else setStep(step - 1);
            }}>{createdTicketId ? "Open request" : step ? "Back" : "Cancel"}</Button>
            <Button type="submit" variant="contained" disabled={create.isPending || (!createdTicketId && (!canContinue || !types.data))}>
              {create.isPending
                ? (createdTicketId ? "Uploading attachments..." : "Creating...")
                : createdTicketId ? "Retry attachments" : step === steps.length - 1 ? "Create Change Request" : "Next"}
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Stack>
  );
}

function useScopeOptions(endpoint: string, enabled: boolean) {
  return useQuery({
    queryKey: ["change-request-scope-options", endpoint],
    enabled,
    queryFn: async () => (await api.get<Option[]>(endpoint)).data,
  });
}
