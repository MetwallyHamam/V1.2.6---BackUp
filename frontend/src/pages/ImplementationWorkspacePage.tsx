import {
  ArrowForward, AssignmentOutlined, BarChartOutlined, CalendarMonthOutlined, ChevronRight,
  FactCheckOutlined, GroupsOutlined, InboxOutlined, Search, WarningAmberOutlined,
} from "@mui/icons-material";
import {
  Alert, Box, Button, ButtonBase, Chip, Divider, InputAdornment, LinearProgress, MenuItem,
  Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs,
  TextField, ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { serverDateInput } from "../utils/serverTime";

type Intake = { id: number; project_id: number; project_number: string; project_name: string; status: string };
type Task = { id: number; project_id: number; task_number: string; title: string; status: string; planned_end_date: string | null };
type DeliveryProject = {
  project_id: number; project_number: string; name: string; status: string; progress_percent: number;
  team_name: string | null; start_date: string | null; end_date: string | null;
};
type CapacityPlan = {
  week_starts: string[];
  teams: Array<{ team_id: number; team_name: string; member_count: number; weeks: Array<{
    week_start: string; planned_minutes: number; capacity_minutes: number; overbooked: boolean;
  }> }>;
  unassigned_projects: Array<{ project_id: number; project_number: string; name: string; start_date: string | null; end_date: string | null }>;
};
type View = "overview" | "delivery" | "capacity";
type DueFilter = "all" | "soon" | "overdue";

const miniDate = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
const statusColors = { BLOCKED: "error", REVIEW: "warning", IN_PROGRESS: "info", COMPLETED: "success", DELIVERED: "success" } as const;
const panelSx = { minWidth: 0, overflow: "hidden", borderRadius: "16px" };
const rowSx = {
  px: { xs: 2, md: 2.5 }, py: 1.45, borderTop: 1, borderColor: "divider",
  transition: "background-color 150ms ease", "&:hover": { bgcolor: "action.hover" },
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
};
const dateLabel = (value: string) => miniDate.format(new Date(`${value}T00:00:00Z`));
const statusLabel = (value: string) => value === "REVIEW" ? "Ready for review" : value.toLowerCase().replaceAll("_", " ");
const workLink = (task: Task) => `/projects/${task.project_id}/work-packages?item=task-${task.id}`;

function Status({ value }: { value: string }) {
  return <Chip size="small" variant="outlined" label={statusLabel(value)}
    color={statusColors[value as keyof typeof statusColors] ?? "default"} sx={{ textTransform: "capitalize", flexShrink: 0, justifySelf: "start" }} />;
}

function PanelHeading({ title, icon, action }: { title: string; icon?: ReactNode; action?: ReactNode }) {
  return <Stack direction={{ xs: "column", sm: "row" }} gap={1} alignItems={{ sm: "center" }} justifyContent="space-between"
    sx={{ px: { xs: 2, md: 2.5 }, py: 1.8 }}>
    <Stack direction="row" alignItems="center" gap={1} sx={{ "& > svg": { color: "primary.main", fontSize: 20 } }}>
      {icon}<Typography component="h2" variant="h6" fontWeight={750}>{title}</Typography>
    </Stack>
    {action}
  </Stack>;
}

function QueueMessage({ pending, error, empty }: { pending: boolean; error: unknown; empty?: string }) {
  if (pending) return <LinearProgress aria-label="Loading dashboard data" />;
  if (error) return <Alert severity="error" sx={{ m: 2 }}>{apiErrorMessage(error)}</Alert>;
  return empty ? <Typography color="text.secondary" variant="body2" sx={{ px: 2.5, pb: 2.5 }}>{empty}</Typography> : null;
}

function TaskRow({ task, today, link }: { task: Task; today: string; link: boolean }) {
  const overdue = !!task.planned_end_date && task.planned_end_date < today;
  return <Stack direction="row" gap={1.5} alignItems="center" sx={rowSx}>
    <Box sx={{ minWidth: 0, flex: 1 }}>
      <Typography variant="body2" fontWeight={750} sx={{ overflowWrap: "anywhere" }}>{task.title}</Typography>
      <Typography variant="caption" color={overdue ? "error.main" : "text.secondary"}>
        {task.task_number}{task.planned_end_date && ` · ${overdue ? "Overdue" : "Due"} ${dateLabel(task.planned_end_date)}`}
      </Typography>
    </Box>
    <Status value={task.status} />
    {link && <Button component={Link} to={workLink(task)} size="small" aria-label={`Open task ${task.task_number}`}
      sx={{ minWidth: 32, px: 0.5 }}><ChevronRight fontSize="small" /></Button>}
  </Stack>;
}

function CapacityTable({ plan }: { plan: CapacityPlan }) {
  const currentWeek = plan.week_starts[0];
  return <TableContainer role="region" aria-label="Eight-week capacity forecast" tabIndex={0} sx={{ borderTop: 1, borderColor: "divider" }}>
    <Table size="small" sx={{ width: "100%", minWidth: 930 }} aria-label="Team capacity by week">
      <TableHead>
        <TableRow sx={{ bgcolor: "action.hover" }}>
          <TableCell sx={{ position: "sticky", insetInlineStart: 0, bgcolor: "background.paper", zIndex: 1, minWidth: 145 }}>Team</TableCell>
          {plan.week_starts.map(week => <TableCell key={week} component="th" scope="col"
            sx={{ minWidth: 96, color: week === currentWeek ? "primary.main" : "text.secondary", fontWeight: 750 }}>
            {dateLabel(week)}
          </TableCell>)}
        </TableRow>
      </TableHead>
      <TableBody>
        {plan.teams.map(team => <TableRow key={team.team_id}>
          <TableCell component="th" scope="row" sx={{ position: "sticky", insetInlineStart: 0, bgcolor: "background.paper", zIndex: 1 }}>
            <Typography variant="body2" fontWeight={750}>{team.team_name}</Typography>
            <Typography variant="caption" color="text.secondary">{team.member_count} {team.member_count === 1 ? "member" : "members"}</Typography>
          </TableCell>
          {plan.week_starts.map(start => {
            const week = team.weeks.find(item => item.week_start === start);
            if (!week) return <TableCell key={start}>—</TableCell>;
            const percent = week.capacity_minutes ? Math.round(week.planned_minutes / week.capacity_minutes * 100) : null;
            const color = week.overbooked ? "error" : (percent ?? 0) >= 80 ? "warning" : "primary";
            return <TableCell key={start} sx={{ p: 0.7 }}>
              <Box sx={theme => ({ borderRadius: "8px", px: 0.9, py: 0.7, bgcolor: alpha(theme.palette[color].main, week.planned_minutes ? 0.11 : 0.035) })}>
                <Typography variant="body2" fontWeight={800} color={week.overbooked ? "error.main" : "text.primary"}>
                  {percent === null ? "No capacity" : `${percent}%`}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
                  {Math.round(week.planned_minutes / 60)} / {Math.round(week.capacity_minutes / 60)} h
                </Typography>
              </Box>
            </TableCell>;
          })}
        </TableRow>)}
      </TableBody>
    </Table>
  </TableContainer>;
}

export function ImplementationWorkspacePage() {
  const { hasPermission } = useAuth();
  const canReviewIntake = hasPermission("project.assignment.respond");
  const canViewTasks = hasPermission("implementation.task.view");
  const canReviewTasks = hasPermission("implementation.task.review");
  const canViewDelivery = canReviewIntake || hasPermission("implementation.task.assign");
  const canOpenProject = hasPermission("project.portfolio.view");
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedView = searchParams.get("view");
  const view: View = requestedView === "delivery" || requestedView === "capacity" ? requestedView : "overview";
  const setView = (next: View) => setSearchParams(params => {
    const updated = new URLSearchParams(params);
    if (next === "overview") updated.delete("view");
    else updated.set("view", next);
    return updated;
  }, { replace: true });
  const [due, setDue] = useState<DueFilter>("all");
  const [search, setSearch] = useState("");
  const [team, setTeam] = useState("");
  const inbox = useQuery({
    queryKey: ["implementation-intake"], enabled: canReviewIntake,
    queryFn: async () => (await api.get<Intake[]>("/projects/assignment-requests/inbox")).data,
  });
  const work = useQuery({
    queryKey: ["implementation-my-work"], enabled: canViewTasks,
    queryFn: async () => (await api.get<Task[]>("/project-tasks/my-work")).data,
  });
  const attention = useQuery({
    queryKey: ["implementation-delivery-attention"], enabled: canReviewTasks,
    queryFn: async () => (await api.get<Task[]>("/project-tasks/delivery-attention")).data,
  });
  const delivery = useQuery({
    queryKey: ["implementation-team-delivery"], enabled: canViewDelivery,
    queryFn: async () => (await api.get<DeliveryProject[]>("/project-tasks/team-delivery")).data,
  });
  const capacity = useQuery({
    queryKey: ["implementation-capacity-plan"], enabled: canViewDelivery,
    queryFn: async () => (await api.get<CapacityPlan>("/project-tasks/capacity-plan")).data,
  });
  const today = serverDateInput();
  const nextWeek = new Date(Date.parse(today) + 7 * 86_400_000).toISOString().slice(0, 10);
  const pending = (inbox.data ?? []).filter(request => request.status === "PENDING");
  const tasks = [...(work.data ?? [])].sort((left, right) =>
    (left.planned_end_date ?? "9999-12-31").localeCompare(right.planned_end_date ?? "9999-12-31"));
  const overdue = tasks.filter(task => task.planned_end_date && task.planned_end_date < today);
  const upcoming = tasks.filter(task => task.planned_end_date && task.planned_end_date >= today && task.planned_end_date <= nextWeek);
  const visibleTasks = due === "overdue" ? overdue : due === "soon" ? upcoming : tasks;
  const projects = delivery.data ?? [];
  const teamNames = [...new Set(projects.flatMap(project => project.team_name ? [project.team_name] : []))].sort();
  const term = search.trim().toLowerCase();
  const visibleProjects = projects.filter(project => (!team ||
    (team === "unassigned" ? !project.team_name : project.team_name === team))
    && (!term || [project.name, project.project_number, project.team_name].some(value => value?.toLowerCase().includes(term))));
  const overbooked = capacity.data?.teams.reduce((count, item) =>
    count + item.weeks.filter(week => week.overbooked).length, 0);
  const metrics = [
    ...(canViewTasks ? [
      { label: "Assigned tasks", value: work.isSuccess ? tasks.length : null, icon: <AssignmentOutlined />, choose: () => { setView("overview"); setDue("all"); } },
      { label: "Overdue tasks", value: work.isSuccess ? overdue.length : null, icon: <CalendarMonthOutlined />, choose: () => { setView("overview"); setDue("overdue"); } },
    ] : []),
    ...(canReviewTasks ? [{
      label: "Need review or blocked", value: attention.data ? attention.data.length === 30 ? "30+" : attention.data.length : null,
      icon: <WarningAmberOutlined />, choose: () => {
        setView("overview");
        requestAnimationFrame(() => {
          const panel = document.getElementById("implementation-delivery-attention");
          panel?.focus({ preventScroll: true });
          panel?.scrollIntoView?.({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        });
      },
    }] : []),
    ...(canViewDelivery ? [
      { label: "Projects in delivery", value: delivery.data ? projects.length === 50 ? "50+" : projects.length : null,
        icon: <GroupsOutlined />, choose: () => setView("delivery") },
      { label: "Overbooked team weeks", value: overbooked ?? null, icon: <BarChartOutlined />, choose: () => setView("capacity") },
    ] : []),
  ];
  const activeView = canViewDelivery ? view : "overview";

  return (
    <Stack spacing={2.5} sx={{ width: "100%", minWidth: 0 }}>
      <Box component="header" sx={theme => ({
        px: { xs: 2, md: 3 }, py: { xs: 2.2, md: 2.7 }, borderRadius: "16px",
        bgcolor: theme.palette.mode === "dark" ? "#162b40" : "#14324b", color: "#fff",
        borderInlineStart: 4, borderInlineStartColor: "#40c2bd",
      })}>
        <Stack direction={{ xs: "column", md: "row" }} gap={2} alignItems={{ md: "center" }} justifyContent="space-between">
          <Box>
            <Typography component="h1" variant="h4" sx={{ fontWeight: 800, letterSpacing: "-0.035em", fontSize: { xs: "1.45rem", md: "2rem" } }}>
              Implementation Workspace
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5, color: "#c4d6e4" }}>Assigned work, delivery progress, and team capacity</Typography>
          </Box>
          <Stack direction="row" gap={1} flexWrap="wrap" sx={{ "& .MuiButton-outlined": {
            color: "#fff", borderColor: "rgba(255,255,255,.48)", "&:hover": { bgcolor: "rgba(255,255,255,.1)", borderColor: "#fff" },
          } }}>
            {hasPermission("project_handover.view") && <Button component={Link} to="/project-handovers" variant="outlined" startIcon={<FactCheckOutlined />}>Project handovers</Button>}
            {hasPermission("analytics.implementation.view") && <Button component={Link} to="/implementation-analytics" variant="outlined" startIcon={<BarChartOutlined />}>Implementation dashboard</Button>}
          </Stack>
        </Stack>
      </Box>

      {!!metrics.length && <Paper variant="outlined" sx={{ ...panelSx, display: "grid",
        gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: `repeat(${metrics.length}, minmax(0, 1fr))` } }}>
        {metrics.map(metric => <ButtonBase key={metric.label} onClick={metric.choose}
          sx={theme => ({ display: "block", textAlign: "start", px: { xs: 1.6, sm: 2.2 }, py: 1.7,
            borderInlineEnd: `1px solid ${theme.palette.divider}`,
            borderTop: { xs: `1px solid ${theme.palette.divider}`, md: 0 },
            "&:nth-of-type(-n+2)": { borderTop: 0 }, "&:nth-of-type(2n)": { borderInlineEnd: { xs: 0, md: `1px solid ${theme.palette.divider}` } },
            "&:last-child": { borderInlineEnd: 0, gridColumn: { xs: metrics.length % 2 ? "1 / -1" : "auto", md: "auto" } },
            "&:hover, &.Mui-focusVisible": { bgcolor: "action.hover" } })}>
          <Stack direction="row" gap={0.75} alignItems="center" sx={{ color: "text.secondary", "& svg": { fontSize: 17 } }}>
            {metric.icon}<Typography variant="caption" fontWeight={600}>{metric.label}</Typography>
          </Stack>
          <Typography variant="h5" fontWeight={800} sx={{ mt: 0.4, fontVariantNumeric: "tabular-nums" }}>{metric.value ?? "—"}</Typography>
        </ButtonBase>)}
      </Paper>}

      {canViewDelivery && <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Tabs value={activeView} onChange={(_, next: View) => setView(next)} aria-label="Implementation workspace views"
          variant="scrollable" scrollButtons="auto">
          <Tab value="overview" label="Overview" id="implementation-tab-overview" aria-controls="implementation-view" />
          <Tab value="delivery" label="Team delivery" id="implementation-tab-delivery" aria-controls="implementation-view" />
          <Tab value="capacity" label="Capacity" id="implementation-tab-capacity" aria-controls="implementation-view" />
        </Tabs>
      </Box>}
      <Box id="implementation-view" role={canViewDelivery ? "tabpanel" : undefined}
        aria-labelledby={canViewDelivery ? `implementation-tab-${activeView}` : undefined}>
        {activeView === "overview" && (
          <Box sx={{ display: "grid", alignItems: "start", gap: 2,
            gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: canViewTasks && (canReviewTasks || canReviewIntake) ? "minmax(0, 1.6fr) minmax(0, 1fr)" : "minmax(0, 1fr)" } }}>
            {canViewTasks && <Paper variant="outlined" sx={panelSx}>
              <PanelHeading title="My assigned tasks" icon={<AssignmentOutlined />} />
              <Box sx={{ px: { xs: 2, md: 2.5 }, pb: 1.6 }}>
                <ToggleButtonGroup size="small" exclusive value={due} aria-label="Task due date filter"
                  onChange={(_, value: DueFilter | null) => { if (value) setDue(value); }}>
                  <ToggleButton value="all">All</ToggleButton>
                  <ToggleButton value="soon">Next 7 days</ToggleButton>
                  <ToggleButton value="overdue">Overdue</ToggleButton>
                </ToggleButtonGroup>
              </Box>
              <QueueMessage pending={work.isPending} error={work.error} empty={work.isSuccess && !visibleTasks.length
                ? due === "all" ? "No active assigned tasks." : "No tasks match this due-date filter." : undefined} />
              {visibleTasks.map(task => <TaskRow key={task.id} task={task} today={today} link={canOpenProject} />)}
            </Paper>}
            {(canReviewTasks || canReviewIntake) && <Stack spacing={2}>
              {canReviewTasks && <Paper component="section" id="implementation-delivery-attention" tabIndex={-1}
                aria-label="Delivery attention" variant="outlined" sx={{ ...panelSx, scrollMarginTop: 85 }}>
                <PanelHeading title="Delivery attention" icon={<WarningAmberOutlined />} />
                <QueueMessage pending={attention.isPending} error={attention.error} empty={attention.isSuccess && !attention.data.length
                  ? "No blocked tasks or tasks awaiting review." : undefined} />
                {(attention.data ?? []).map(task => <TaskRow key={task.id} task={task} today={today} link={canViewTasks && canOpenProject} />)}
                {attention.data?.length === 30 && <Typography variant="caption" color="text.secondary" sx={{ display: "block", px: 2.5, py: 1.4 }}>
                  Showing the first 30 tasks by planned finish.
                </Typography>}
              </Paper>}
              {canReviewIntake && <Paper variant="outlined" sx={panelSx}>
                <PanelHeading title="Pending intake" icon={<InboxOutlined />} action={
                  <Button component={Link} to="/implementation-intake" size="small" endIcon={<ArrowForward fontSize="small" />}>Open queue</Button>} />
                <QueueMessage pending={inbox.isPending} error={inbox.error} empty={inbox.isSuccess && !pending.length ? "No pending intake requests." : undefined} />
                {pending.slice(0, 5).map(item => <Stack key={item.id} direction="row" gap={1} alignItems="center" sx={rowSx}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" fontWeight={750} sx={{ overflowWrap: "anywhere" }}>{item.project_name}</Typography>
                    <Typography variant="caption" color="text.secondary">{item.project_number}</Typography>
                  </Box>
                  <Button component={Link} to={`/implementation-intake?project=${item.project_id}`} size="small">Review</Button>
                </Stack>)}
                {pending.length > 5 && <Typography variant="caption" color="text.secondary" sx={{ display: "block", px: 2.5, py: 1.4 }}>
                  Showing 5 of {pending.length} pending requests.
                </Typography>}
              </Paper>}
            </Stack>}
          </Box>
        )}
        {activeView === "delivery" && <Paper variant="outlined" sx={panelSx}>
          <PanelHeading title="Team delivery" icon={<GroupsOutlined />} />
          <Stack direction={{ xs: "column", sm: "row" }} gap={1} sx={{ px: { xs: 2, md: 2.5 }, pb: 2 }}>
            <TextField size="small" label="Search delivery projects" value={search} onChange={event => setSearch(event.target.value)}
              sx={{ flex: 1 }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> } }} />
            <TextField select size="small" label="Delivery team" value={team} onChange={event => setTeam(event.target.value)} sx={{ minWidth: 180 }}>
              <MenuItem value="">All teams</MenuItem><MenuItem value="unassigned">Unassigned</MenuItem>
              {teamNames.map(name => <MenuItem key={name} value={name}>{name}</MenuItem>)}
            </TextField>
          </Stack>
          <QueueMessage pending={delivery.isPending} error={delivery.error} empty={delivery.isSuccess && !visibleProjects.length
            ? projects.length ? "No projects match these filters." : "No accepted projects in your delivery scope." : undefined} />
          {visibleProjects.map(project => <Box key={project.project_id} sx={{ ...rowSx, display: "grid", gap: 1.5,
            alignItems: "center", gridTemplateColumns: { xs: "minmax(0, 1fr) auto", md: "minmax(0, 2fr) auto minmax(130px, 1fr) auto" } }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" fontWeight={750} sx={{ overflowWrap: "anywhere" }}>{project.name}</Typography>
              <Typography variant="caption" color="text.secondary">
                {project.project_number} · {project.team_name ?? "Team unassigned"}
                {project.start_date && ` · Starts ${dateLabel(project.start_date)}`}
                {project.end_date && ` · Due ${dateLabel(project.end_date)}`}
              </Typography>
            </Box>
            <Status value={project.status} />
            <Stack direction="row" gap={1} alignItems="center">
              <LinearProgress variant="determinate" value={Math.min(100, Math.max(0, project.progress_percent))}
                aria-label={`${project.name} progress`} sx={{ flex: 1, minWidth: 35, height: 6, borderRadius: 5 }} />
              <Typography variant="caption" fontWeight={750} sx={{ fontVariantNumeric: "tabular-nums" }}>{project.progress_percent}%</Typography>
            </Stack>
            {canViewTasks && canOpenProject && <Button component={Link} to={`/projects/${project.project_id}/execution`} size="small">Open plan</Button>}
          </Box>)}
          {projects.length === 50 && <Typography variant="caption" color="text.secondary" sx={{ display: "block", px: 2.5, py: 1.4 }}>
            Showing the first 50 accepted projects. Filters apply to this list.
          </Typography>}
        </Paper>}
        {activeView === "capacity" && <Paper variant="outlined" sx={panelSx}>
          <PanelHeading title="Capacity planning" icon={<CalendarMonthOutlined />} action={
            <Button component={Link} to="/implementation-intake?view=queue" size="small" endIcon={<ArrowForward fontSize="small" />}>Assign queued work</Button>} />
          <Typography variant="body2" color="text.secondary" sx={{ px: { xs: 2, md: 2.5 }, pb: 1.5 }}>
            Eight-week forecast. Each active team member contributes 40 hours per week.
          </Typography>
          <QueueMessage pending={capacity.isPending} error={capacity.error} empty={capacity.isSuccess && !capacity.data.teams.length
            ? "No active delivery teams are available in your scope." : undefined} />
          {!!capacity.data?.teams.length && <CapacityTable plan={capacity.data} />}
          {!!capacity.data?.unassigned_projects.length && <>
            <Divider />
            <PanelHeading title="Projects without a team" />
            {capacity.data.unassigned_projects.map(project => (
              <Stack key={project.project_id} direction="row" gap={1} justifyContent="space-between" alignItems="center" sx={rowSx}>
                <Box>
                  <Typography variant="body2" fontWeight={750}>{project.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{project.project_number}{project.end_date && ` · Due ${dateLabel(project.end_date)}`}</Typography>
                </Box>
                <Button component={Link} to={`/implementation-intake?view=queue&project=${project.project_id}`} size="small">Assign team</Button>
              </Stack>
            ))}
          </>}
        </Paper>}
      </Box>
    </Stack>
  );
}
