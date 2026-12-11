import { AccountTreeOutlined, ArrowBack, AssignmentOutlined, FactCheckOutlined, FolderOutlined, HistoryOutlined, HubOutlined, SpaceDashboardOutlined, TimelineOutlined, WarningAmberOutlined } from "@mui/icons-material";
import { Alert, Avatar, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, LinearProgress, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, Outlet, useOutletContext, useParams } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { deliveryContractLabel, type DeliveryContractOption } from "../api/deliveryContractOptions";
import { useAuth } from "../auth/AuthContext";
import { implementationWorkspacePermission } from "../auth/projectWorkspaceAccess";
import { ProjectCollaborationPanel } from "../components/ProjectCollaborationPanel";
import { ProjectSupportHandoverPanel } from "../components/ProjectSupportHandoverPanel";
import { ProjectViewLinks } from "../components/ProjectViewNav";

export type Project = {
  id: number;
  name: string;
  project_number: string;
  description: string | null;
  status: string;
  progress_percent: number;
  row_version: number;
  project_manager_user_id: number;
  client_id?: number | null;
  kind?: "CUSTOMER" | "INTERNAL";
  planned_end_date?: string | null;
  planned_start_date?: string | null;
  priority?: string;
  health?: string;
};

export function ProjectWorkspacePage() {
  const { id } = useParams();
  const { hasPermission, user } = useAuth();
  const [editing, setEditing] = useState(false);
  const project = useQuery({
    queryKey: ["project", Number(id)],
    queryFn: async () => (await api.get<Project>(`/projects/${id}`)).data,
  });
  const options = useQuery({
    queryKey: ["project-options"],
    queryFn: async () => (await api.get<{ clients: { id: number; name: string }[]; managers: { id: number; name: string }[] }>("/projects/options")).data,
  });
  const root = `/projects/${id}`;
  const viewPath = (path: string) => path ? `${root}/${path}` : root;
  const views = [
    { path: "", label: "Overview", icon: <SpaceDashboardOutlined />, visible: true },
    { path: "work-packages", label: "Work packages", icon: <AssignmentOutlined />, visible: true },
    { path: "schedule", label: "Schedule", icon: <TimelineOutlined />, visible: true },
    { path: "revisions", label: "Revisions", icon: <HistoryOutlined />, visible: project.data?.status !== "DRAFT" },
    { path: "register", label: "Risks & changes", icon: <WarningAmberOutlined />, visible: true },
    { path: "intake", label: "Intake", icon: <AccountTreeOutlined />, visible: true },
    { path: "execution", label: "Implementation", icon: <AssignmentOutlined />, visible: hasPermission("implementation.task.view") },
    { path: "collaboration", label: "Collaboration", icon: <HubOutlined />, visible: hasPermission("cross_department.request.create") },
    { path: "handover", label: "Support handover", icon: <FactCheckOutlined />, visible: hasPermission("handover.view") },
  ].filter((view) => view.visible).map((view) => ({ ...view, path: viewPath(view.path) }));
  const canEdit = hasPermission("project.manage")
    || (hasPermission("project.manage.assigned") && project.data?.project_manager_user_id === user?.id);
  const clientName = project.data?.kind === "INTERNAL" ? "Internal" :
    options.data?.clients.find((client) => client.id === project.data?.client_id)?.name;
  const managerName = options.data?.managers.find((manager) => manager.id === project.data?.project_manager_user_id)?.name;
  const status = project.data?.status;
  const nextAction = status === "DRAFT" && canEdit
    ? { label: "Review project plan", path: "work-packages" }
    : status && ["AWAITING_IMPLEMENTATION_ACCEPTANCE", "INTAKE_PROPOSED", "INTAKE_RETURNED", "INTAKE_REJECTED"].includes(status)
      ? { label: "Review intake status", path: "intake" }
      : status && ["HANDOVER_PREPARATION", "SUPPORT_REVIEW", "STABILIZATION"].includes(status) && hasPermission("handover.view")
        ? { label: "Review handover", path: "handover" }
        : undefined;

  return (
    <Stack spacing={2.5} sx={{ minWidth: 0 }}>
      {!project.data && <Button component={Link} to="/projects" sx={{ alignSelf: "flex-start" }}>Project portfolio</Button>}
      {project.isPending && <LinearProgress aria-label="Loading project" />}
      {project.isError && <Alert severity="error">{apiErrorMessage(project.error)}</Alert>}
      {project.data && (
        <>
          <Paper variant="outlined" sx={{ minWidth: 0, p: { xs: 2, md: 2.5 }, borderRadius: 3 }}>
            <Stack gap={1.5}>
              <Button component={Link} to="/projects" startIcon={<ArrowBack />} size="small"
                sx={{ alignSelf: "flex-start", textTransform: "none" }}>Project portfolio</Button>
              <Stack direction="row" gap={1.5} alignItems="center">
                <Avatar variant="rounded" sx={{ bgcolor: "primary.main", color: "primary.contrastText" }}><FolderOutlined /></Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography component="h1" variant="h5" fontWeight={800} sx={{ overflowWrap: "anywhere" }}>{project.data.name}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {[project.data.project_number, clientName, managerName && `Manager: ${managerName}`].filter(Boolean).join(" · ")}
                  </Typography>
                </Box>
              </Stack>
              <Stack direction="row" gap={1} flexWrap="wrap">
                <Chip size="small" color="primary" label={project.data.status.replaceAll("_", " ")} />
                {project.data.planned_end_date && <Chip size="small" variant="outlined" label={`Planned finish ${project.data.planned_end_date}`} />}
                {canEdit && <Button size="small" variant="outlined" onClick={() => setEditing(true)}>Edit project</Button>}
                {nextAction && <Button size="small" variant="contained" component={Link} to={viewPath(nextAction.path)}>{nextAction.label}</Button>}
              </Stack>
            </Stack>
          </Paper>
          <ProjectViewLinks label="Project views" views={views} />
          <Paper variant="outlined" sx={{ minWidth: 0, borderRadius: 3, p: { xs: 1.5, md: 2.5 } }}>
            <Outlet context={project.data} />
          </Paper>
          {editing && canEdit && <ProjectEditDialog project={project.data} onClose={() => setEditing(false)} />}
        </>
      )}
    </Stack>
  );
}

