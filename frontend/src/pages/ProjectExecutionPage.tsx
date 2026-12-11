import { Add, PauseCircle, PlayArrow, Replay, Schedule, Stop, ViewKanbanOutlined, ViewListOutlined, WarningAmber } from "@mui/icons-material";
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Drawer, LinearProgress, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { ProjectBoardColumns } from "../components/ProjectTeamBoard";

type Task={id:number;task_number:string;title:string;classification:string;status:string;priority:string;owner_user_id:number;approval_status:string;progress_percent:number;estimate_minutes:number;actual_minutes:number;planned_end_date:string|null;unplanned_cause:string|null;impact_summary:string|null;assignees:{user_id:number}[]};
type Option={id:number;name:string}; type Options={managers:Option[]};
const lanes=["BACKLOG","READY","IN_PROGRESS","BLOCKED","REVIEW","DONE"];
const initial={task_number:"",title:"",owner_user_id:"",estimate_minutes:"",planned_end_date:"",unplanned_cause:"",unplanned_source:"SITE_DISCOVERY",impact_summary:"",schedule_impact_minutes:"0"};
export const groupExecutionTasks=(tasks:Task[])=>Object.fromEntries(lanes.map(lane=>[lane,tasks.filter(task=>task.status===lane)])) as Record<string,Task[]>;

