import { Add, ArrowForward, AssignmentOutlined, CalendarTodayOutlined, FolderOpenOutlined, Search, ViewKanbanOutlined, ViewListOutlined, WarningAmber } from "@mui/icons-material";
import { Alert, Avatar, Box, Button, Chip, InputAdornment, LinearProgress, MenuItem, Paper, Stack, Tab, Tabs, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { ProjectCreationWizard, useProjectWizardDraft } from "../components/ProjectCreationWizard";
import { ProjectTeamBoard } from "../components/ProjectTeamBoard";
import { ProjectPageHeader } from "../components/ProjectPageHeader";
import { ProjectViewEmpty, ProjectViewLoading } from "../components/ProjectViewState";
import { buildTeamQueue, isActive, isHandover, isIntake, teamQueueViews, type WorkspaceProject as Project } from "./projectTeamQueue";

type DeliveryException = { id: number; project_id: number; kind: "task" | "milestone"; title: string; due_date: string | null; owner_user_id: number };
const attention = (project: Project) =>
  ["AT_RISK", "CRITICAL"].includes(project.health) ||
  ["INTAKE_RETURNED", "INTAKE_PROPOSED", "INTAKE_REJECTED", "ON_HOLD"].includes(project.status);
const actionTypes = ["All actions", "Draft", "Intake", "Schedule", "Blocked task", "Overdue milestone", "Handover"];
const teamPageSize = 8;

export function ProjectManagementPage({ personal = false }: { personal?: boolean }) {
  const { user, hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const [wizardMode, setWizardMode] = useState<"new" | "resume" | null>(null);
  const [view, setView] = useState(personal ? "mine" : "priorities");
  const [teamLimit, setTeamLimit] = useState(teamPageSize);
  const [teamSearch, setTeamSearch] = useState("");
  const selectQueue = (next: string) => {
    setView(next);
    setTeamLimit(teamPageSize);
  };
  const showWizardDraft = personal && view === "draft" && hasPermission("project.create");
  const wizardDraft = useProjectWizardDraft(user?.id, showWizardDraft);
  const savedCheckpoint = showWizardDraft ? wizardDraft.data?.checkpoint : undefined;
  const [params, setParams] = useSearchParams();
  const teamBoard = !personal && params.get("layout") !== "list";
  const groupBy = params.get("group") === "manager" ? "manager" : "stage";
  const changeTeamOption = (key: "layout" | "group", value: string) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      next.set(key, value);
      return next;
    });
  };
  const filterKey = `project-actions-filter-${user?.id ?? "anonymous"}`;
  const requestedAction = personal ? params.get("action") ?? window.localStorage.getItem(filterKey) : null;
  const actionType = requestedAction && actionTypes.includes(requestedAction) ? requestedAction : actionTypes[0];
  const projects = useQuery({
    queryKey: ["projects"],
    queryFn: async () => (await api.get<Project[]>("/projects")).data,
  });
  const decisions = useQuery({
    queryKey: ["my-pending-schedule-decisions", user?.id],
    queryFn: async () => (await api.get<Record<string, number>>("/projects/my-work/pending-schedule-decisions")).data,
    enabled: personal && Boolean(user),
    refetchOnMount: "always",
  });
  const exceptions = useQuery({
    queryKey: ["project-delivery-exceptions", user?.id],
    queryFn: async () => (await api.get<DeliveryException[]>("/projects/my-work/delivery-exceptions")).data,
    enabled: personal && Boolean(user),
    refetchOnMount: "always",
  });
  const options = useQuery({
    queryKey: ["project-options"],
    queryFn: async () => (await api.get<{ managers: { id: number; name: string }[] }>("/projects/options")).data,
  });
  const names = new Map(options.data?.managers.map(({ id, name }) => [id, name]));
  const pendingDecisions = (project: Project) => decisions.data?.[project.id] ?? 0;
  const assigned = (projects.data ?? []).filter((project) => project.project_manager_user_id === user?.id);
  const now = new Date();
  const today = now.toLocaleDateString("sv-SE");
  const overdue = (project: Project) => isActive(project) && project.status !== "DRAFT"
    && Boolean(project.planned_end_date && project.planned_end_date < today);
  const needsAttention = (project: Project) => isActive(project) && (attention(project) || overdue(project));
  const actions = assigned.filter(isActive).flatMap((project) => {
    const root = `/projects/${project.id}`;
    const item = (kind: string, title: string, path: string, due = project.planned_end_date, owner = project.project_manager_user_id) => ({
      key: `${project.id}-${kind}-${path}`, kind, title, path, due, owner, project,
    });
    return [
      ...(project.status === "DRAFT" ? [item("Draft", "Continue project planning", root)] : []),
      ...(["INTAKE_RETURNED", "INTAKE_PROPOSED", "INTAKE_REJECTED"].includes(project.status)
        ? [item("Intake", "Review Implementation response", `${root}/intake`)] : []),
      ...(pendingDecisions(project) ? [item("Schedule", `${pendingDecisions(project)} pending schedule decisions`, `${root}/revisions`)] : []),
      ...(isHandover(project) && hasPermission("handover.view") ? [item("Handover", "Review handover readiness", `${root}/handover`)] : []),
      ...(exceptions.data ?? []).filter((entry) => entry.project_id === project.id).map((entry) =>
        item(entry.kind === "task" ? "Blocked task" : "Overdue milestone", entry.title,
          `${root}/work-packages?item=${entry.kind}-${entry.id}`, entry.due_date, entry.owner_user_id)),
    ];
  }).sort((left, right) => (left.due ?? "9999").localeCompare(right.due ?? "9999"));
  const personalFilters = [
    { key: "mine", label: "All assigned", matches: () => true },
    { key: "attention", label: "Needs attention", matches: needsAttention },
    { key: "draft", label: "Drafts", matches: (project: Project) => project.status === "DRAFT" },
    { key: "intake", label: "Implementation intake", matches: isIntake },
    { key: "returned", label: "Returned intake", matches: (project: Project) => ["INTAKE_RETURNED", "INTAKE_PROPOSED", "INTAKE_REJECTED"].includes(project.status) },
    { key: "decisions", label: "Schedule decisions", matches: (project: Project) => pendingDecisions(project) > 0 },
    { key: "risk", label: "Delivery risk", matches: (project: Project) => isActive(project) && (overdue(project) || ["AT_RISK", "CRITICAL"].includes(project.health)) },
    { key: "handover", label: "Support handover", matches: isHandover },
  ];
  const teamQueues = buildTeamQueue(personal ? [] : (projects.data ?? []), user?.id, now);
  const teamView = teamQueueViews.find((item) => item.key === view) ?? teamQueueViews[0];
  const searchTerm = teamSearch.trim().toLowerCase();
  const teamItems = teamQueues[teamView.key].filter(({ project }) =>
    `${project.project_number} ${project.name} ${names.get(project.project_manager_user_id) ?? ""}`.toLowerCase().includes(searchTerm));
  const teamPreview = teamItems.slice(0, teamLimit);
  const teamReasons = new Map(teamItems.map(({ project, reason }) => [project.id, reason]));
  const visible = personal
    ? assigned.filter(personalFilters.find((filter) => filter.key === view)?.matches ?? (() => true))
      .sort((left, right) => Number(needsAttention(right)) - Number(needsAttention(left))
        || (left.planned_end_date ?? "9999").localeCompare(right.planned_end_date ?? "9999"))
    : (teamBoard ? teamItems : teamPreview).map(({ project }) => project);
  const metrics = [
    { title: "Assigned projects", value: projects.data && assigned.length, icon: <FolderOpenOutlined />, color: "primary.main", filter: "mine" },
    { title: "Needs attention", value: projects.data && assigned.filter(needsAttention).length, icon: <WarningAmber />, color: "warning.main", filter: "attention" },
    { title: "Implementation intake", value: projects.data && assigned.filter(isIntake).length, icon: <AssignmentOutlined />, color: "info.main", filter: "intake" },
  ];

  const renderProject = (project: Project) => {
    const path = `/projects/${project.id}`;
    const reason = teamReasons.get(project.id);
    const waitingForImplementation = project.status === "AWAITING_IMPLEMENTATION_ACCEPTANCE";
    const action = view === "decisions" ? { label: "Open schedule decisions", path: `${path}/revisions` }
      : view === "due" ? { label: "Review schedule", path: `${path}/schedule` }
      : view === "risk" ? { label: "Review delivery risk", path: `${path}/register` }
      : isIntake(project) ? { label: "Review intake", path: `${path}/intake` }
      : isHandover(project) && hasPermission("handover.view") ? { label: "Open handover", path: `${path}/handover` }
      : overdue(project) ? { label: "Review schedule", path: `${path}/schedule` }
      : !personal && (project.health === "AT_RISK" || project.health === "CRITICAL") && isActive(project) && project.status !== "DRAFT"
        ? { label: "Review delivery risk", path: `${path}/register` }
      : { label: "Open project", path };
    return (
      <Paper key={project.id} variant="outlined" sx={{ p: 2, borderRadius: 3, minWidth: 0,
        borderInlineStartWidth: 4, borderInlineStartColor: needsAttention(project) ? "warning.main" : "primary.main" }}>
        <Stack gap={1.5} height="100%" sx={!personal && !teamBoard ? {
          display: "grid", alignItems: "center",
          gridTemplateColumns: { sm: "repeat(2, minmax(0, 1fr))", xl: "minmax(150px, 1.35fr) minmax(130px, 1fr) minmax(150px, 1fr) minmax(95px, 0.6fr) minmax(192px, 1.2fr)" },
        } : undefined}>
          <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start">
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary">{project.project_number}</Typography>
              <Typography component={teamBoard ? "h5" : "h4"} fontWeight={750} sx={{ overflowWrap: "anywhere" }}>{project.name}</Typography>
            </Box>
            {overdue(project) && <Chip size="small" color="warning" label="Overdue" />}
          </Stack>
          {!personal && <Stack gap={0.25}>
            {(reason || waitingForImplementation) && <Typography variant="body2" fontWeight={650}>
              {reason || "Waiting for Implementation acceptance"}
            </Typography>}
            <Typography variant="body2" color="text.secondary">
              Manager: {names.get(project.project_manager_user_id) ?? (options.isPending ? "Loading…" : "Name unavailable")}
            </Typography>
          </Stack>}
          <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
            <Chip size="small" variant="outlined" label={project.status.replaceAll("_", " ")} />
            {pendingDecisions(project) > 0 && <Chip size="small" variant="outlined" color="info" label={`${pendingDecisions(project)} pending schedule decisions`} />}
            {project.planned_end_date && <Stack direction="row" gap={0.5} alignItems="center" color="text.secondary">
              <CalendarTodayOutlined sx={{ fontSize: 14 }} />
              <Typography variant="caption">Due {project.planned_end_date}</Typography>
            </Stack>}
            {!personal && !project.planned_end_date && <Typography variant="caption" color="text.secondary">No planned finish</Typography>}
          </Stack>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="caption" color="text.secondary">{project.progress_percent}% complete</Typography>
            <LinearProgress aria-label={`Progress for ${project.name}`} variant="determinate"
              value={project.progress_percent} sx={{ mt: 0.5, height: 6, borderRadius: 5 }} />
          </Box>
          <Stack direction="row" gap={0.5} flexWrap="wrap">
            {personal ? (
              <Button size="small" component={Link} to={action.path} endIcon={<ArrowForward />}>{action.label}</Button>
            ) : (
              <>
                {action.path !== path && <Button size="small" variant="outlined" component={Link} to={action.path}>{action.label}</Button>}
                <Button size="small" component={Link} to={path} endIcon={<ArrowForward />}>Open project</Button>
                {action.path !== `${path}/schedule` && <Button size="small" component={Link} to={`${path}/schedule`}>Schedule</Button>}
              </>
            )}
          </Stack>
        </Stack>
      </Paper>
    );
  };

  return (
    <Stack gap={2} sx={{ width: "100%", minWidth: 0 }}>
      <ProjectPageHeader title={personal ? "My Project Work" : "Project Workspace"}
        description={personal ? "Assigned projects, decisions, and handovers." : "Team priorities and delivery across your project scope."}
        actions={hasPermission("project.create") && (
          <Button variant="contained" startIcon={<Add />} onClick={() => setWizardMode("new")} sx={{ flexShrink: 0 }}>
            New project
          </Button>
        )} />
      {projects.isError && <Alert severity="error" action={<Button onClick={() => projects.refetch()}>Retry</Button>}>{apiErrorMessage(projects.error)}</Alert>}
      {personal && <Box data-project-metrics sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" }, gap: 2 }}>
        {metrics.map((metric) => {
          const { title, value, icon, color } = metric;
          const filter = "filter" in metric ? metric.filter : undefined;
          return (
          <Paper key={title} variant="outlined" sx={{ borderRadius: 3, overflow: "hidden", borderColor: filter === view ? color : "divider" }}>
          <Box component={filter ? "button" : "div"} {...(filter ? { type: "button", "aria-pressed": filter === view, onClick: () => setView(filter) } : {})}
            sx={{ display: "block", width: "100%", textAlign: "start", p: 2.25, border: 0, bgcolor: "transparent",
              color: "text.primary", font: "inherit", cursor: filter ? "pointer" : "default",
              "&:hover": filter ? { bgcolor: "action.hover" } : undefined, "&:focus-visible": { outline: "2px solid", outlineOffset: -3 } }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
              <Typography color="text.secondary" variant="body2">{title}</Typography>
              <Avatar variant="rounded" sx={{ color, bgcolor: "action.selected", width: 36, height: 36 }}>{icon}</Avatar>
            </Stack>
            <Typography variant="h4" fontWeight={800} sx={{ mt: 1 }}>{value ?? "—"}</Typography>
          </Box>
          </Paper>
        );})}
      </Box>}
      <Paper variant="outlined" sx={{ borderRadius: 3, overflow: "hidden", minWidth: 0 }}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" gap={1} sx={{ p: 2 }}>
          <Typography variant="h6" component="h2" fontWeight={750}>{personal ? "My project queue" : "Team project queue"}</Typography>
          <Button component={Link} to="/projects" endIcon={<ArrowForward />}>Open portfolio</Button>
        </Stack>
          <Tabs value={view} onChange={(_, next: string) => selectQueue(next)} variant="scrollable"
            scrollButtons="auto" allowScrollButtonsMobile aria-label="Project queue views"
            sx={{ px: { xs: 0, sm: 1 }, borderBottom: 1, borderColor: "divider",
              "& .MuiTab-root": { minHeight: 48, textTransform: "none", fontWeight: 650 } }}>
            {(personal ? personalFilters : teamQueueViews.map(({ key, label }) => ({
              key, label: projects.data ? `${label} (${teamQueues[key].length})` : label,
            }))).map(({ key, label }) => (
              <Tab key={key} value={key} label={label} id={`project-queue-tab-${key}`} aria-controls="project-queue-panel" />
            ))}
          </Tabs>
        <Box role="tabpanel" id="project-queue-panel" aria-labelledby={`project-queue-tab-${view}`}>
        {!personal && <Box sx={{ px: { xs: 2, md: 2.5 }, py: 2 }}>
          <Typography component="h3" variant="h6" fontWeight={750}>{teamView.question}</Typography>
          <Typography variant="body2" color="text.secondary">{teamView.description}</Typography>
          <Stack direction={{ xs: "column", md: "row" }} alignItems={{ md: "center" }} gap={1.5} mt={2}>
            <ToggleButtonGroup size="small" exclusive value={teamBoard ? "board" : "list"} aria-label="Project layout"
              onChange={(_, next: "board" | "list" | null) => {
                if (next) changeTeamOption("layout", next);
              }}
              sx={{ flexShrink: 0, alignSelf: { xs: "flex-start", md: "auto" }, "& .MuiToggleButton-root": { px: 1.5, gap: 0.75, textTransform: "none" } }}>
              <ToggleButton value="board"><ViewKanbanOutlined fontSize="small" />Board</ToggleButton>
              <ToggleButton value="list"><ViewListOutlined fontSize="small" />List</ToggleButton>
            </ToggleButtonGroup>
            {teamBoard && <TextField select size="small" label="Group board by" value={groupBy}
              onChange={(event) => changeTeamOption("group", event.target.value)} sx={{ minWidth: 155 }}>
              <MenuItem value="stage">Workflow stage</MenuItem>
              <MenuItem value="manager">Project manager</MenuItem>
            </TextField>}
            <TextField size="small" label="Search projects" placeholder="Name, number, or manager" value={teamSearch}
              onChange={(event) => {
                setTeamSearch(event.target.value);
                setTeamLimit(teamPageSize);
              }}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> } }}
              sx={{ ml: { md: "auto" }, width: { xs: "100%", md: 285 } }} />
          </Stack>
        </Box>}
        {projects.isPending && <ProjectViewLoading label="Loading project queue" />}
        {personal && view === "decisions" && decisions.isPending && <LinearProgress aria-label="Loading schedule decisions" />}
        {personal && decisions.isError && (
          <Alert severity="warning" action={<Button onClick={() => decisions.refetch()}>Retry</Button>}>
            Schedule decision counts are unavailable.
          </Alert>
        )}
        {showWizardDraft && wizardDraft.isPending && <LinearProgress aria-label="Loading wizard draft" />}
        {showWizardDraft && wizardDraft.isError && (
          <Alert severity="warning" action={<Button onClick={() => wizardDraft.refetch()}>Retry</Button>}>
            The saved wizard draft could not be loaded.
          </Alert>
        )}
        {savedCheckpoint && (
          <Paper variant="outlined" sx={{ m: { xs: 1.5, md: 2 }, p: 2, borderRadius: 2.5 }}>
          <Stack direction={{ xs: "column", sm: "row" }} gap={1.5} alignItems={{ sm: "center" }}>
            <Avatar variant="rounded" sx={{ bgcolor: "action.selected", color: "primary.main" }}><AssignmentOutlined /></Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography fontWeight={750} sx={{ overflowWrap: "anywhere" }}>
                {savedCheckpoint.form?.name?.trim() || "Untitled project"}
              </Typography>
              <Typography variant="body2" color="text.secondary">Unfinished project setup</Typography>
            </Box>
            <Button variant="contained" endIcon={<ArrowForward />} onClick={() => setWizardMode("resume")}>Resume draft</Button>
          </Stack>
          </Paper>
        )}
        {projects.isSuccess && !visible.length && !savedCheckpoint
          && (!showWizardDraft || wizardDraft.isSuccess) && (view !== "decisions" || decisions.isSuccess) && (
          <ProjectViewEmpty title={personal ? (view === "attention" ? "No projects need attention right now." : "There are no projects in this view.")
            : searchTerm ? "No projects match your search in this view." : teamView.empty}
            action={searchTerm ? <Button size="small" onClick={() => setTeamSearch("")}>Clear project search</Button> : undefined} />
        )}
        {teamBoard && visible.length > 0 && (
          <ProjectTeamBoard key={view} projects={visible} managers={names} groupBy={groupBy}
            showEmptyStages={view === "all"} renderProject={renderProject} />
        )}
        {!teamBoard && visible.length > 0 && (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: personal ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)" },
            gap: 1.5, p: 2, bgcolor: "action.hover" }}>
            {visible.map(renderProject)}
          </Box>
        )}
        {!personal && !teamBoard && teamItems.length > teamLimit && (
          <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} sx={{ px: 2.5, py: 1.5 }}>
            <Typography variant="body2" color="text.secondary">Showing {teamPreview.length} of {teamItems.length} projects</Typography>
            <Button onClick={() => setTeamLimit((limit) => limit + teamPageSize)}>Show more</Button>
          </Stack>
        )}
        </Box>
      </Paper>
      {personal && <Stack gap={1.25} component="section" aria-label="Project Action Center"
        sx={{ p: { xs: 2, md: 3 }, border: 1, borderColor: "divider", borderRadius: 3, bgcolor: "background.paper" }}>
        <Typography variant="h6" component="h2" fontWeight={800}>Project Action Center</Typography>
        <Stack direction="row" gap={0.75} flexWrap="wrap">
          {actionTypes.map((kind) =>
            <Button key={kind} size="small" variant={kind === actionType ? "contained" : "outlined"}
              aria-pressed={kind === actionType} onClick={() => {
                window.localStorage.setItem(filterKey, kind);
                setParams((current) => {
                  const next = new URLSearchParams(current);
                  next.set("action", kind);
                  return next;
                }, { replace: true });
              }}>{kind}</Button>)}
        </Stack>
        {(projects.isPending || exceptions.isPending || decisions.isPending) && <LinearProgress aria-label="Loading project actions" />}
        {(exceptions.isError || decisions.isError) && <Alert severity="warning" action={<Button onClick={() => {
          void exceptions.refetch(); void decisions.refetch();
        }}>Retry</Button>}>Some project actions could not be loaded.</Alert>}
        {projects.isSuccess && exceptions.isSuccess && decisions.isSuccess
          && !actions.some((action) => actionType === "All actions" || action.kind === actionType)
          && <Typography color="text.secondary">No actions in this view.</Typography>}
        {actions.filter((action) => actionType === "All actions" || action.kind === actionType).map((action) =>
          <Stack key={action.key} direction={{ xs: "column", md: "row" }} alignItems={{ md: "center" }} gap={1}
            sx={{ py: 1, borderBottom: 1, borderColor: "divider" }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography fontWeight={700}>{action.title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {action.project.project_number} · {action.project.name}
              </Typography>
            </Box>
            <Chip size="small" variant="outlined" label={action.kind} sx={{ alignSelf: { xs: "start", md: "center" } }} />
            <Typography variant="body2">{options.data?.managers.find((manager) => manager.id === action.owner)?.name ?? `User #${action.owner}`}</Typography>
            <Typography variant="body2">{action.due ? `Due ${action.due}` : "No due date"}</Typography>
            <Button component={Link} to={action.path} endIcon={<ArrowForward />} size="small">Open</Button>
          </Stack>)}
      </Stack>}
      {wizardMode && <ProjectCreationWizard open resumeSavedDraft={wizardMode === "resume"}
        onClose={() => setWizardMode(null)} onCheckpointSaved={personal ? () => setView("draft") : undefined} onCreated={() => {
        void queryClient.invalidateQueries({ queryKey: ["projects"] });
        void queryClient.invalidateQueries({ queryKey: ["project-summary"] });
      }} />}
    </Stack>
  );
}