function ProjectEditDialog({ project, onClose }: { project: Project; onClose: () => void }) {
  const cache = useQueryClient();
  const [version] = useState(project.row_version);
  const [form, setForm] = useState({
    name: project.name, description: project.description ?? "", priority: project.priority ?? "NORMAL",
    planned_start_date: project.planned_start_date ?? "", planned_end_date: project.planned_end_date ?? "",
  });
  const invalidDates = Boolean(form.planned_start_date && form.planned_end_date && form.planned_end_date < form.planned_start_date);
  const save = useMutation({
    mutationFn: async () => (await api.patch<Project>(`/projects/${project.id}`, {
      ...form, name: form.name.trim(), description: form.description.trim() || null,
      planned_start_date: form.planned_start_date || null, planned_end_date: form.planned_end_date || null,
      expected_version: version,
    })).data,
    onSuccess: (updated) => {
      cache.setQueryData(["project", project.id], updated);
      for (const key of ["projects", "project-summary", "project-plan"]) void cache.invalidateQueries({ queryKey: [key] });
      onClose();
    },
  });
  return <Dialog open fullWidth maxWidth="sm" onClose={() => !save.isPending && onClose()}>
    <DialogTitle>Edit project · {project.project_number}</DialogTitle>
    <DialogContent>
      <Stack gap={2} mt={1}>
        {save.isError && <Alert severity="error">{apiErrorMessage(save.error)}</Alert>}
        <TextField label="Project name" value={form.name} inputProps={{ maxLength: 200 }}
          onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <TextField label="Description" multiline minRows={3} value={form.description}
          onChange={(event) => setForm({ ...form, description: event.target.value })} />
        <TextField select label="Priority" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>
          {[...new Set(["LOW", "NORMAL", "HIGH", "CRITICAL", project.priority ?? "NORMAL"])].map((priority) =>
            <MenuItem key={priority} value={priority}>{priority}</MenuItem>)}
        </TextField>
        <Stack gap={1.5} direction={{ xs: "column", sm: "row" }}>
          <TextField fullWidth type="date" label="Planned start" InputLabelProps={{ shrink: true }} value={form.planned_start_date}
            onChange={(event) => setForm({ ...form, planned_start_date: event.target.value })} />
          <TextField fullWidth type="date" label="Planned finish" InputLabelProps={{ shrink: true }} value={form.planned_end_date}
            error={invalidDates} helperText={invalidDates ? "Finish must be on or after start." : undefined}
            onChange={(event) => setForm({ ...form, planned_end_date: event.target.value })} />
        </Stack>
      </Stack>
    </DialogContent>
    <DialogActions><Button onClick={onClose} disabled={save.isPending}>Cancel</Button>
      <Button variant="contained" disabled={save.isPending || invalidDates || !form.name.trim()} onClick={() => save.mutate()}>Save changes</Button>
    </DialogActions>
  </Dialog>;
}