export function ProjectExecutionPage(){
 const {id}=useParams(); const projectId=Number(id); const qc=useQueryClient(); const {hasPermission,user}=useAuth(); const [classification,setClassification]=useState("PLANNED"); const [open,setOpen]=useState(false); const [holdOpen,setHoldOpen]=useState(false); const [holdReason,setHoldReason]=useState(""); const [form,setForm]=useState(initial); const [error,setError]=useState("");
 const [params, setParams] = useSearchParams();
 const [selectedId, setSelectedId] = useState<number | null>(null);
 const [search, setSearch] = useState("");
 const [ownerFilter, setOwnerFilter] = useState("");
 const isList = params.get("view") === "list";
 const project=useQuery({queryKey:["project",projectId],queryFn:async()=>(await api.get(`/projects/${projectId}`)).data as {project_number:string;name:string;progress_percent:number;status:string;row_version:number;project_manager_user_id:number}});
 const canManageProject=hasPermission("project.manage")||(hasPermission("project.manage.assigned")&&user!=null&&project.data?.project_manager_user_id===user.id);
 const tasks=useQuery({queryKey:["project-tasks",projectId],queryFn:async()=>(await api.get<Task[]>(`/projects/${projectId}/tasks`)).data});
 const options=useQuery({queryKey:["project-options"],queryFn:async()=>(await api.get<Options>("/projects/options")).data});
 const selected = tasks.data?.find((task) => task.id === selectedId);
 const setSelected = (task: Task | null) => setSelectedId(task?.id ?? null);
 const visible = useMemo(() => (tasks.data ?? []).filter((task) =>
   (!ownerFilter || String(task.owner_user_id) === ownerFilter)
   && `${task.task_number} ${task.title}`.toLowerCase().includes(search.trim().toLowerCase())), [tasks.data, ownerFilter, search]);
 const grouped = useMemo(() => groupExecutionTasks(visible), [visible]);
 const refresh = () => {
   void qc.invalidateQueries({ queryKey: ["project-tasks", projectId] });
   void qc.invalidateQueries({ queryKey: ["project", projectId] });
 };
 const create=useMutation({mutationFn:async()=>api.post(classification==="PLANNED"?`/projects/${projectId}/tasks`:`/projects/${projectId}/unplanned-work`,{...form,task_number:classification==="UNPLANNED"?"":form.task_number,owner_user_id:Number(form.owner_user_id),estimate_minutes:Number(form.estimate_minutes||0),planned_end_date:form.planned_end_date||null,schedule_impact_minutes:Number(form.schedule_impact_minutes||0)}),onSuccess:()=>{setOpen(false);setForm(initial);refresh()},onError:e=>setError(apiErrorMessage(e))});
 const action=useMutation({mutationFn:async({taskId,name}:{taskId:number;name:string})=>api.post(`/project-tasks/${taskId}/actions/${name}`,{}),onSuccess:()=>refresh(),onError:e=>setError(apiErrorMessage(e))});
 const approval=useMutation({mutationFn:async(taskId:number)=>api.post(`/project-tasks/${taskId}/approve-unplanned`,{decision:"APPROVED",notes:"Approved from execution workspace"}),onSuccess:()=>refresh(),onError:e=>setError(apiErrorMessage(e))});
 const timer=useMutation({mutationFn:async({taskId,mode}:{taskId:number;mode:string})=>api.post(`/project-tasks/${taskId}/timer/${mode}`),onSuccess:()=>refresh(),onError:e=>setError(apiErrorMessage(e))});
 const lifecycle=useMutation({mutationFn:async(mode:"hold"|"resume")=>api.post(`/projects/${projectId}/${mode}`,mode==="hold"?{expected_version:project.data?.row_version,reason:holdReason}:{expected_version:project.data?.row_version}),onSuccess:()=>{setHoldOpen(false);setHoldReason("");refresh()},onError:e=>setError(apiErrorMessage(e))});
 const manager=(userId:number)=>options.data?.managers.find(x=>x.id===userId)?.name??`#${userId}`;
 return <Box sx={{ width: "100%", minWidth: 0 }}>
 <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" gap={1.5} mb={2}>
   <Box>
     <Typography component="h2" variant="h6" fontWeight={800}>Implementation execution</Typography>
     <Typography variant="body2" color="text.secondary">Track planned tasks, unplanned work, and approvals.</Typography>
   </Box>
   <Stack direction="row" gap={1} alignItems="end" flexWrap="wrap">{canManageProject&&project.data?.status==="ON_HOLD"&&<Button variant="outlined" startIcon={<Replay/>} onClick={()=>lifecycle.mutate("resume")}>Resume project</Button>}{canManageProject&&project.data&&!["DRAFT","AWAITING_IMPLEMENTATION_ACCEPTANCE","ON_HOLD","COMPLETED","CANCELLED"].includes(project.data.status)&&<Button variant="outlined" color="warning" startIcon={<PauseCircle/>} onClick={()=>setHoldOpen(true)}>Place on hold</Button>}<Button variant="outlined" startIcon={<WarningAmber/>} onClick={()=>{setClassification("UNPLANNED");setOpen(true)}}>Unplanned work</Button><Button variant="contained" startIcon={<Add/>} onClick={()=>{setClassification("PLANNED");setOpen(true)}}>Planned task</Button></Stack></Stack>
 {error&&<Alert severity="error" onClose={()=>setError("")} sx={{mb:1.5}}>{error}</Alert>}{tasks.isLoading&&<LinearProgress/>}
 {tasks.isError && <Alert severity="error" sx={{ mb: 1.5 }}>{apiErrorMessage(tasks.error)}</Alert>}
 <Stack direction={{ xs: "column", md: "row" }} gap={1.25} mb={2}>
   <ToggleButtonGroup size="small" exclusive value={isList ? "list" : "board"} aria-label="Implementation layout"
     onChange={(_, mode: "list" | "board" | null) => {
       if (!mode) return;
       setParams((current) => {
         const next = new URLSearchParams(current);
         if (mode === "list") next.set("view", mode);
         else next.delete("view");
         return next;
       });
     }} sx={{ alignSelf: { xs: "flex-start", md: "auto" }, "& .MuiToggleButton-root": { gap: 0.75, textTransform: "none" } }}>
     <ToggleButton value="board"><ViewKanbanOutlined fontSize="small" />Board</ToggleButton>
     <ToggleButton value="list"><ViewListOutlined fontSize="small" />List</ToggleButton>
   </ToggleButtonGroup>
   <TextField size="small" label="Search tasks" value={search} onChange={(event) => setSearch(event.target.value)} />
   <TextField select size="small" label="Accountable engineer" value={ownerFilter}
     onChange={(event) => setOwnerFilter(event.target.value)} sx={{ minWidth: 180 }}>
     <MenuItem value="">All engineers</MenuItem>
     {[...new Set((tasks.data ?? []).map((task) => task.owner_user_id))].map((owner) =>
       <MenuItem key={owner} value={String(owner)}>{manager(owner)}</MenuItem>)}
   </TextField>
 </Stack>
 {tasks.isSuccess && !visible.length && <Typography color="text.secondary">No tasks match this view.</Typography>}
 {visible.length > 0 && (isList ? (
   <TableContainer component={Paper} variant="outlined">
     <Table size="small" aria-label="Implementation task list" sx={{ minWidth: 560 }}>
       <TableHead><TableRow><TableCell>Task</TableCell><TableCell>Status</TableCell><TableCell>Engineer</TableCell><TableCell>Planned finish</TableCell><TableCell>Progress</TableCell></TableRow></TableHead>
       <TableBody>{visible.map((task) => (
         <TableRow key={task.id} hover>
           <TableCell component="th" scope="row">
             <Button size="small" onClick={() => setSelected(task)} sx={{ textTransform: "none", textAlign: "start" }}>{task.task_number} · {task.title}</Button>
           </TableCell>
           <TableCell><Chip size="small" label={task.status.replaceAll("_", " ")} /></TableCell>
           <TableCell>{manager(task.owner_user_id)}</TableCell>
           <TableCell>{task.planned_end_date ?? "—"}</TableCell>
           <TableCell>{task.progress_percent}%</TableCell>
         </TableRow>
       ))}</TableBody>
     </Table>
   </TableContainer>
 ) : (
   <ProjectBoardColumns label="Implementation task board"
     columns={[...lanes, ...new Set(visible.map((task) => task.status).filter((status) => !lanes.includes(status)))]
       .map((lane) => ({ key: lane, label: lane.replaceAll("_", " "),
         color: lane === "BLOCKED" ? "warning.main" : lane === "DONE" ? "success.main" : "primary.main",
         items: grouped[lane] ?? visible.filter((task) => task.status === lane),
       }))}
     renderCard={(task) => (
       <Paper key={task.id} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
         <Stack gap={0.75} alignItems="flex-start">
           <Typography variant="caption" color="text.secondary">{task.task_number}</Typography>
           <Button onClick={() => setSelected(task)} size="small" sx={{ p: 0, fontWeight: 750, textTransform: "none", textAlign: "start" }}>{task.title}</Button>
           <Typography variant="body2" color="text.secondary">{manager(task.owner_user_id)}</Typography>
           <Typography variant="caption" color="text.secondary">{task.planned_end_date ?? "No planned finish"} · {task.progress_percent}%</Typography>
           {task.classification === "UNPLANNED" && <Chip size="small" variant="outlined" label="Unplanned" />}
           {task.approval_status === "PENDING" && <Chip size="small" color="warning" label="Approval pending" />}
         </Stack>
       </Paper>
     )} />
 ))}
 <Drawer anchor="right" open={!!selected} onClose={()=>setSelected(null)} PaperProps={{sx:{width:{xs:"100%",sm:460},p:2.5}}}>{selected&&<Stack gap={2}><Box><Typography variant="overline">{selected.task_number} · {selected.classification}</Typography><Typography variant="h5" fontWeight={800}>{selected.title}</Typography></Box><Stack direction="row" gap={1} flexWrap="wrap"><Chip label={selected.status}/><Chip label={selected.priority}/><Chip label={selected.approval_status}/></Stack><Box><Typography variant="subtitle2">Accountability</Typography><Typography>{manager(selected.owner_user_id)}</Typography><Typography variant="body2" color="text.secondary">Estimate {selected.estimate_minutes}m · Logged {selected.actual_minutes??0}m</Typography></Box>{selected.classification==="UNPLANNED"&&<Alert severity="warning"><b>{selected.unplanned_cause}</b><br/>{selected.impact_summary}</Alert>}<Stack direction="row" gap={1} flexWrap="wrap">{selected.approval_status==="PENDING"&&<Button variant="contained" color="warning" onClick={()=>approval.mutate(selected.id)}>Approve</Button>}{selected.status==="BACKLOG"&&<Button onClick={()=>action.mutate({taskId:selected.id,name:"ready"})}>Mark ready</Button>}{selected.status==="READY"&&<Button variant="contained" startIcon={<PlayArrow/>} onClick={()=>action.mutate({taskId:selected.id,name:"start"})}>Start task</Button>}{selected.status==="IN_PROGRESS"&&<Button onClick={()=>action.mutate({taskId:selected.id,name:"submit-review"})}>Submit review</Button>}</Stack><Typography variant="subtitle2">Time tracking</Typography><Stack direction="row" gap={1}><Button startIcon={<Schedule/>} onClick={()=>timer.mutate({taskId:selected.id,mode:"start"})}>Start timer</Button><Button startIcon={<Stop/>} onClick={()=>timer.mutate({taskId:selected.id,mode:"stop"})}>Stop timer</Button></Stack></Stack>}</Drawer>
 <Dialog open={open} onClose={()=>setOpen(false)} fullWidth maxWidth="sm"><DialogTitle>{classification==="PLANNED"?"Add planned task":"Register unplanned work"}</DialogTitle><DialogContent><Stack gap={1.5} mt={1}>{classification==="UNPLANNED"&&<Typography variant="body2" color="text.secondary">The task number is assigned on save using the project number.</Typography>}<Stack direction={{xs:"column",sm:"row"}} gap={1}>{classification==="PLANNED"&&<TextField required label="Task number" value={form.task_number} onChange={e=>setForm({...form,task_number:e.target.value})}/>}<TextField required fullWidth label="Title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></Stack><TextField select required label="Accountable engineer" value={form.owner_user_id} onChange={e=>setForm({...form,task_number:classification==="UNPLANNED"?"":form.task_number,owner_user_id:e.target.value})}>{options.data?.managers.map(x=><MenuItem key={x.id} value={x.id}>{x.name}</MenuItem>)}</TextField><Stack direction="row" gap={1}><TextField type="number" label="Estimate (minutes)" value={form.estimate_minutes} onChange={e=>setForm({...form,estimate_minutes:e.target.value})} fullWidth/><TextField type="date" label="Target date" InputLabelProps={{shrink:true}} value={form.planned_end_date} onChange={e=>setForm({...form,planned_end_date:e.target.value})} fullWidth/></Stack>{classification==="UNPLANNED"&&<><TextField required label="Cause" value={form.unplanned_cause} onChange={e=>setForm({...form,unplanned_cause:e.target.value})}/><TextField required multiline minRows={2} label="Operational and schedule impact" value={form.impact_summary} onChange={e=>setForm({...form,impact_summary:e.target.value})}/><TextField type="number" label="Schedule impact (minutes)" value={form.schedule_impact_minutes} onChange={e=>setForm({...form,schedule_impact_minutes:e.target.value})}/></>}</Stack></DialogContent><DialogActions><Button onClick={()=>setOpen(false)}>Cancel</Button><Button variant="contained" disabled={create.isPending||(classification==="PLANNED"&&!form.task_number)||!form.title||!form.owner_user_id||(classification==="UNPLANNED"&&(!form.unplanned_cause||!form.impact_summary))} onClick={()=>create.mutate()}>Save</Button></DialogActions></Dialog>
 <Dialog open={holdOpen} onClose={()=>setHoldOpen(false)} fullWidth maxWidth="sm"><DialogTitle>Place project on hold</DialogTitle><DialogContent><TextField autoFocus fullWidth multiline minRows={3} label="Required hold reason" value={holdReason} onChange={e=>setHoldReason(e.target.value)} sx={{mt:1}}/></DialogContent><DialogActions><Button onClick={()=>setHoldOpen(false)}>Cancel</Button><Button color="warning" variant="contained" disabled={holdReason.trim().length<3||lifecycle.isPending} onClick={()=>lifecycle.mutate("hold")}>Confirm hold</Button></DialogActions></Dialog></Box>
}
