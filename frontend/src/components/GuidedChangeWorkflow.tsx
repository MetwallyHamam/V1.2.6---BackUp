import { Alert, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Menu, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";

type Option = { id: number; name: string };
type Workflow = {
  status: string;
  version: number;
  targets: string[];
  work_ticket_id: number | null;
  uat_cycle_id: number | null;
  client_tester_id: number | null;
  departments: Option[];
  testers: Option[];
};

const actionLabels: Record<string, string> = {
  BUSINESS_REVIEW: "Start business review",
  BUSINESS_APPROVED: "Approve business request",
  BUSINESS_REJECTED: "Reject business request",
  CREATED: "Return for changes",
  DEVELOPING: "Start Development",
  UAT_APPROVAL: "Mark development complete",
  CLOSED: "Confirm deployment and close",
};

export function GuidedChangeWorkflow({ ticketId, fromDevelopment = false, compact = false }: {
  ticketId: number; fromDevelopment?: boolean; compact?: boolean;
}) {
  const cache = useQueryClient();
  const key = ["guided-change", ticketId];
  const endpoint = `/tickets/${ticketId}/change-request/guided`;
  const workflow = useQuery({
    queryKey: key,
    queryFn: async () => (await api.get<Workflow>(endpoint)).data,
    retry: false,
  });
  const [target, setTarget] = useState("");
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [department, setDepartment] = useState("");
  const [engineer, setEngineer] = useState("");
  const [tester, setTester] = useState("");
  const [createUat, setCreateUat] = useState(false);
  const [reason, setReason] = useState("");
  const [emails, setEmails] = useState("");
  const engineers = useQuery({
    queryKey: ["guided-change-engineers", ticketId, department],
    enabled: Boolean(target === "DEVELOPING" && department),
    queryFn: async () => (await api.get<Option[]>(`${endpoint}/engineers`, { params: { department_id: Number(department) } })).data,
  });
  const move = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post(endpoint, payload),
    onSuccess: async () => {
      setTarget("");
      await Promise.all([
        cache.invalidateQueries({ queryKey: key }),
        cache.invalidateQueries({ queryKey: ["change-request", ticketId] }),
        cache.invalidateQueries({ queryKey: ["change-request-history", ticketId] }),
        cache.invalidateQueries({ queryKey: ["change-requests"] }),
        cache.invalidateQueries({ queryKey: ["ticket"] }),
        cache.invalidateQueries({ queryKey: ["ticket-work-timer"] }),
        cache.invalidateQueries({ queryKey: ["ticket-worklogs"] }),
      ]);
    },
  });
  const data = workflow.data;
  if (!data) return workflow.isError ? <Alert severity="error">{apiErrorMessage(workflow.error)}</Alert> : null;
  const actionLabel = (status: string) => status === "DEVELOPING" && data.work_ticket_id
    ? "Return to Development"
    : actionLabels[status] ?? status.replaceAll("_", " ");
  const newDevelopment = target === "DEVELOPING" && !data.work_ticket_id;
  const needsReason = ["CREATED", "BUSINESS_REJECTED", "DEVELOPING", "UAT_APPROVAL", "CLOSED"].includes(target);
  const reasonLabel = target === "CLOSED" ? "Deployment result"
    : target === "UAT_APPROVAL" ? "Development result"
    : target === "DEVELOPING" ? "Development instructions" : "Reason";
  const valid = (!needsReason || reason.trim().length >= 5) && (!newDevelopment || department)
    && (target !== "UAT_APPROVAL" || !createUat || tester);

  function chooseAction(status: string) {
    if (!data) return;
    move.reset();
    setMenu(null);
    setDepartment("");
    setEngineer("");
    setCreateUat(false);
    setTester(String(data.client_tester_id ?? (data.testers.length === 1 ? data.testers[0].id : "")));
    setReason("");
    setEmails("");
    setTarget(status);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data || !valid || move.isPending) return;
    move.mutate({
      version: data.version, status: target, reason: reason.trim() || null,
      department_id: department ? Number(department) : null,
      engineer_id: engineer ? Number(engineer) : null,
      create_uat: target === "UAT_APPROVAL" && createUat,
      client_tester_id: createUat && tester ? Number(tester) : null,
      review_recipients: target === "BUSINESS_REVIEW" ? emails.split(/[,;\n]/).map((email) => email.trim()).filter(Boolean) : [],
    });
  }

  return (
    <>
      {compact ? <Stack direction="row" gap={1} flexWrap="wrap">
        {data.work_ticket_id && <Button component={Link} to={`/tickets/${data.work_ticket_id}`}>Development request</Button>}
        {data.uat_cycle_id && <Button component={Link} to={`/uat?cycle_id=${data.uat_cycle_id}`}>Open UAT</Button>}
        {data.targets.length > 0 && <Button variant="contained" onClick={(event) => {
          if (data.targets.length === 1) chooseAction(data.targets[0]);
          else setMenu(event.currentTarget);
        }}>Change status</Button>}
        <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}>
          {data.targets.map((status) => <MenuItem key={status} onClick={() => chooseAction(status)}>{actionLabel(status)}</MenuItem>)}
        </Menu>
      </Stack> : <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Stack spacing={1.5}>
        <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }} gap={1}>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>Change Request workflow</Typography>
          <Chip label={data.status.replaceAll("_", " ")} color="primary" size="small" />
        </Stack>
        {data.status === "UAT_APPROVAL" && <Typography color="text.secondary">Waiting for the assigned client tester to submit UAT sign-off.</Typography>}
        <Stack direction="row" gap={1} flexWrap="wrap">
          {!fromDevelopment && data.work_ticket_id && <Button component={Link} to={`/tickets/${data.work_ticket_id}`}>Development request</Button>}
          {data.uat_cycle_id && <Button component={Link} to={`/uat?cycle_id=${data.uat_cycle_id}`}>Open UAT workspace</Button>}
          {data.targets.map((status) => (
            <Button key={status} variant={status === "CREATED" || status === "BUSINESS_REJECTED" ? "outlined" : "contained"}
              onClick={() => chooseAction(status)}>{actionLabel(status)}</Button>
          ))}
        </Stack>
      </Stack>
      </Paper>}
      <Dialog open={Boolean(target)} onClose={() => !move.isPending && setTarget("")} fullWidth maxWidth="sm">
        <Stack component="form" onSubmit={submit}>
          <DialogTitle>{actionLabel(target)}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              {target === "BUSINESS_REVIEW" && <TextField label="Email recipients (optional)" value={emails}
                onChange={(event) => setEmails(event.target.value)} helperText="Separate authorized email addresses with commas." multiline />}
              {newDevelopment && <>
                <TextField select label="Development department" required value={department}
                  onChange={(event) => { setDepartment(event.target.value); setEngineer(""); }}>
                  <MenuItem value="">Select department</MenuItem>
                  {data.departments.map((option) => <MenuItem value={String(option.id)} key={option.id}>{option.name}</MenuItem>)}
                </TextField>
                <TextField select label="Assign developer (optional)" disabled={!department || engineers.isFetching} value={engineer}
                  onChange={(event) => setEngineer(event.target.value)}>
                  <MenuItem value="">Department only</MenuItem>
                  {engineers.data?.map((option) => <MenuItem value={String(option.id)} key={option.id}>{option.name}</MenuItem>)}
                </TextField>
                {engineers.isError && <Alert severity="error">{apiErrorMessage(engineers.error)}</Alert>}
              </>}
              {target === "UAT_APPROVAL" && <FormControlLabel label="Create a client UAT task"
                control={<Checkbox checked={createUat} onChange={(event) => setCreateUat(event.target.checked)} />} />}
              {target === "UAT_APPROVAL" && createUat && <>
                <TextField select label="Client UAT tester and approver" required value={tester}
                  onChange={(event) => setTester(event.target.value)}>
                  <MenuItem value="">Select client tester</MenuItem>
                  {data.testers.map((option) => <MenuItem value={String(option.id)} key={option.id}>{option.name}</MenuItem>)}
                </TextField>
                {!data.testers.length && <Alert severity="warning">This client needs a portal user with UAT testing and sign-off permissions.</Alert>}
              </>}
              <TextField label={reasonLabel} required={needsReason} value={reason} onChange={(event) => setReason(event.target.value)}
                multiline minRows={2} inputProps={{ maxLength: 1000 }} />
              {move.isError && <Alert severity="error">{apiErrorMessage(move.error)}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button disabled={move.isPending} onClick={() => setTarget("")}>Cancel</Button>
            <Button variant="contained" type="submit" disabled={!valid || move.isPending}>{actionLabel(target)}</Button>
          </DialogActions>
        </Stack>
      </Dialog>
    </>
  );
}