function DeliverySubmissionCard({ project }: { project: Project }) {
  const client = useQueryClient();
  const [summary, setSummary] = useState("");
  const key = ["project-delivery-submission", project.id];
  const path = `/projects/${project.id}/delivery-submission`;
  const latest = useQuery({
    queryKey: key,
    queryFn: async () => (await api.get<{
      submitted_at: string; project_version: number; summary: string;
      task_count: number; evidence_count: number; is_current: boolean;
    } | null>(path)).data,
  });
  const readiness = useQuery({
    queryKey: ["project-delivery-readiness", project.id],
    queryFn: async () => (await api.get<{
      in_review: boolean; has_tasks: boolean; open_tasks: number; has_shared_evidence: boolean; can_submit: boolean;
    }>(`/projects/${project.id}/delivery-readiness`)).data,
    enabled: project.status === "DELIVERY_REVIEW",
    refetchOnMount: "always",
  });
  const submit = useMutation({
    mutationFn: () => api.post(path, { expected_version: project.row_version, summary: summary.trim() }),
    onSuccess: async () => {
      setSummary("");
      await client.invalidateQueries({ queryKey: key });
    },
  });
  const requirements = readiness.data;
  const canSubmit = requirements?.can_submit && requirements.in_review && latest.isSuccess && !latest.data?.is_current;
  const ready = requirements?.has_tasks && requirements.open_tasks === 0 && requirements.has_shared_evidence;
  if (latest.isSuccess && !latest.data && project.status !== "DELIVERY_REVIEW") return null;
  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
      <Stack spacing={1}>
        <Typography component="h2" variant="h6">Delivery submission</Typography>
        {latest.isPending && <LinearProgress aria-label="Loading delivery submission" />}
        {(latest.isError || readiness.isError || submit.isError) && <Alert severity="error">{apiErrorMessage(latest.error ?? readiness.error ?? submit.error)}</Alert>}
        {project.status === "DELIVERY_REVIEW" && readiness.isPending && <LinearProgress aria-label="Loading delivery requirements" />}
        {requirements && project.status === "DELIVERY_REVIEW" && <Stack direction="row" gap={1} flexWrap="wrap">
          <Chip size="small" color={requirements.has_tasks && !requirements.open_tasks ? "success" : "warning"}
            label={!requirements.has_tasks ? "Delivery tasks missing" : requirements.open_tasks ? `${requirements.open_tasks} open tasks` : "Delivery tasks complete"} />
          <Chip size="small" color={requirements.has_shared_evidence ? "success" : "warning"}
            label={requirements.has_shared_evidence ? "Shared evidence available" : "Shared evidence missing"} />
          <Button component={Link} to="work-packages" size="small">View work packages</Button>
        </Stack>}
        {requirements && !requirements.can_submit && !latest.data?.is_current &&
          <Typography variant="body2" color="text.secondary">The assigned Implementation department submits delivery for acceptance.</Typography>}
        {latest.data && (
          <>
            <Typography variant="body2">
              Submitted {new Date(latest.data.submitted_at).toLocaleString()} · Plan version {latest.data.project_version}
              {" · "}{latest.data.task_count} tasks · {latest.data.evidence_count} evidence items
            </Typography>
            <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{latest.data.summary}</Typography>
            {!latest.data.is_current && <Typography variant="caption" color="text.secondary">The project version has changed since submission.</Typography>}
          </>
        )}
        {canSubmit && (
          <Stack component="form" spacing={1} onSubmit={(event) => { event.preventDefault(); submit.mutate(); }}>
            <TextField multiline required label="Delivery summary" value={summary} onChange={(event) => setSummary(event.target.value)}
              slotProps={{ htmlInput: { maxLength: 2000 } }} helperText="Complete the delivery tasks and add shared project evidence before submitting." />
            <Button type="submit" variant="contained" sx={{ alignSelf: "flex-start" }}
              disabled={!ready || submit.isPending || summary.trim().length < 3}>Submit for delivery acceptance</Button>
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}

type DeliveryScope = {
  id: number;
  kind: "CUSTOMER" | "INTERNAL";
  client_id: number | null;
  branch_id: number | null;
  product_id: number | null;
  product_module_id: number | null;
  environment_id: number | null;
  installation_id: number | null;
  contract_id?: number | null;
  contract_number?: string | null;
  contract_status?: string | null;
  contract_start_date?: string | null;
  contract_end_date?: string | null;
  client_name?: string | null;
  branch_name?: string | null;
  product_name?: string | null;
  product_module_name?: string | null;
  environment_name?: string | null;
  installation_name?: string | null;
};

type ScopeOption = { id: number; name: string };
type ScopeOptions = {
  branch_required: boolean;
  clients: ScopeOption[];
  branches: (ScopeOption & { client_id: number })[];
  products: ScopeOption[];
  modules: (ScopeOption & { product_id: number })[];
  environments: ScopeOption[];
  installations: (ScopeOption & {
    client_id: number;
    branch_id: number | null;
    product_id: number;
    product_module_id: number | null;
    environment_id: number;
  })[];
};

function AddDeliveryScopeDialog({ projectId, onClose }: { projectId: number; onClose: () => void }) {
  const cache = useQueryClient();
  const path = `/projects/${projectId}/delivery-scopes`;
  const options = useQuery({
    queryKey: ["project-delivery-scope-options", projectId],
    queryFn: async ({ signal }) => (await api.get<ScopeOptions>(`${path}/options`, { signal })).data,
  });
  const [form, setForm] = useState({
    client_id: "", installation_id: "", branch_id: "", product_id: "", product_module_id: "", environment_id: "",
  });
  const add = useMutation({
    mutationFn: () => api.post(path, {
      client_id: Number(form.client_id),
      installation_id: form.installation_id ? Number(form.installation_id) : null,
      branch_id: form.branch_id ? Number(form.branch_id) : null,
      product_id: form.product_id ? Number(form.product_id) : null,
      product_module_id: form.product_module_id ? Number(form.product_module_id) : null,
      environment_id: form.environment_id ? Number(form.environment_id) : null,
    }),
    onSuccess: () => {
      void cache.invalidateQueries({ queryKey: ["project-delivery-scopes", projectId] });
      onClose();
    },
  });
  const fields: {
    key: keyof typeof form;
    label: string;
    choices?: ScopeOption[];
    required?: boolean;
    disabled?: boolean;
  }[] = [
    { key: "client_id", label: "Customer", choices: options.data?.clients, required: true },
    { key: "installation_id", label: "Installation", disabled: !form.client_id,
      choices: options.data?.installations.filter((row) =>
        String(row.client_id) === form.client_id
        && (row.branch_id === null || options.data?.branches.some((branch) => branch.id === row.branch_id && branch.client_id === row.client_id))
        && options.data?.products.some((product) => product.id === row.product_id)
        && (row.product_module_id === null || options.data?.modules.some((module) => module.id === row.product_module_id && module.product_id === row.product_id))
        && options.data?.environments.some((environment) => environment.id === row.environment_id)) },
    { key: "branch_id", label: "Branch", choices: options.data?.branches.filter((row) => String(row.client_id) === form.client_id),
      required: options.data?.branch_required, disabled: !form.client_id },
    { key: "product_id", label: "Product", choices: options.data?.products },
    { key: "product_module_id", label: "Module", choices: options.data?.modules.filter((row) => String(row.product_id) === form.product_id),
      disabled: !form.product_id },
    { key: "environment_id", label: "Environment", choices: options.data?.environments },
  ];
  return (
    <Dialog open fullWidth maxWidth="sm" onClose={() => !add.isPending && onClose()}>
      <DialogTitle>Add delivery scope</DialogTitle>
      <DialogContent>
        {options.isPending && <LinearProgress aria-label="Loading delivery scope options" />}
        {options.isError && <Alert severity="error" action={<Button onClick={() => void options.refetch()}>Retry</Button>}>
          {apiErrorMessage(options.error)}
        </Alert>}
        {options.data && (
          <Stack gap={2} mt={1} component="form" id="add-delivery-scope" onSubmit={(event) => {
            event.preventDefault();
            if (!add.isPending) add.mutate();
          }}>
            {add.isError && <Alert severity="error">{apiErrorMessage(add.error)}</Alert>}
            {options.data.clients.length === 0 && <Alert severity="info">No eligible customers are available.</Alert>}
            {fields.map(({ key, label, choices, required, disabled }) => (
              <TextField key={key} select label={label} value={form[key]} required={required}
                disabled={disabled || add.isPending || Boolean(
                  form.installation_id && key !== "client_id" && key !== "installation_id"
                )}
                onChange={(event) => {
                  const value = event.target.value;
                  const installation = key === "installation_id"
                    ? options.data.installations.find((row) => String(row.id) === value)
                    : undefined;
                  setForm((previous) => ({
                    ...previous, [key]: value,
                    ...(key === "client_id" ? { branch_id: "", installation_id: "" } : {}),
                    ...(key === "product_id" ? { product_module_id: "" } : {}),
                    ...(installation ? {
                      branch_id: installation.branch_id === null ? "" : String(installation.branch_id),
                      product_id: String(installation.product_id),
                      product_module_id: installation.product_module_id === null ? "" : String(installation.product_module_id),
                      environment_id: String(installation.environment_id),
                    } : {}),
                  }));
                }}>
                <MenuItem value="">{required ? "Select" : "None"}</MenuItem>
                {choices?.map((row) => <MenuItem key={row.id} value={String(row.id)}>{row.name}</MenuItem>)}
              </TextField>
            ))}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button disabled={add.isPending} onClick={onClose}>Cancel</Button>
        <Button type="submit" form="add-delivery-scope" variant="contained"
          disabled={options.isError || !form.client_id || Boolean(options.data?.branch_required && !form.branch_id) || add.isPending}>
          {add.isPending ? "Adding…" : "Add scope"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function DeliveryContractDialog({ projectId, scope, onClose }: {
  projectId: number;
  scope: DeliveryScope;
  onClose: () => void;
}) {
  const path = `/projects/${projectId}/delivery-scopes/${scope.id}`;
  const [contractId, setContractId] = useState(String(scope.contract_id ?? ""));
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({
    contract_number: "", name: "", contract_type_id: "", calendar_id: "", start_date: "", end_date: "",
    sla_policy_id: "", renewal_owner_user_id: "",
  });
  const cache = useQueryClient();
  const options = useQuery({
    queryKey: ["project-delivery-contract-options", projectId, scope.id],
    queryFn: async ({ signal }) => (await api.get<DeliveryContractOption[]>(`${path}/contract-options`, { signal })).data,
  });
  const types = useQuery({
    queryKey: ["contract-types", "active"],
    queryFn: async ({ signal }) => (await api.get<(ScopeOption & { code?: string })[]>("/contract-types", {
      signal, params: { active_only: true },
    })).data,
    enabled: creating,
  });
  const calendars = useQuery({
    queryKey: ["business-calendars"],
    queryFn: async ({ signal }) => (await api.get<ScopeOption[]>("/business-calendars", { signal })).data,
    enabled: creating,
  });
  const warrantyDraft = creating && types.data?.find((type) => String(type.id) === draft.contract_type_id)?.code === "WARRANTY";
  const warrantyOptions = useQuery({
    queryKey: ["delivery-warranty-draft-options", projectId, scope.id],
    enabled: warrantyDraft,
    queryFn: async ({ signal }) => (await api.get<{
      dates: { start_date: string; end_date: string } | null;
      owners: ScopeOption[];
    }>(`${path}/warranty-draft-options`, { signal })).data,
  });
  const warrantySlas = useQuery({
    queryKey: ["delivery-warranty-sla-options"],
    enabled: warrantyDraft,
    queryFn: async ({ signal }) => (await api.get<(ScopeOption & { is_active: boolean; targets: unknown[] })[]>(
      "/sla-policies", { signal },
    )).data.filter((policy) => policy.is_active && policy.targets.length > 0),
  });
  const startDate = draft.start_date || (warrantyDraft ? warrantyOptions.data?.dates?.start_date ?? "" : "");
  const endDate = draft.end_date || (warrantyDraft ? warrantyOptions.data?.dates?.end_date ?? "" : "");
  const save = useMutation({
    mutationFn: async () => {
      const expected_contract_id = scope.contract_id ?? null;
      if (creating) {
        const { sla_policy_id, renewal_owner_user_id, ...terms } = draft;
        await api.post(`${path}/contract-draft`, {
          ...terms,
          ...(warrantyDraft && sla_policy_id ? { sla_policy_id: Number(sla_policy_id) } : {}),
          ...(warrantyDraft && renewal_owner_user_id ? { renewal_owner_user_id: Number(renewal_owner_user_id) } : {}),
          start_date: startDate,
          end_date: endDate,
          contract_type_id: Number(draft.contract_type_id),
          calendar_id: Number(draft.calendar_id),
          expected_contract_id,
        });
      } else {
        await api.put(`${path}/contract`, {
          contract_id: contractId ? Number(contractId) : null,
          expected_contract_id,
        });
      }
    },
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["project-delivery-scopes", projectId] }),
        cache.invalidateQueries({ queryKey: ["contract-unassigned-delivery-scopes"] }),
        cache.invalidateQueries({ queryKey: ["project-delivery-contract-options", projectId, scope.id] }),
        ...(creating ? [cache.invalidateQueries({ queryKey: ["contracts"] })] : []),
      ]);
      onClose();
    },
  });
  const currentUnavailable = scope.contract_id != null && !options.data?.some(
    (contract) => contract.id === scope.contract_id,
  );
  return (
    <Dialog open onClose={save.isPending ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>{creating ? "Create delivery contract draft" : "Assign delivery contract"}</DialogTitle>
      <DialogContent>
        <Stack gap={2} pt={1}>
          <Typography>{scope.client_name}{scope.branch_name ? ` · ${scope.branch_name}` : ""}</Typography>
          {!creating && options.isPending && <LinearProgress aria-label="Loading contracts" />}
          {!creating && options.isError && <Alert severity="error" action={
            <Button color="inherit" onClick={() => void options.refetch()}>Retry</Button>
          }>{apiErrorMessage(options.error)}</Alert>}
          {save.isError && <Alert severity="error">{apiErrorMessage(save.error)}</Alert>}
          {creating ? <>
            <Typography variant="body2" color="text.secondary">
              Coverage will use this delivery scope, including its branch, product, module, and environment.
            </Typography>
            {(types.isPending || calendars.isPending) && <LinearProgress aria-label="Loading draft options" />}
            {(types.isError || calendars.isError) && <Alert severity="error" action={
              <Button color="inherit" onClick={() => { void types.refetch(); void calendars.refetch(); }}>Retry</Button>
            }>{apiErrorMessage(types.error ?? calendars.error)}</Alert>}
            <TextField label="Contract number" value={draft.contract_number} disabled={save.isPending}
              onChange={(event) => setDraft({ ...draft, contract_number: event.target.value })} />
            <TextField label="Contract name" value={draft.name} disabled={save.isPending}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            <TextField select label="Contract type" value={draft.contract_type_id} disabled={save.isPending || !types.data?.length}
              onChange={(event) => setDraft({ ...draft, contract_type_id: event.target.value })}>
              <MenuItem value="" disabled>Select a type</MenuItem>
              {types.data?.map((item) => <MenuItem key={item.id} value={String(item.id)}>{item.name}</MenuItem>)}
            </TextField>
            <TextField select label="Business calendar" value={draft.calendar_id} disabled={save.isPending || !calendars.data?.length}
              onChange={(event) => setDraft({ ...draft, calendar_id: event.target.value })}>
              <MenuItem value="" disabled>Select a calendar</MenuItem>
              {calendars.data?.map((item) => <MenuItem key={item.id} value={String(item.id)}>{item.name}</MenuItem>)}
            </TextField>
            <Stack direction={{ xs: "column", sm: "row" }} gap={2}>
              <TextField fullWidth type="date" label="Start date" value={startDate} disabled={save.isPending}
                slotProps={{ inputLabel: { shrink: true } }}
                onChange={(event) => setDraft({ ...draft, start_date: event.target.value })} />
              <TextField fullWidth type="date" label="End date" value={endDate} disabled={save.isPending}
                slotProps={{ inputLabel: { shrink: true } }}
                onChange={(event) => setDraft({ ...draft, end_date: event.target.value })} />
            </Stack>
            {warrantyDraft && <>
              {(warrantyOptions.isPending || warrantySlas.isPending) && <LinearProgress aria-label="Loading Warranty terms" />}
              {(warrantyOptions.isError || warrantySlas.isError) && <Alert severity="error" action={
                <Button color="inherit" onClick={() => { void warrantyOptions.refetch(); void warrantySlas.refetch(); }}>Retry</Button>
              }>{apiErrorMessage(warrantyOptions.error ?? warrantySlas.error)}</Alert>}
              <TextField select label="Warranty SLA" value={draft.sla_policy_id}
                disabled={save.isPending || !warrantySlas.data}
                onChange={(event) => setDraft({ ...draft, sla_policy_id: event.target.value })}>
                <MenuItem value="">Assign SLA later</MenuItem>
                {warrantySlas.data?.map((policy) => <MenuItem key={policy.id} value={String(policy.id)}>{policy.name}</MenuItem>)}
              </TextField>
              <TextField select label="Renewal owner" value={draft.renewal_owner_user_id}
                disabled={save.isPending || !warrantyOptions.data}
                onChange={(event) => setDraft({ ...draft, renewal_owner_user_id: event.target.value })}>
                <MenuItem value="">Assign owner later</MenuItem>
                {warrantyOptions.data?.owners.map((owner) => <MenuItem key={owner.id} value={String(owner.id)}>{owner.name}</MenuItem>)}
              </TextField>
            </>}
          </> : <TextField select label="Contract" value={contractId} onChange={(event) => setContractId(event.target.value)}
            disabled={options.isPending || save.isPending}
            helperText="A draft records the planned assignment. Coverage starts when the contract is approved and effective.">
            <MenuItem value="">Assign later</MenuItem>
            {currentUnavailable && <MenuItem value={String(scope.contract_id)} disabled>
              Current contract #{scope.contract_id}
            </MenuItem>}
            {options.data?.map((contract) => <MenuItem key={contract.id} value={String(contract.id)} sx={{ whiteSpace: "normal" }}>
              {deliveryContractLabel(contract)}
            </MenuItem>)}
          </TextField>}
          {!creating && contractId && (
            <Button component={Link} to={`/contracts?contract_id=${contractId}&tab=coverage`}
              sx={{ alignSelf: "flex-start" }}>
              Review contract coverage
            </Button>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button sx={{ mr: "auto" }} disabled={save.isPending} onClick={() => {
          save.reset();
          setCreating(!creating);
        }}>{creating ? "Use existing contract" : "Create new draft"}</Button>
        <Button onClick={onClose} disabled={save.isPending}>Cancel</Button>
        <Button variant="contained" onClick={() => save.mutate()} disabled={
          save.isPending || (creating ? (
            draft.contract_number.trim().length < 2 || draft.name.trim().length < 2 ||
            !draft.contract_type_id || !draft.calendar_id || !startDate || endDate <= startDate
          ) : contractId === String(scope.contract_id ?? ""))
        }>{creating ? "Create and link draft" : "Save"}</Button>
      </DialogActions>
    </Dialog>
  );
}

function CoverageRequestDialog({ projectId, scope, onClose }: {
  projectId: number;
  scope: DeliveryScope;
  onClose: () => void;
}) {
  const path = `/projects/${projectId}/delivery-scopes/${scope.id}`;
  const [contractId, setContractId] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState("");
  const [reason, setReason] = useState("");
  const cache = useQueryClient();
  const options = useQuery({
    queryKey: ["project-delivery-contract-options", projectId, scope.id],
    queryFn: async ({ signal }) => (await api.get<DeliveryContractOption[]>(`${path}/contract-options`, { signal })).data,
  });
  const requests = useQuery({
    queryKey: ["project-delivery-coverage-requests", projectId, scope.id],
    queryFn: async ({ signal }) => (await api.get<{
      id: number; status: string; contract_number: string; requested_effective_from: string;
      applied_effective_from: string | null; reason: string; review_note: string | null;
    }[]>(`${path}/coverage-requests`, { signal })).data,
  });
  const submit = useMutation({
    mutationFn: () => api.post(`${path}/coverage-requests`, {
      contract_id: Number(contractId), effective_from: effectiveFrom, reason: reason.trim(),
    }),
    onSuccess: async () => {
      setContractId("");
      setEffectiveFrom("");
      setReason("");
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["project-delivery-coverage-requests", projectId, scope.id] }),
        cache.invalidateQueries({ queryKey: ["contract-delivery-coverage-requests"] }),
      ]);
    },
  });
  const active = (options.data ?? []).filter((item) => item.status === "ACTIVE");
  const selected = active.find((item) => String(item.id) === contractId);
  return (
    <Dialog open onClose={submit.isPending ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Delivery coverage requests</DialogTitle>
      <DialogContent>
        <Stack gap={2} pt={1}>
          <Typography variant="body2">
            Request a coverage change for {scope.client_name ?? "the selected client"}
            {scope.branch_name ? ` · ${scope.branch_name}` : ""}
            {scope.product_name ? ` · ${scope.product_name}` : ""}.
          </Typography>
          {(options.isPending || requests.isPending) && <LinearProgress aria-label="Loading coverage requests" />}
          {(options.isError || requests.isError || submit.isError) && (
            <Alert severity="error">{apiErrorMessage(options.error ?? requests.error ?? submit.error)}</Alert>
          )}
          {requests.data?.map((request) => (
            <Paper key={request.id} variant="outlined" sx={{ p: 1.5 }}>
              <Typography fontWeight={700}>{request.contract_number} · {request.status}</Typography>
              <Typography variant="body2">Effective from {request.applied_effective_from ?? request.requested_effective_from}</Typography>
              <Typography variant="body2">{request.reason}</Typography>
              {request.review_note && <Typography variant="body2" color="text.secondary">{request.review_note}</Typography>}
            </Paper>
          ))}
          {submit.isSuccess && <Alert severity="success">Request sent to Contracts for review.</Alert>}
          <TextField select label="Contract to amend" value={contractId} disabled={submit.isPending || !active.length}
            onChange={(event) => { setContractId(event.target.value); setEffectiveFrom(""); }}>
            <MenuItem value="" disabled>Select an active contract</MenuItem>
            {active.map((item) => <MenuItem key={item.id} value={String(item.id)} sx={{ whiteSpace: "normal" }}>
              {deliveryContractLabel(item)}
            </MenuItem>)}
          </TextField>
          <TextField type="date" label="Requested effective date" value={effectiveFrom} disabled={submit.isPending || !selected}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: selected?.start_date, max: selected?.end_date } }}
            onChange={(event) => setEffectiveFrom(event.target.value)} />
          <TextField label="Reason for coverage change" multiline minRows={2} value={reason} disabled={submit.isPending}
            slotProps={{ htmlInput: { maxLength: 1000 } }} onChange={(event) => setReason(event.target.value)} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={submit.isPending}>Close</Button>
        <Button variant="contained" onClick={() => submit.mutate()} disabled={submit.isPending || !selected
          || !effectiveFrom || effectiveFrom < selected.start_date || effectiveFrom > selected.end_date
          || reason.trim().length < 5}>Submit for review</Button>
      </DialogActions>
    </Dialog>
  );
}

