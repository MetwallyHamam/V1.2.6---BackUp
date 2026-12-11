import { Add, CalendarMonthOutlined, Close, ListAlt, Search, Timeline, ViewKanbanOutlined, ViewListOutlined } from "@mui/icons-material";
import { Alert, Box, Button, Chip, Divider, Drawer, IconButton, InputAdornment, LinearProgress, MenuItem, Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, Tabs, TextField, Typography } from "@mui/material";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { ProjectCreationWizard } from "../components/ProjectCreationWizard";
import { ProjectPortfolioPlanning, type PortfolioProduct } from "../components/ProjectPortfolioPlanning";
import { ProjectBoardColumns, ProjectTeamBoard } from "../components/ProjectTeamBoard";
import { ProjectPageHeader } from "../components/ProjectPageHeader";
import { ProjectViewEmpty, ProjectViewLoading } from "../components/ProjectViewState";

type Project = {
  id: number; project_number: string; name: string; status: string; health: string;
  progress_percent: number; client_id: number | null; project_manager_user_id: number;
  planned_start_date: string | null; planned_end_date: string | null;
  account_id: number | null; organization_id: number | null; owning_department_id: number; priority: string;
};
type Option = { id: number; name: string };
type Options = { clients: Option[]; managers: Option[]; accounts: Option[]; organizations: Option[]; departments: Option[] };
const label = (value: string) => value.toLowerCase().replaceAll("_", " ");
const backlogLanes = [
  { key: "DRAFT", label: "Drafts", color: "text.secondary" },
  { key: "AWAITING_IMPLEMENTATION_ACCEPTANCE", label: "Awaiting acceptance", color: "info.main" },
  { key: "INTAKE_RETURNED", label: "Returned", color: "warning.main" },
  { key: "INTAKE_PROPOSED", label: "Counterproposal", color: "warning.main" },
  { key: "INTAKE_REJECTED", label: "Rejected", color: "error.main" },
];
const backlogStatuses = new Set(backlogLanes.map(({ key }) => key));
export const projectMatches = (project: Project, search: string, status: string) =>
  (!status || project.status === status) && `${project.project_number} ${project.name}`.toLowerCase().includes(search.trim().toLowerCase());

