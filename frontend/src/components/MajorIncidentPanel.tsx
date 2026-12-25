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
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { getAllOptionPages } from "../api/optionPages";
import { useAuth } from "../auth/AuthContext";
import { TechnicalText } from "./TechnicalText";

type MajorIncident = {
  id: number;
  primary_ticket_id: number;
  major_incident_number: string;
  severity: string;
  status: string;
  business_impact: string;
  current_status_summary: string;
};
export function MajorIncidentPanel({ ticketId, ticketNumber, description }: {
  ticketId: number;
  ticketNumber: string;
  description: string;
}) {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const [open, setOpen] = useState(false);
  const incidents = useQuery({
    queryKey: ["ticket-major-incident", ticketId],
    queryFn: async () =>
      (await api.get<MajorIncident[]>("/major-incidents")).data.find(
        (item) => item.primary_ticket_id === ticketId,
      ) ?? null,
  });
  if (incidents.isLoading) return null;
  const row = incidents.data;
  return (
    <Paper
      variant="outlined"
      sx={{ p: 2.5, my: 2, borderColor: row ? "error.main" : "warning.main" }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        gap={1}
        alignItems={{ sm: "center" }}
      >
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          Major Incident
        </Typography>
        {row ? (
          <>
            <TechnicalText>{row.major_incident_number}</TechnicalText>
            <Chip
              size="small"
              color={row.severity === "SEV1" ? "error" : "warning"}
              label={row.severity}
            />
            <Chip
              size="small"
              variant="outlined"
              label={row.status.replaceAll("_", " ")}
            />
            <Button onClick={() => navigate(`/major-incidents/${row.id}`)}>
              Open commander workspace
            </Button>
          </>
        ) : hasPermission("major_incident.declare") ? (
          <Button
            variant="contained"
            color="warning"
            onClick={() => setOpen(true)}
          >
            Declare Major Incident
          </Button>
        ) : (
          <Typography color="text.secondary">
            Not declared as a Major Incident.
          </Typography>
        )}
      </Stack>
      {row && (
        <Typography sx={{ mt: 1 }}>{row.current_status_summary}</Typography>
      )}
      {open && <DeclareMajorIncidentDialog tickets={[{ id: ticketId, number: ticketNumber, description }]} onClose={() => setOpen(false)} />}
    </Paper>
  );
}

export type SelectedIncidentTicket = {
  id: number;
  number?: string;
  subject?: string;
  description?: string;
  incident?: boolean;
  serviceRequest?: boolean;
};

type EngineerOption = { id: number; full_name: string };
type AssignmentField = { field_key: string; is_visible: boolean; is_required: boolean };
const BUSINESS_IMPACT_LIMIT = 20_000;

type DeclarationDialogProps = {
  tickets: SelectedIncidentTicket[];
  onClose: () => void;
  onCreated?: () => void;
};

export function DeclareMajorIncidentDialog({ tickets, onClose, onCreated }: DeclarationDialogProps) {
  const missingIds = tickets.filter((ticket) => ticket.description === undefined).map(({ id }) => id);
  const details = useQuery({
    queryKey: ["major-incident-declaration-draft", missingIds],
    queryFn: async ({ signal }) => (await api.post<Array<SelectedIncidentTicket & { service_request: boolean }>>(
      "/major-incidents/declaration-draft", { ticket_ids: missingIds }, { signal },
    )).data,
    enabled: missingIds.length > 0,
  });
  if (missingIds.length && !details.data) {
    return (
      <Dialog open onClose={onClose} fullWidth maxWidth="sm">
        <DialogTitle>Declare Major Incident</DialogTitle>
        <DialogContent>
          {details.isError ? <Alert severity="error">{apiErrorMessage(details.error)}</Alert> : "Loading selected tickets…"}
        </DialogContent>
        <DialogActions><Button onClick={onClose}>Cancel</Button></DialogActions>
      </Dialog>
    );
  }
  const byId = new Map(details.data?.map((ticket) => [ticket.id, { ...ticket, serviceRequest: ticket.service_request }]));
  return <MajorIncidentDeclarationForm tickets={tickets.map((ticket) => byId.get(ticket.id) ?? ticket)}
    onClose={onClose} onCreated={onCreated} />;
}

function MajorIncidentDeclarationForm({ tickets, onClose, onCreated }: DeclarationDialogProps) {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const { user, hasPermission } = useAuth();
  const bulk = tickets.length > 1;
  const primaryOptions = tickets.filter((ticket) => ticket.incident !== false);
  const sourceOptions = tickets.filter((ticket) => ticket.serviceRequest);
  const createPrimary = !primaryOptions.length && sourceOptions.length > 0 &&
    hasPermission("ticket.create") && hasPermission("major_incident.link_ticket");
  const [primaryId, setPrimaryId] = useState(
    primaryOptions.find((ticket) => ticket.incident)?.id ?? primaryOptions[0]?.id ??
    (createPrimary ? sourceOptions[0]?.id : undefined),
  );
  const [requestId] = useState(() => createPrimary ? crypto.randomUUID() : undefined);
  const primary = tickets.find((ticket) => ticket.id === primaryId);
  const canAssign = createPrimary && hasPermission("ticket.assign.team");
  const [assignedEngineer, setAssignedEngineer] = useState<EngineerOption | null>(null);
  const [followers, setFollowers] = useState<EngineerOption[]>([]);
  const [escalate, setEscalate] = useState(false);
  const [escalationEngineer, setEscalationEngineer] = useState<EngineerOption | null>(null);
  const assignmentFields = useQuery({
    queryKey: ["ticket-form-fields"],
    queryFn: async () => (await api.get<AssignmentField[]>("/system/ticket-form-fields")).data,
    enabled: canAssign,
  });
  const assigneeField = assignmentFields.data?.find((field) => field.field_key === "assigned_user_id");
  const showAssignee = canAssign && assigneeField?.is_visible !== false;
  const showFollowers = canAssign &&
    assignmentFields.data?.find((field) => field.field_key === "follower_user_ids")?.is_visible !== false;
  const canEscalate = showAssignee && hasPermission("ticket.escalate");
  const escalationEnabled = canEscalate && escalate;
  const assignmentRequired = showAssignee && (assigneeField?.is_required || escalationEnabled);
  const engineers = useQuery({
    queryKey: ["ticket-assignees", "ticket-create", "support"],
    queryFn: ({ signal }) => getAllOptionPages<EngineerOption>("/ticket-assignees", signal, { support_only: true }),
    enabled: showAssignee,
  });
  const followerOptions = useQuery({
    queryKey: ["ticket-assignees"],
    queryFn: ({ signal }) => getAllOptionPages<EngineerOption>("/ticket-assignees", signal),
    enabled: showFollowers,
  });
  const businessImpactPrefill = tickets
    .filter(({ description }) => description?.trim())
    .map(({ id, number, description }) => `${number ?? `Ticket #${id}`}\n${description?.trim()}`)
    .join("\n\n");
  const canSubmit = Boolean(user && primaryId &&
    (!canAssign || !assignmentFields.isPending) && (!assignmentRequired || assignedEngineer) &&
    (!escalationEnabled || escalationEngineer));
  const declare = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      api.post<MajorIncident>(`/tickets/${primaryId}/major-incident`, payload),
    onSuccess: ({ data }) => {
      void cache.invalidateQueries({ queryKey: ["ticket-major-incident"] });
      void cache.invalidateQueries({ queryKey: ["major-incidents"] });
      void cache.invalidateQueries({ queryKey: ["tickets"] });
      onCreated?.();
      onClose();
      navigate(`/major-incidents/${data.id}`);
    },
  });
  const error = declare.isError ? apiErrorMessage(declare.error) : "";
  return (
    <Dialog
      open
      onClose={declare.isPending ? undefined : onClose}
      fullWidth
      maxWidth="sm"
    >
      <Box component="form" sx={{ display: "flex", flexDirection: "column", minHeight: 0 }}
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          if (!canSubmit || declare.isPending) return;
          const data = new FormData(event.currentTarget);
          declare.mutate({
            ...(bulk ? { related_ticket_ids: tickets.map(({ id }) => id).filter((id) => id !== primaryId) } : {}),
            ...(createPrimary ? {
              new_primary: {
                subject: String(data.get("incident_subject")).trim(),
                request_id: requestId,
                assigned_user_id: showAssignee ? assignedEngineer?.id : undefined,
                follower_user_ids: showFollowers ? followers.map(({ id }) => id) : [],
                ...(escalationEnabled ? {
                  escalation: {
                    engineer_id: escalationEngineer?.id,
                    level: data.get("escalation_level"),
                    reason: String(data.get("escalation_reason")).trim(),
                  },
                } : {}),
              },
            } : {}),
            severity: String(data.get("severity")),
            incident_commander_user_id: user?.id,
            business_impact: String(data.get("business_impact")),
            affected_users: String(data.get("affected_users") || "") || null,
            current_status_summary: String(
              data.get("current_status_summary"),
            ),
          });
        }}
      >
        <DialogTitle>Declare Major Incident</DialogTitle>
        <DialogContent>
          <Stack gap={2} sx={{ pt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <Alert severity="warning">
              {createPrimary
                ? `Create a new primary Incident and link ${tickets.length === 1 ? "the selected ticket" : `all ${tickets.length} selected tickets`} to one Major Incident.`
                : bulk
                ? `Declare one Major Incident and link ${tickets.length} selected tickets. Choose an Incident as the primary ticket.`
                : "This keeps the current Incident ticket and adds Major Incident coordination."}
            </Alert>
            {!primaryOptions.length && !createPrimary && (
              <Alert severity="info">
                {sourceOptions.length
                  ? "Select an existing Incident or ask an employee with ticket creation and linking permissions to declare it."
                  : "Select an Incident or a Service Request to declare a Major Incident."}
              </Alert>
            )}
            {createPrimary && (
              <>
                {sourceOptions.length > 1 && (
                  <TextField select label="Use client and service details from" value={primaryId ?? ""} required
                    onChange={(event) => setPrimaryId(Number(event.target.value))}>
                    {sourceOptions.map((ticket) => (
                      <MenuItem key={ticket.id} value={ticket.id}>{ticket.number ?? `Ticket #${ticket.id}`}</MenuItem>
                    ))}
                  </TextField>
                )}
                <TextField
                  name="incident_subject"
                  label="New Incident subject"
                  defaultValue={primary?.subject ? `Major Incident: ${primary.subject}`.slice(0, 300) : ""}
                  required
                  slotProps={{ htmlInput: { minLength: 5, maxLength: 300 } }}
                />
              </>
            )}
            {bulk && primaryOptions.length > 0 && <TextField select label="Primary Incident ticket" value={primaryId ?? ""} required
              onChange={(event) => setPrimaryId(Number(event.target.value))}>
              {primaryOptions.map((ticket) => <MenuItem key={ticket.id} value={ticket.id}>{ticket.number ?? `Ticket #${ticket.id}`}</MenuItem>)}
            </TextField>}
            {showAssignee && (
              <Autocomplete
                options={engineers.data ?? []}
                value={assignedEngineer}
                loading={engineers.isFetching}
                getOptionLabel={(engineer) => engineer.full_name}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                onChange={(_, engineer) => {
                  setAssignedEngineer(engineer);
                  if (engineer?.id === escalationEngineer?.id) setEscalationEngineer(null);
                }}
                renderInput={(params) => <TextField {...params} label="Assigned engineer" required={assignmentRequired}
                  error={engineers.isError} helperText={engineers.isError ? "Could not load engineers." : "Owns the new Incident ticket."} />}
              />
            )}
            {showFollowers && (
              <Autocomplete
                multiple
                options={followerOptions.data ?? []}
                value={followers}
                loading={followerOptions.isFetching}
                getOptionLabel={(engineer) => engineer.full_name}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                onChange={(_, engineers) => setFollowers(engineers)}
                renderInput={(params) => <TextField {...params} label="Followers" error={followerOptions.isError}
                  helperText={followerOptions.isError ? "Could not load followers." : "Follow updates on the new Incident."} />}
              />
            )}
            <TextField
              select
              name="severity"
              label="Severity"
              defaultValue="SEV1"
            >
              <MenuItem value="SEV1">SEV1</MenuItem>
              <MenuItem value="SEV2">SEV2</MenuItem>
              <MenuItem value="SEV3">SEV3</MenuItem>
              <MenuItem value="SEV4">SEV4</MenuItem>
            </TextField>
            <TextField
              name="business_impact"
              label="Business impact"
              required
              multiline
              minRows={2}
              maxRows={6}
              defaultValue={businessImpactPrefill.slice(0, BUSINESS_IMPACT_LIMIT)}
              helperText={businessImpactPrefill.length > BUSINESS_IMPACT_LIMIT
                ? "The combined descriptions exceed the limit. Review the first 20,000 characters or replace them with a summary."
                : undefined}
              slotProps={{ htmlInput: { minLength: 5, maxLength: BUSINESS_IMPACT_LIMIT } }}
            />
            <TextField name="affected_users" label="Affected users" />
            <TextField
              name="current_status_summary"
              label="Current status summary"
              required
              multiline
              minRows={2}
              slotProps={{ htmlInput: { minLength: 5 } }}
            />
            {canEscalate && <FormControlLabel
              control={<Checkbox checked={escalate} onChange={(_, checked) => setEscalate(checked)} />}
              label="Escalate the new Incident"
            />}
            {escalationEnabled && (
              <>
                <Autocomplete
                  options={(engineers.data ?? []).filter(({ id }) => id !== user?.id && id !== assignedEngineer?.id)}
                  value={escalationEngineer}
                  getOptionLabel={(engineer) => engineer.full_name}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  onChange={(_, engineer) => setEscalationEngineer(engineer)}
                  renderInput={(params) => <TextField {...params} required label="Escalate to"
                    helperText="This engineer receives an action on the primary Incident." />}
                />
                <TextField select required name="escalation_level" label="Escalation level" defaultValue="SENIOR_ENGINEER">
                  <MenuItem value="SENIOR_ENGINEER">Senior engineer</MenuItem>
                  <MenuItem value="TEAM_LEADER">Team leader</MenuItem>
                </TextField>
                <TextField required name="escalation_reason" label="Escalation reason" multiline minRows={2}
                  slotProps={{ htmlInput: { minLength: 5, maxLength: 1000 } }} />
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={declare.isPending}>Cancel</Button>
          <Button
            type="submit"
            variant="contained"
            color="warning"
            disabled={!canSubmit || declare.isPending}
          >
            {createPrimary ? "Create Incident and declare" : "Declare"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