function ProjectDeliveryScopes({ projectId, canAdd }: { projectId: number; canAdd: boolean }) {
  const { hasPermission } = useAuth();
  const [adding, setAdding] = useState(false);
  const [assigning, setAssigning] = useState<DeliveryScope | null>(null);
  const [requestingCoverage, setRequestingCoverage] = useState<DeliveryScope | null>(null);
  const canViewContract = hasPermission("contract.view");
  const canAssignContract = canAdd && canViewContract && hasPermission("contract.manage");
  const pageSize = 25;
  const scopes = useInfiniteQuery({
    queryKey: ["project-delivery-scopes", projectId],
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }) => (await api.get<DeliveryScope[]>(
      `/projects/${projectId}/delivery-scopes`,
      { params: { after_id: pageParam, limit: pageSize }, signal },
    )).data,
    getNextPageParam: (page) => page.length === pageSize ? page.at(-1)?.id : undefined,
  });
  const rows = scopes.data?.pages.flat() ?? [];
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
      <Stack gap={1.5}>
        <Stack direction="row" gap={1} justifyContent="space-between" alignItems="center" flexWrap="wrap">
          <Typography component="h2" variant="h6" fontWeight={750}>Delivery scopes</Typography>
          {canAdd && <Button size="small" onClick={() => setAdding(true)}>Add scope</Button>}
        </Stack>
        {adding && canAdd && <AddDeliveryScopeDialog projectId={projectId} onClose={() => setAdding(false)} />}
        {assigning && canAssignContract && <DeliveryContractDialog
          projectId={projectId} scope={assigning} onClose={() => setAssigning(null)}
        />}
        {requestingCoverage && canAdd && canViewContract && <CoverageRequestDialog
          projectId={projectId} scope={requestingCoverage} onClose={() => setRequestingCoverage(null)}
        />}
        {scopes.isPending && <LinearProgress aria-label="Loading delivery scopes" />}
        {scopes.isError && (
          <Alert severity="error" action={
            <Button color="inherit" size="small" onClick={() => void (
              scopes.isFetchNextPageError ? scopes.fetchNextPage() : scopes.refetch()
            )}>Retry</Button>
          }>{apiErrorMessage(scopes.error)}</Alert>
        )}
        {scopes.isSuccess && rows.length === 0 && (
          <Typography color="text.secondary">There are no delivery scopes available to you for this project.</Typography>
        )}
        {rows.length > 0 && (
          <Stack component="ul" gap={1} sx={{ m: 0, pl: 3 }}>
            {rows.map((scope) => {
              const details = [
                ["Branch", scope.branch_id, scope.branch_name],
                ["Product", scope.product_id, scope.product_name],
                ["Module", scope.product_module_id, scope.product_module_name],
                ["Environment", scope.environment_id, scope.environment_name],
                ["Installation", scope.installation_id, scope.installation_name],
              ].filter(([, id]) => id !== null).map(([label, id, name]) => `${label}: ${name ?? "#" + id}`);
              return (
                <Box component="li" key={scope.id}>
                  <Typography variant="body2" fontWeight={700}>
                    {scope.kind === "INTERNAL" ? "Internal delivery" : scope.client_name ?? `Customer #${scope.client_id}`}
                  </Typography>
                  {details.length > 0 && (
                    <Typography variant="body2" color="text.secondary">{details.join(" · ")}</Typography>
                  )}
                  {scope.kind === "CUSTOMER" && canViewContract && (
                    <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
                      <Typography variant="body2">
                        {scope.contract_id == null ? "Contract pending" : <>
                          <Link to={`/contracts?contract_id=${scope.contract_id}`}>
                            {scope.contract_number ?? `Contract #${scope.contract_id}`}
                          </Link>
                          {scope.contract_status ? ` · ${scope.contract_status}` : ""}
                          {scope.contract_start_date && scope.contract_end_date
                            ? ` · ${scope.contract_start_date} – ${scope.contract_end_date}` : ""}
                        </>}
                      </Typography>
                      {canAssignContract && <Button size="small" onClick={() => setAssigning(scope)}>
                        {scope.contract_id == null ? "Assign contract" : "Change contract"}
                      </Button>}
                      {canAdd && <Button size="small" onClick={() => setRequestingCoverage(scope)}>
                        Coverage requests
                      </Button>}
                    </Stack>
                  )}
                </Box>
              );
            })}
          </Stack>
        )}
        {scopes.hasNextPage && !scopes.isFetchNextPageError && (
          <Button size="small" sx={{ alignSelf: "flex-start" }} disabled={scopes.isFetching}
            onClick={() => void scopes.fetchNextPage()}>
            {scopes.isFetchingNextPage ? "Loading more scopes…" : "Load more scopes"}
          </Button>
        )}
      </Stack>
    </Paper>
  );
}