export function ProjectsPage() {
  const { hasPermission, user } = useAuth();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const requestedView = params.get("view");
  const view = requestedView === "board" || requestedView === "backlog" || requestedView === "calendar" || requestedView === "timeline"
    ? requestedView : "portfolio";
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [mine, setMine] = useState(false);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Project | null>(null);
  const projects = useQuery({
    queryKey: ["projects"], queryFn: async () => (await api.get<Project[]>("/projects")).data,
  });
  const options = useQuery({
    queryKey: ["project-options"], queryFn: async () => (await api.get<Options>("/projects/options")).data,
  });
  const products = useQuery({
    queryKey: ["project-portfolio-products"],
    queryFn: async () => (await api.get<PortfolioProduct[]>("/projects/portfolio-products")).data,
    enabled: view === "timeline",
  });
  const all = (projects.data ?? []).filter((project) => view !== "backlog" || backlogStatuses.has(project.status));
  const statuses = [...new Set(all.map((project) => project.status))].sort();
  const visible = all.filter((project) => projectMatches(project, search, statuses.includes(status) ? status : "")
    && (!mine || project.project_manager_user_id === user?.id));
  const pageIndex = Math.min(page, Math.max(0, Math.ceil(visible.length / pageSize) - 1));
  const names = new Map(options.data?.clients.map((item) => [item.id, item.name]));
  const managers = new Map(options.data?.managers.map((item) => [item.id, item.name]));
  const renderCard = (project: Project) => (
    <Paper key={project.id} variant="outlined" sx={{ p: 1.5, minWidth: 0, borderRadius: 2 }}>
      <Stack gap={1} alignItems="flex-start">
        <Typography variant="caption" color="text.secondary">{project.project_number}</Typography>
        <Button onClick={() => setSelected(project)} sx={{ p: 0, textTransform: "none", textAlign: "start", fontWeight: 750 }}>{project.name}</Button>
        <Chip size="small" variant="outlined" label={label(project.status)} sx={{ textTransform: "capitalize", maxWidth: "100%" }} />
        <Typography variant="body2" color="text.secondary">{managers.get(project.project_manager_user_id) ?? "Manager unavailable"}</Typography>
        <Typography variant="caption" color="text.secondary">{project.planned_end_date ? `Due ${project.planned_end_date}` : "No planned finish"}</Typography>
        <Button size="small" component={Link} to={`/projects/${project.id}${view === "backlog" ? project.status === "DRAFT" ? "/work-packages" : "/intake" : ""}`}>
          {view === "backlog" ? project.status === "DRAFT" ? "Review plan" : "Review intake" : "Open project"}
        </Button>
      </Stack>
    </Paper>
  );
  return (
    <Stack gap={2} sx={{ width: "100%", minWidth: 0 }}>
      <ProjectPageHeader title="Project Portfolio" description="Projects, intake requests, and delivery dates."
        actions={hasPermission("project.create") && <Button variant="contained" startIcon={<Add />} onClick={() => setOpen(true)}>New project</Button>} />
      {projects.isError && <Alert severity="error" action={<Button onClick={() => projects.refetch()}>Retry</Button>}>{apiErrorMessage(projects.error)}</Alert>}
      <Paper variant="outlined" sx={{ borderRadius: 3, minWidth: 0, overflow: "hidden" }}>
      <Tabs value={view} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile aria-label="Project portfolio views"
        sx={{ px: 1, borderBottom: 1, borderColor: "divider", "& .MuiTab-root": { minHeight: 46, textTransform: "none", fontWeight: 650 } }}
        onChange={(_, next: string) => {
          setParams((current) => {
            const updated = new URLSearchParams(current);
            if (next === "portfolio") updated.delete("view");
            else updated.set("view", next);
            return updated;
          });
          setStatus(""); setPage(0);
        }}>
        <Tab value="portfolio" label="List" icon={<ViewListOutlined />} iconPosition="start" />
        <Tab value="board" label="Board" icon={<ViewKanbanOutlined />} iconPosition="start" />
        <Tab value="backlog" label="Backlog" icon={<ListAlt />} iconPosition="start" />
        <Tab value="calendar" label="Calendar" icon={<CalendarMonthOutlined />} iconPosition="start" />
        <Tab value="timeline" label="Product Timeline" icon={<Timeline />} iconPosition="start" />
      </Tabs>
      <Box role="tabpanel" aria-label={view === "timeline" ? "Product timeline" : view} sx={{ minWidth: 0, p: { xs: 1.25, md: 2 } }}>
        {view === "backlog" && <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Track drafts and Implementation responses before projects enter delivery.
        </Typography>}
        <Stack direction={{ xs: "column", md: "row" }} gap={1.5} sx={{ pb: 2 }}>
          <TextField size="small" fullWidth label="Search projects" placeholder="Project name or number" value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(0); }}
            InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }} />
          <TextField select size="small" label="Status" value={statuses.includes(status) ? status : "all"}
            onChange={(event) => { setStatus(event.target.value === "all" ? "" : event.target.value); setPage(0); }} sx={{ minWidth: { md: 220 } }}>
            <MenuItem value="all">All statuses</MenuItem>
            {statuses.map((item) => <MenuItem key={item} value={item} sx={{ textTransform: "capitalize" }}>{label(item)}</MenuItem>)}
          </TextField>
          <Button sx={{ flexShrink: 0 }} variant={mine ? "contained" : "outlined"} aria-pressed={mine}
            onClick={() => { setMine(!mine); setPage(0); }}>My projects</Button>
        </Stack>
        {projects.isPending && <ProjectViewLoading label="Loading project portfolio" />}
        {projects.isSuccess && !visible.length && (
          <ProjectViewEmpty title={all.length ? "No projects match these filters" : view === "backlog" ? "No projects in the planning backlog" : "No projects in your portfolio"}
            action={!!all.length && <Button onClick={() => { setSearch(""); setStatus(""); setMine(false); setPage(0); }}>Clear filters</Button>} />
        )}
        {view === "timeline" && products.isFetching && <LinearProgress aria-label="Loading product timeline" />}
        {view === "timeline" && products.isError && <Alert severity="error" action={<Button onClick={() => products.refetch()}>Retry</Button>}>{apiErrorMessage(products.error)}</Alert>}
        {view === "timeline" && products.data && visible.length > 0 &&
          <ProjectPortfolioPlanning key={view} view={view} projects={visible} products={products.data} />}
        {view === "calendar" && projects.isSuccess &&
          <ProjectPortfolioPlanning key={view} view={view} projects={visible} />}
        {view === "board" && !!visible.length && (
          <ProjectTeamBoard projects={visible} managers={managers} groupBy="stage" renderProject={renderCard} />
        )}
        {view === "backlog" && !!visible.length && (
          <ProjectBoardColumns label="Planning backlog" renderCard={renderCard}
            columns={backlogLanes.map((lane) => ({ ...lane,
              items: visible.filter((project) => project.status === lane.key),
            }))} />
        )}
        {view === "portfolio" && !!visible.length && <>
          <Box component="ul" sx={{ display: "none", "@media (max-width: 639px)": { display: "grid" }, m: 0, p: 0, listStyle: "none" }}>
            {visible.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize).map((project) => (
              <Box component="li" key={project.id} sx={{ p: 1.25, borderBottom: 1, borderColor: "divider", minWidth: 0 }}>
                <Button onClick={() => setSelected(project)} sx={{ p: 0, textAlign: "start", textTransform: "none", fontWeight: 750 }}>{project.name}</Button>
                <Stack gap={0.75}>
                  <Typography variant="body2" color="text.secondary">{project.project_number} · {managers.get(project.project_manager_user_id) ?? "Manager unavailable"}</Typography>
                  <Stack direction="row" flexWrap="wrap" gap={0.5} alignItems="center">
                    <Chip size="small" label={label(project.status)} sx={{ maxWidth: "100%", textTransform: "capitalize" }} />
                    {["AT_RISK", "CRITICAL"].includes(project.health) && <Chip size="small" color="error" variant="outlined" label={label(project.health)} />}
                  </Stack>
                  <Typography variant="body2">{project.planned_end_date ? `Due ${project.planned_end_date}` : "No planned finish"} · {project.progress_percent}% complete</Typography>
                  <Stack direction="row" flexWrap="wrap" gap={0.5}>
                    <Button component={Link} size="small" to={`/projects/${project.id}/schedule`}>Schedule</Button>
                    {hasPermission("implementation.task.view") && <Button component={Link} size="small"
                      to={`/projects/${project.id}/execution`}>Execution</Button>}
                  </Stack>
                </Stack>
              </Box>
            ))}
          </Box>
          <TableContainer tabIndex={0} role="region" aria-label="Portfolio table" sx={{ "@media (max-width: 639px)": { display: "none" } }}>
            <Table size="small" aria-label="Project portfolio"
              sx={{ display: "table", width: "100%", minWidth: 840, bgcolor: "background.paper" }}>
              <TableHead><TableRow sx={{ bgcolor: "action.hover" }}>
                <TableCell>Project</TableCell><TableCell>Status</TableCell><TableCell>Manager</TableCell>
                <TableCell>Due date</TableCell><TableCell>Progress</TableCell><TableCell align="right">Actions</TableCell>
              </TableRow></TableHead>
              <TableBody>{visible.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize).map((project) => (
                <TableRow key={project.id} hover>
                  <TableCell component="th" scope="row" sx={{ py: 1.5 }}>
                    <Button onClick={() => setSelected(project)} sx={{ p: 0, textAlign: "start", fontWeight: 750, textTransform: "none", display: "block" }}>{project.name}</Button>
                    <Typography variant="caption" color="text.secondary">
                      {project.project_number}{project.client_id === null ? " · Internal" : names.has(project.client_id) ? ` · ${names.get(project.client_id)}` : ""}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" gap={0.5} flexWrap="wrap">
                      <Chip size="small" label={label(project.status)} sx={{ textTransform: "capitalize" }} />
                      {["AT_RISK", "CRITICAL"].includes(project.health) && <Chip size="small" color="error"
                        variant="outlined" label={label(project.health)} sx={{ textTransform: "capitalize" }} />}
                    </Stack>
                  </TableCell>
                  <TableCell>{managers.get(project.project_manager_user_id) ?? "—"}</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>{project.planned_end_date ?? "—"}</TableCell>
                  <TableCell sx={{ minWidth: 95 }}>
                    <Typography variant="caption">{project.progress_percent}%</Typography>
                    <LinearProgress aria-label="Project progress" variant="determinate" value={project.progress_percent} />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" gap={0.5} justifyContent="flex-end">
                      <Button component={Link} size="small" startIcon={<Timeline />} to={`/projects/${project.id}/schedule`}>Schedule</Button>
                      {hasPermission("implementation.task.view") && <Button component={Link} size="small"
                        to={`/projects/${project.id}/execution`}>Execution</Button>}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          </TableContainer>
          <TablePagination component="div" count={visible.length} page={pageIndex} rowsPerPage={pageSize}
            rowsPerPageOptions={[10, 25, 50]} onPageChange={(_, next) => setPage(next)}
            onRowsPerPageChange={(event) => { setPageSize(Number(event.target.value)); setPage(0); }} />
        </>}
      </Box>
      </Paper>
      <Drawer anchor="right" open={Boolean(selected)} onClose={() => setSelected(null)}
        slotProps={{ paper: { "aria-labelledby": "portfolio-project-details", sx: { width: { xs: "100%", sm: 480 } } } }}>
        {selected && <>
          <Stack direction="row" alignItems="flex-start" justifyContent="space-between" gap={1} sx={{ p: 2.5 }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="overline" color="text.secondary">{selected.project_number}</Typography>
              <Typography id="portfolio-project-details" component="h2" variant="h5" fontWeight={800}
                sx={{ overflowWrap: "anywhere" }}>{selected.name}</Typography>
            </Box>
            <IconButton aria-label="Close project details" onClick={() => setSelected(null)}><Close /></IconButton>
          </Stack>
          <Divider />
          <Stack gap={2.5} sx={{ p: 2.5, flex: 1, overflowY: "auto" }}>
            <Stack gap={0.75}>
              <Typography variant="body2" fontWeight={700}>Progress · {selected.progress_percent}%</Typography>
              <LinearProgress aria-label="Selected project progress" variant="determinate"
                value={selected.progress_percent} sx={{ height: 6, borderRadius: 2 }} />
            </Stack>
            <Box component="dl" sx={{ m: 0, display: "grid", gap: 1.5, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
              {[
                ["Customer", [options.data?.accounts.find((x) => x.id === selected.account_id)?.name,
                  options.data?.organizations.find((x) => x.id === selected.organization_id)?.name,
                  selected.client_id === null ? "Internal" : names.get(selected.client_id)].filter(Boolean).join(" / ")],
                ["Owning department", options.data?.departments.find((x) => x.id === selected.owning_department_id)?.name],
                ["Project Manager", managers.get(selected.project_manager_user_id)],
                ["Status and health", `${label(selected.status)} · ${label(selected.health)}`],
                ["Priority", label(selected.priority)],
                ["Planned dates", `${selected.planned_start_date ?? "—"} to ${selected.planned_end_date ?? "—"}`],
              ].map(([heading, value]) => (
                <Box key={heading} sx={{ minWidth: 0 }}>
                  <Typography component="dt" variant="caption" color="text.secondary">{heading}</Typography>
                  <Typography component="dd" variant="body2" sx={{ m: 0, overflowWrap: "anywhere" }}>{value || "—"}</Typography>
                </Box>
              ))}
            </Box>
          </Stack>
          <Divider />
          <Stack direction="row" justifyContent="flex-end" gap={1} flexWrap="wrap" sx={{ p: 2 }}>
            <Button component={Link} to={`/projects/${selected.id}/schedule`}>Schedule</Button>
            <Button variant="contained" component={Link} to={`/projects/${selected.id}`}>Open project</Button>
          </Stack>
        </>}
      </Drawer>
      {open && <ProjectCreationWizard open onClose={() => setOpen(false)} onCreated={() => {
        setSearch(""); setStatus(""); setMine(false); setPage(0);
        void queryClient.invalidateQueries({ queryKey: ["projects"] });
        void queryClient.invalidateQueries({ queryKey: ["project-summary"] });
        void queryClient.invalidateQueries({ queryKey: ["project-portfolio-products"] });
      }} />}
    </Stack>
  );
}
