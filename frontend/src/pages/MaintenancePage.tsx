import { Add, ArrowUpward, Backup, FolderOpen, DeleteOutline, CleaningServices, PlayArrow, Save, SettingsBackupRestore } from "@mui/icons-material";
import { Alert, Box, Button, Card, CardContent, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, MenuItem, Stack, Switch, Tab, Tabs, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, apiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";

type Schedule = { id:number; name:string; job_type:string; frequency:string; run_time:string; weekday?:number|null; day_of_month?:number|null; retention_days:number; keep_last:number; is_enabled:boolean; next_run_at?:string|null; last_run_at?:string|null; last_status?:string|null; version:number };
type Run = { id:number; job_type:string; trigger_type:string; status:string; attempt_count:number; retry_limit:number; retry_at?:string|null; started_at:string; duration_ms?:number|null; artifact_path?:string|null; artifact_size_bytes?:number|null; deleted_items:number; summary?:string|null; error_message?:string|null };
const jobs = [{value:"LOG_CLEANUP",label:"Log cleanup",icon:<CleaningServices/>},{value:"DATABASE_BACKUP",label:"Database backup",icon:<Backup/>},{value:"APPLICATION_BACKUP",label:"Application ZIP backup",icon:<SettingsBackupRestore/>}];
const empty = { name:"", job_type:"LOG_CLEANUP", frequency:"DAILY", run_time:"02:00", weekday:0, day_of_month:1, retention_days:30, keep_last:7, is_enabled:false };

type BackupSettings = {
  destination: string;
  source_folders: string[];
  retention_days: number | null;
  keep_last: number | null;
  use_schedule_retention: boolean;
  backup_retry_limit: number;
};

type BackupFolderListing = {
  path: string | null;
  parent: string | null;
  folders: { name: string; path: string }[];
};

function BackupFolderBrowser({ selected, onClose, onSelect }: {
  selected: string[];
  onClose: () => void;
  onSelect: (path: string) => void;
}) {
  const [path, setPath] = useState<string | null>(null);
  const folders = useQuery({
    queryKey: ["maintenance-backup-folders", path],
    retry: false,
    queryFn: async ({ signal }) => (await api.get<BackupFolderListing>(
      "/maintenance/application-backup-folders",
      { params: { path: path ?? undefined }, signal },
    )).data,
  });
  const listing = folders.data;
  const current = listing?.path ?? null;
  const included = current !== null && selected.includes(current);

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Browse backup source folders</DialogTitle>
      <DialogContent dividers>
        <Stack gap={1}>
          <Typography color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
            {path ?? "Approved backup locations"}
          </Typography>
          {path && (
            <Button
              startIcon={<ArrowUpward />}
              sx={{ alignSelf: "flex-start" }}
              onClick={() => setPath(listing?.parent ?? null)}
            >
              {listing?.parent ? "Up one folder" : "Approved locations"}
            </Button>
          )}
          {folders.isPending && <Typography role="status">Loading folders?</Typography>}
          {folders.isError && <Alert severity="error">{apiErrorMessage(folders.error)}</Alert>}
          {listing && !listing.folders.length && (
            <Typography color="text.secondary">
              {path ? "No subfolders." : "No approved backup folders are available."}
            </Typography>
          )}
          {listing?.folders.map((folder) => (
            <Button
              key={folder.path}
              startIcon={<FolderOpen />}
              sx={{ justifyContent: "flex-start", textAlign: "start", overflowWrap: "anywhere" }}
              onClick={() => setPath(folder.path)}
            >
              {folder.name}
            </Button>
          ))}
          {included && <Typography color="text.secondary">This folder is already included.</Typography>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={!current || included || folders.isError}
          onClick={() => { if (current) onSelect(current); }}
        >
          Add this folder
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function ApplicationBackupSettingsPanel() {
  const { hasPermission } = useAuth();
  const cache = useQueryClient();
  const editable = hasPermission("maintenance.manage") && hasPermission("configuration.manage");
  const [draft, setDraft] = useState<BackupSettings | null>(null);
  const [browsing, setBrowsing] = useState(false);
  const settings = useQuery({
    queryKey: ["maintenance-application-backup-settings"],
    queryFn: async () => (await api.get<BackupSettings>("/maintenance/application-backup-settings")).data,
  });
  const save = useMutation({
    mutationFn: async (values: BackupSettings) =>
      (await api.put<BackupSettings>("/maintenance/application-backup-settings", values)).data,
    onSuccess: (values) => {
      cache.setQueryData(["maintenance-application-backup-settings"], values);
      setDraft(null);
    },
  });
  const values = draft ?? settings.data;
  const mode = values?.use_schedule_retention ? "schedule"
    : values?.retention_days != null && values.keep_last != null ? "both"
      : values?.retention_days != null ? "age" : "count";

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack gap={1.5}>
          <Typography variant="h6" component="h2">Backup destination and retention</Typography>
          {settings.isError && <Alert severity="error">{apiErrorMessage(settings.error)}</Alert>}
          {save.isError && <Alert severity="error">{apiErrorMessage(save.error)}</Alert>}
          {save.isSuccess && !draft && <Alert severity="success">Backup settings saved.</Alert>}
          {values && (
            <Box
              component="form"
              onSubmit={(event) => {
                event.preventDefault();
                if (editable && draft && !save.isPending) save.mutate(draft);
              }}
            >
              <Stack gap={1.5}>
                <TextField
                  required
                  label="Shared backup folder"
                  value={values.destination}
                  disabled={!editable || save.isPending}
                  helperText="Application ZIPs and verified database backups use this folder. MIHUB and SQL Server must both be able to write here."
                  onChange={(event) => setDraft({ ...values, destination: event.target.value })}
                />
                <TextField
                  select
                  label="Backup retention"
                  value={mode}
                  disabled={!editable || save.isPending}
                  helperText="Retention applies to application and database backups separately."
                  onChange={(event) => {
                    const mode = event.target.value;
                    setDraft({
                      ...values,
                      use_schedule_retention: mode === "schedule",
                      retention_days: mode === "age" || mode === "both" ? values.retention_days ?? 30 : null,
                      keep_last: mode === "count" || mode === "both" ? values.keep_last ?? 7 : null,
                    });
                  }}
                >
                  <MenuItem value="schedule">Use each schedule's settings</MenuItem>
                  <MenuItem value="age">Keep by age</MenuItem>
                  <MenuItem value="count">Keep latest successful backups</MenuItem>
                  <MenuItem value="both">Keep by age and protect latest copies</MenuItem>
                </TextField>
                {(mode === "age" || mode === "both") && (
                  <TextField
                    required
                    type="number"
                    label="Keep for (days)"
                    value={values.retention_days ?? ""}
                    disabled={!editable || save.isPending}
                    slotProps={{ htmlInput: { min: 1, max: 3650 } }}
                    onChange={(event) => setDraft({ ...values, retention_days: Number(event.target.value) })}
                  />
                )}
                {(mode === "count" || mode === "both") && (
                  <TextField
                    required
                    type="number"
                    label="Successful backups to keep"
                    value={values.keep_last ?? ""}
                    disabled={!editable || save.isPending}
                    slotProps={{ htmlInput: { min: 1, max: 1000 } }}
                    onChange={(event) => setDraft({ ...values, keep_last: Number(event.target.value) })}
                  />
                )}
                <TextField
                  required
                  type="number"
                  label="Backup retry limit"
                  value={values.backup_retry_limit}
                  disabled={!editable || save.isPending}
                  slotProps={{ htmlInput: { min: 0, max: 10, step: 1 } }}
                  helperText="Additional attempts after a failure or interruption. Applies to manual and scheduled backups. Set 0 to disable retries."
                  onChange={(event) => setDraft({ ...values, backup_retry_limit: Number(event.target.value) })}
                />
                {values.source_folders.map((folder, index) => (
                  <Stack direction="row" gap={1} key={index} alignItems="center">
                    <TextField
                      fullWidth
                      required
                      label={`Source folder ${index + 1}`}
                      value={folder}
                      disabled={!editable || save.isPending}
                      onChange={(event) => setDraft({
                        ...values,
                        source_folders: values.source_folders.map((value, position) =>
                          position === index ? event.target.value : value),
                      })}
                    />
                    {editable && (
                      <IconButton
                        aria-label={`Remove source folder ${index + 1}`}
                        disabled={save.isPending || values.source_folders.length === 1}
                        onClick={() => setDraft({
                          ...values,
                          source_folders: values.source_folders.filter((_, position) => position !== index),
                        })}
                      >
                        <DeleteOutline />
                      </IconButton>
                    )}
                  </Stack>
                ))}
                {editable && (
                  <Stack direction="row" gap={1} flexWrap="wrap">
                    <Button
                      startIcon={<FolderOpen />}
                      disabled={save.isPending || values.source_folders.length >= 50}
                      onClick={() => setBrowsing(true)}
                    >
                      Browse folders
                    </Button>
                    <Button
                      startIcon={<Add />}
                      disabled={save.isPending || values.source_folders.length >= 50}
                      onClick={() => setDraft({ ...values, source_folders: [...values.source_folders, ""] })}
                    >
                      Enter path manually
                    </Button>
                    <Button type="submit" variant="contained" startIcon={<Save />} disabled={!draft || save.isPending}>
                      Save backup settings
                    </Button>
                  </Stack>
                )}
              </Stack>
            </Box>
          )}
          {browsing && values && editable && (
            <BackupFolderBrowser
              selected={values.source_folders}
              onClose={() => setBrowsing(false)}
              onSelect={(path) => {
                setDraft({ ...values, source_folders: [...values.source_folders, path] });
                setBrowsing(false);
              }}
            />
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

export function MaintenancePage() {
  const { hasPermission } = useAuth(); const cache=useQueryClient(); const [tab,setTab]=useState(0); const [open,setOpen]=useState(false); const [draft,setDraft]=useState(empty); const [editing,setEditing]=useState<Schedule|null>(null); const [error,setError]=useState("");
  const schedules=useQuery({queryKey:["maintenance-schedules"],queryFn:async()=>(await api.get<Schedule[]>("/maintenance/schedules")).data});
  const runs=useQuery({queryKey:["maintenance-runs"],queryFn:async()=>(await api.get<Run[]>("/maintenance/runs")).data,refetchInterval:30000});
  const refresh=async()=>Promise.all([cache.invalidateQueries({queryKey:["maintenance-schedules"]}),cache.invalidateQueries({queryKey:["maintenance-runs"]})]);
  const save=useMutation({mutationFn:async()=>{const body={...draft,run_time:draft.run_time.length===5?`${draft.run_time}:00`:draft.run_time,weekday:draft.frequency==="WEEKLY"?draft.weekday:null,day_of_month:draft.frequency==="MONTHLY"?draft.day_of_month:null,expected_version:editing?.version};return editing?api.put(`/maintenance/schedules/${editing.id}`,body):api.post("/maintenance/schedules",body);},onSuccess:async()=>{setOpen(false);setEditing(null);setDraft(empty);await refresh();},onError:e=>setError(apiErrorMessage(e))});
  const run = useMutation({
    mutationFn: async (job_type: string) => api.post(
      "/maintenance/run",
      { job_type, retention_days: 30, keep_last: 7 },
    ),
    onMutate: () => setError(""),
    onSuccess: () => setTab(1),
    onError: (error) => setError(apiErrorMessage(error)),
    onSettled: refresh,
  });
  const edit=(row:Schedule)=>{setEditing(row);setDraft({name:row.name,job_type:row.job_type,frequency:row.frequency,run_time:row.run_time.slice(0,5),weekday:row.weekday??0,day_of_month:row.day_of_month??1,retention_days:row.retention_days,keep_last:row.keep_last,is_enabled:row.is_enabled});setError("");setOpen(true);};
  return <Stack gap={2}>
    <Box><Typography variant="h4" fontWeight={850}>System maintenance</Typography><Typography color="text.secondary">Automated cleanup, verified database backups, application backups, retention policies, and execution history.</Typography></Box>
    {error&&<Alert severity="error" onClose={()=>setError("")}>{error}</Alert>}
    <Grid container spacing={2}>{jobs.map(job=><Grid key={job.value} size={{xs:12,md:4}}><Card variant="outlined"><CardContent><Stack direction="row" gap={1} alignItems="center">{job.icon}<Typography fontWeight={800}>{job.label}</Typography></Stack><Typography variant="body2" color="text.secondary" my={1}>{job.value==="LOG_CLEANUP"?"Delete expired application logs while preserving the configured minimum.":job.value==="DATABASE_BACKUP"?"Create a SQL Server COPY_ONLY backup and verify it before reporting success.":"Compress the configured source folders into one ZIP archive."}</Typography>{hasPermission("maintenance.run")&&<Button startIcon={<PlayArrow/>} disabled={run.isPending} onClick={()=>run.mutate(job.value)}>Run now</Button>}</CardContent></Card></Grid>)}</Grid>
    <Stack
      direction={{ xs: "column", sm: "row" }}
      justifyContent="space-between"
      alignItems={{ sm: "center" }}
      gap={1}
    >
      <Tabs
        value={tab}
        onChange={(_, value: number) => setTab(value)}
        aria-label="System maintenance"
        variant="scrollable"
        scrollButtons="auto"
      >
        <Tab id="maintenance-schedules-tab" aria-controls="maintenance-schedules-panel" label="Schedules" />
        <Tab id="maintenance-history-tab" aria-controls="maintenance-history-panel" label="Run history" />
        <Tab id="maintenance-configuration-tab" aria-controls="maintenance-configuration-panel" label="Configuration" />
      </Tabs>
      {tab === 0 && hasPermission("maintenance.manage") && (
        <Button variant="contained" onClick={() => { setEditing(null); setDraft(empty); setOpen(true); }}>
          New schedule
        </Button>
      )}
    </Stack>
    <Box id="maintenance-schedules-panel" role="tabpanel" aria-labelledby="maintenance-schedules-tab" hidden={tab !== 0}>
      <Grid container spacing={2}>{schedules.data?.map(row=><Grid key={row.id} size={{xs:12,md:6,xl:4}}><Card variant="outlined" onClick={()=>hasPermission("maintenance.manage")&&edit(row)} sx={{cursor:hasPermission("maintenance.manage")?"pointer":"default"}}><CardContent><Stack direction="row" justifyContent="space-between"><Typography fontWeight={800}>{row.name}</Typography><Chip size="small" color={row.is_enabled?"success":"default"} label={row.is_enabled?"Enabled":"Disabled"}/></Stack><Typography variant="body2">{row.job_type.replaceAll("_"," ")} · {row.frequency} at {row.run_time.slice(0,5)}</Typography><Typography variant="caption" color="text.secondary">Retention {row.retention_days} days · keep at least {row.keep_last}<br/>Next: {row.next_run_at?new Date(row.next_run_at).toLocaleString():"Not scheduled"}<br/>Last: {row.last_status??"Never run"}</Typography></CardContent></Card></Grid>)}</Grid>
    </Box>
    <Box id="maintenance-history-panel" role="tabpanel" aria-labelledby="maintenance-history-tab" hidden={tab !== 1}>
      <Stack gap={1}>
        {runs.data?.map((row) => (
          <Card key={row.id} variant="outlined">
            <CardContent>
              <Stack direction="row" justifyContent="space-between" gap={1}>
                <Typography fontWeight={800}>{row.job_type.replaceAll("_", " ")}</Typography>
                <Chip
                  size="small"
                  color={row.status === "SUCCEEDED" ? "success" : row.status === "FAILED" ? "error" : "warning"}
                  label={row.status === "RETRYING" ? "RETRY QUEUED" : row.status}
                />
              </Stack>
              <Typography variant="body2">
                {row.trigger_type} ? {new Date(row.started_at).toLocaleString()}
                {row.attempt_count > 0 && row.job_type !== "LOG_CLEANUP" && ` ? Attempt ${row.attempt_count} of ${row.retry_limit + 1}`}
                {row.duration_ms != null && ` ? ${row.duration_ms} ms`}
              </Typography>
              {row.retry_at && (
                <Typography variant="body2" color="text.secondary">
                  Retry after {new Date(row.retry_at).toLocaleString()}
                </Typography>
              )}
              <Typography variant="caption" color={row.status === "FAILED" ? "error" : "text.secondary"}>
                {row.error_message ?? row.summary}
                {row.artifact_path && ` ? ${row.artifact_path}`}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Stack>
    </Box>
    <Box id="maintenance-configuration-panel" role="tabpanel" aria-labelledby="maintenance-configuration-tab" hidden={tab !== 2}>
      <ApplicationBackupSettingsPanel />
    </Box>
    <Dialog open={open} onClose={()=>setOpen(false)} fullWidth maxWidth="sm"><DialogTitle>{editing?"Edit maintenance schedule":"New maintenance schedule"}</DialogTitle><DialogContent><Stack gap={2} mt={1}><TextField required label="Name" value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/><TextField select label="Job" value={draft.job_type} onChange={e=>setDraft({...draft,job_type:e.target.value})}>{jobs.map(j=><MenuItem key={j.value} value={j.value}>{j.label}</MenuItem>)}</TextField><TextField select label="Frequency" value={draft.frequency} onChange={e=>setDraft({...draft,frequency:e.target.value})}>{["DAILY","WEEKLY","MONTHLY"].map(v=><MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField>{draft.frequency==="WEEKLY"&&<TextField select label="Weekday" value={draft.weekday} onChange={e=>setDraft({...draft,weekday:Number(e.target.value)})}>{["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map((v,i)=><MenuItem key={v} value={i}>{v}</MenuItem>)}</TextField>}{draft.frequency==="MONTHLY"&&<TextField type="number" label="Day of month (1–28)" value={draft.day_of_month} onChange={e=>setDraft({...draft,day_of_month:Number(e.target.value)})}/>}<TextField type="time" label="Run time" value={draft.run_time} onChange={e=>setDraft({...draft,run_time:e.target.value})} slotProps={{inputLabel:{shrink:true}}}/><Stack direction="row" gap={2}><TextField type="number" label="Retention days" value={draft.retention_days} onChange={e=>setDraft({...draft,retention_days:Number(e.target.value)})}/><TextField type="number" label="Keep at least" value={draft.keep_last} onChange={e=>setDraft({...draft,keep_last:Number(e.target.value)})}/></Stack><Stack direction="row" alignItems="center" gap={1}><Switch checked={draft.is_enabled} onChange={e=>setDraft({...draft,is_enabled:e.target.checked})}/><Typography>Enable automatic execution</Typography></Stack></Stack></DialogContent><DialogActions><Button onClick={()=>setOpen(false)}>Cancel</Button><Button variant="contained" startIcon={<Save/>} disabled={save.isPending||draft.name.trim().length<3} onClick={()=>save.mutate()}>Save</Button></DialogActions></Dialog>
  </Stack>;
}