export function ProjectWorkspaceOverview() {
  const project = useOutletContext<Project>();
  const { hasPermission, user } = useAuth();
  const canAddScope = project.kind !== "INTERNAL" && user?.user_type === "EMPLOYEE" && hasPermission("client.view")
    && (hasPermission("project.manage")
      || (hasPermission("project.manage.assigned") && project.project_manager_user_id === user.id));
  const plan = useQuery({
    queryKey: ["project-plan", String(project.id)],
    queryFn: async () => (await api.get<{
      milestones: { id: number; name: string; due_date: string | null; status: string }[];
    }>(`/projects/${project.id}/plan`)).data,
  });
  const milestones = (plan.data?.milestones ?? [])
    .filter((item) => !["DONE", "COMPLETED", "CANCELLED", "ACHIEVED"].includes(item.status))
    .sort((left, right) => (left.due_date ?? "9999").localeCompare(right.due_date ?? "9999"))
    .slice(0, 4);
  const next = ["AWAITING_IMPLEMENTATION_ACCEPTANCE", "INTAKE_PROPOSED", "INTAKE_RETURNED", "INTAKE_REJECTED"].includes(project.status)
    ? { text: "Review Implementation intake", path: "intake" }
    : ["DELIVERY_REVIEW", "HANDOVER_PREPARATION", "SUPPORT_REVIEW", "STABILIZATION"].includes(project.status) && hasPermission("handover.view")
      ? { text: "Review Support handover", path: "handover" }
      : { text: "Review work packages", path: "work-packages" };
  return (
    <Stack gap={2}>
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
        <Stack direction={{ xs: "column", md: "row" }} gap={2} justifyContent="space-between" alignItems={{ md: "center" }}>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography component="h2" variant="h6" fontWeight={750}>Delivery progress</Typography>
            <Stack direction="row" my={1} gap={1} alignItems="center" flexWrap="wrap">
              <Typography variant="h4" fontWeight={800}>{project.progress_percent}%</Typography>
              {project.health && <Chip size="small" variant="outlined" label={project.health.replaceAll("_", " ")}
                color={["AT_RISK", "CRITICAL"].includes(project.health) ? "warning" : "default"} />}
            </Stack>
            <LinearProgress aria-label="Project progress" variant="determinate" value={project.progress_percent}
              sx={{ maxWidth: 460, height: 7, borderRadius: 4 }} />
          </Box>
          <Button component={Link} to={next.path} variant="contained" sx={{ alignSelf: { xs: "flex-start", md: "center" }, textTransform: "none" }}>
            {next.text}
          </Button>
        </Stack>
      </Paper>
      {["DELIVERY_REVIEW", "HANDOVER_PREPARATION", "SUPPORT_REVIEW", "STABILIZATION", "COMPLETED"].includes(project.status)
        && <DeliverySubmissionCard project={project} />}
      <Paper variant="outlined" sx={{ borderRadius: 3, p: 2 }}>
        <Stack direction="row" gap={1} justifyContent="space-between" alignItems="center">
          <Typography component="h2" variant="h6" fontWeight={750}>Open milestones</Typography>
          <Button component={Link} to="schedule" size="small">View schedule</Button>
        </Stack>
        {plan.isPending && <LinearProgress aria-label="Loading milestones" />}
        {plan.isError && <Alert severity="error">{apiErrorMessage(plan.error)}</Alert>}
        {plan.isSuccess && !milestones.length && <Typography color="text.secondary" sx={{ pt: 1 }}>No open milestones.</Typography>}
        {milestones.map((item) => (
          <Stack key={item.id} direction="row" justifyContent="space-between" alignItems="center" gap={1}
            sx={{ borderTop: 1, borderColor: "divider", py: 1 }}>
            <Button component={Link} to={`work-packages?item=milestone-${item.id}`}
              sx={{ textTransform: "none", textAlign: "start" }}>{item.name}</Button>
            <Typography variant="body2" color="text.secondary">{item.due_date ?? "Unscheduled"}</Typography>
          </Stack>
        ))}
      </Paper>
      {project.description && <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
        <Typography component="h2" variant="h6" fontWeight={750} gutterBottom>Project brief</Typography>
        <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{project.description}</Typography>
      </Paper>}
      <ProjectDeliveryScopes key={project.id} projectId={project.id} canAdd={canAddScope} />
    </Stack>
  );
}

export function ProjectWorkspaceCollaboration() {
  const { id } = useOutletContext<Project>();
  return <ProjectCollaborationPanel projectId={id} />;
}

type IntakeRequest = {
  id: number;
  status: string;
  requested_start_date: string | null;
  requested_end_date: string | null;
  response_notes: string | null;
  responded_at: string | null;
  created_at: string;
};

export function ProjectWorkspaceIntake() {
  const { id } = useParams();
  const project = useOutletContext<Project>();
  const { user, hasPermission } = useAuth();
  const client = useQueryClient();
  const [draft, setDraft] = useState<{ id: number; start: string; end: string; notes: string } | null>(null);
  const plan = useQuery({
    queryKey: ["project-plan", id],
    queryFn: async () => (await api.get<{ assignment_requests: IntakeRequest[] }>(`/projects/${id}/plan`)).data,
    refetchOnMount: "always",
  });
  const requests = plan.data?.assignment_requests ?? [];
  const latest = requests.reduce<IntakeRequest | undefined>((current, item) =>
    !current || item.id > current.id ? item : current, undefined);
  const canResubmit = hasPermission("project.assignment.request")
    && (user?.id === project.project_manager_user_id || hasPermission("project.manage"))
    && ["INTAKE_PROPOSED", "INTAKE_RETURNED"].includes(project.status)
    && latest && ["PROPOSED", "RETURNED"].includes(latest.status);
  const resubmit = useMutation({
    mutationFn: (values: NonNullable<typeof draft>) => api.post(
      `/projects/${id}/assignment-requests/${values.id}/resubmit`, {
        expected_version: project.row_version, requested_start_date: values.start,
        requested_end_date: values.end, notes: values.notes.trim(),
      },
    ),
    onSuccess: async () => {
      setDraft(null);
      await Promise.all([
        client.invalidateQueries({ queryKey: ["project-plan", id] }),
        client.invalidateQueries({ queryKey: ["project", project.id] }),
        client.invalidateQueries({ queryKey: ["projects"] }),
        client.invalidateQueries({ queryKey: ["project-summary"] }),
        client.invalidateQueries({ queryKey: ["implementation-intake"] }),
      ]);
    },
  });
  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" gap={1}>
        <Box>
          <Typography component="h2" variant="h6" fontWeight={750}>Implementation intake decisions</Typography>
          <Typography variant="body2" color="text.secondary">Review acceptance, returned requests, and revised delivery windows.</Typography>
        </Box>
        {hasPermission(implementationWorkspacePermission) && hasPermission("project.assignment.respond") && (
          <Button component={Link} to={`/implementation-intake?project=${id}`}>Open Implementation inbox</Button>
        )}
      </Stack>
      {plan.isPending && <LinearProgress aria-label="Loading intake decisions" />}
      {plan.isError && <Alert severity="error">{apiErrorMessage(plan.error)}</Alert>}
      {plan.isSuccess && !requests.length && <Alert severity="info">No intake requests for this project.</Alert>}
      {requests.map((request) => (
        <Paper key={request.id} variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
          <Stack spacing={1}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Typography component="h3" variant="subtitle1">Request #{request.id}</Typography>
              <Chip size="small" label={request.status.replaceAll("_", " ")} color={request.status === "PENDING" ? "info" : "default"} />
            </Stack>
            <Typography variant="body2">Submitted {new Date(request.created_at).toLocaleString()}</Typography>
            {(request.requested_start_date || request.requested_end_date) && (
              <Typography variant="body2">
                Delivery window {request.requested_start_date ?? "—"} to {request.requested_end_date ?? "—"}
              </Typography>
            )}
            {request.responded_at && (
              <Typography variant="body2">Responded {new Date(request.responded_at).toLocaleString()}</Typography>
            )}
            {request.response_notes && <Typography sx={{ whiteSpace: "pre-wrap" }}>{request.response_notes}</Typography>}
            {canResubmit && request.id === latest.id && draft?.id !== request.id && (
              <Button sx={{ alignSelf: "flex-start" }} onClick={() => {
                resubmit.reset();
                setDraft({ id: request.id, start: request.requested_start_date ?? "", end: request.requested_end_date ?? "", notes: "" });
              }}>Revise and resubmit</Button>
            )}
            {canResubmit && request.id === latest.id && draft?.id === request.id && (
              <Stack component="form" gap={1} onSubmit={(event) => { event.preventDefault(); resubmit.mutate(draft); }}>
                <TextField type="date" required label="Revised start" value={draft.start} slotProps={{ inputLabel: { shrink: true } }}
                  onChange={(event) => setDraft({ ...draft, start: event.target.value })} />
                <TextField type="date" required label="Revised finish" value={draft.end} slotProps={{ inputLabel: { shrink: true } }}
                  onChange={(event) => setDraft({ ...draft, end: event.target.value })} />
                <TextField multiline required label="Reason for resubmission" value={draft.notes} slotProps={{ htmlInput: { maxLength: 500 } }}
                  onChange={(event) => setDraft({ ...draft, notes: event.target.value })} />
                {resubmit.isError && <Alert severity="error">{apiErrorMessage(resubmit.error)}</Alert>}
                <Stack direction="row" gap={1}>
                  <Button onClick={() => setDraft(null)} disabled={resubmit.isPending}>Cancel</Button>
                  <Button type="submit" variant="contained" disabled={resubmit.isPending || !draft.start || !draft.end || draft.end < draft.start || !draft.notes.trim()}>
                    Send to Implementation
                  </Button>
                </Stack>
              </Stack>
            )}
          </Stack>
        </Paper>
      ))}
    </Stack>
  );
}

export function ProjectWorkspaceHandover() {
  const project = useOutletContext<Project>();
  const { hasPermission, user } = useAuth();
  const canManageScope = project.kind !== "INTERNAL" && user?.user_type === "EMPLOYEE"
    && hasPermission("client.view")
    && (hasPermission("project.manage")
      || (hasPermission("project.manage.assigned") && project.project_manager_user_id === user.id));
  const client = useQueryClient();
  const [department, setDepartment] = useState("");
  const key = ["project-handover-routing", project.id];
  const path = `/projects/${project.id}/handover-routing`;
  const routing = useQuery({
    queryKey: key,
    queryFn: async () => (await api.get<{
      department: { id: number; name: string } | null;
      can_edit: boolean;
      options: { id: number; name: string }[];
    }>(path)).data,
  });
  const save = useMutation({
    mutationFn: () => api.put(path, {
      department_id: Number(department),
      expected_department_id: routing.data?.department?.id ?? null,
    }),
    onSuccess: async () => {
      setDepartment("");
      await Promise.all([
        client.invalidateQueries({ queryKey: key }),
        client.invalidateQueries({ queryKey: ["support-handover-inbox"] }),
      ]);
    },
  });
  return (
    <Stack gap={2}>
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
        <Stack gap={1}>
          <Typography component="h2" variant="h6">Receiving Support department</Typography>
          {routing.isPending && <LinearProgress aria-label="Loading handover routing" />}
          {(routing.isError || save.isError) && <Alert severity="error">{apiErrorMessage(routing.error ?? save.error)}</Alert>}
          {routing.isSuccess && <Typography color="text.secondary">
            {routing.data.department?.name ?? "No single receiving department is assigned."}
          </Typography>}
          {routing.data?.can_edit && (
            <Stack component="form" direction={{ xs: "column", sm: "row" }} gap={1}
              onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
              <TextField select label="Receiving department" value={department} size="small" sx={{ minWidth: 220 }}
                onChange={(event) => setDepartment(event.target.value)}>
                {routing.data.options.map((option) => <MenuItem key={option.id} value={String(option.id)}>{option.name}</MenuItem>)}
              </TextField>
              <Button type="submit" variant="outlined" disabled={!department || save.isPending || Number(department) === routing.data.department?.id}>
                Save routing
              </Button>
            </Stack>
          )}
        </Stack>
      </Paper>
      {project.kind !== "INTERNAL" && hasPermission("contract.view") && (
        <ProjectDeliveryScopes projectId={project.id} canAdd={canManageScope} />
      )}
      <ProjectSupportHandoverPanel projectId={project.id} projectStatus={project.status} projectVersion={project.row_version} />
    </Stack>
  );
}
