import { AccessTime, AccountTreeOutlined, ArrowForward, CalendarTodayOutlined, WarningAmberOutlined } from "@mui/icons-material";
import {
  Box, Button, ButtonBase, Chip, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TablePagination, TableRow, Typography,
} from "@mui/material";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { isActive, isHandover, isIntake, projectStage, projectStages, type WorkspaceProject } from "../pages/projectTeamQueue";

type EffortSplit = {
  owning_department_minutes: number;
  other_department_minutes: number;
  unknown_department_minutes: number;
};
type EffortProject = WorkspaceProject & EffortSplit & {
  owning_department_id: number;
  minutes: number;
  intake_requests_sent: number;
  opened_in_period: boolean;
  completed_in_period: boolean;
};
export type ProjectEffortReport = {
  snapshot_date: string;
  period_start: string;
  period_end: string;
  scope: { global_scope: boolean };
  projects: EffortProject[];
  weeks: (EffortSplit & { week_start: string })[];
};

const hours = (minutes: number) => `${(minutes / 60).toLocaleString(undefined, { maximumFractionDigits: 1 })} h`;
const splits = [
  { key: "owning_department_minutes", label: "Owning department", color: "primary.main" },
  { key: "other_department_minutes", label: "Other departments", color: "info.main" },
  { key: "unknown_department_minutes", label: "Department unavailable", color: "text.disabled" },
] as const;
const total = (split: EffortSplit) => splits.reduce((sum, { key }) => sum + split[key], 0);

function Panel({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <Paper component="section" aria-label={title} variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 3, minWidth: 0 }}>
      <Typography component="h2" variant="h6" fontWeight={750}>{title}</Typography>
      <Typography variant="body2" color="text.secondary" mb={2}>{subtitle}</Typography>
      {children}
    </Paper>
  );
}

export function ProjectEffortDashboard({ report, managers, departments, canOpenProjects, canOpenHandover }: {
  report: ProjectEffortReport;
  managers: ReadonlyMap<number, string>;
  departments: ReadonlyMap<number, string>;
  canOpenProjects: boolean;
  canOpenHandover: boolean;
}) {
  const [selection, setSelection] = useState("all");
  const [page, setPage] = useState(0);
  const select = (key: string) => {
    setSelection((current) => current === key ? "all" : key);
    setPage(0);
  };
  const open = report.projects.filter(isActive);
  const overdue = (project: EffortProject) => project.status !== "DRAFT" && Boolean(project.planned_end_date && project.planned_end_date < report.snapshot_date);
  const needsAttention = (project: EffortProject) => isActive(project) && project.status !== "DRAFT" && (
    overdue(project) || ["CRITICAL", "AT_RISK"].includes(project.health)
    || ["ON_HOLD", "INTAKE_RETURNED", "INTAKE_PROPOSED", "INTAKE_REJECTED"].includes(project.status)
  );
  const activeIntake = open.filter(isIntake);
  const elevated = open.filter(needsAttention);
  const logged = report.projects.reduce((sum, project) => sum + project.minutes, 0);
  const ownerLogged = report.projects.reduce((sum, project) => sum + project.owning_department_minutes, 0);
  const stageCounts = [...projectStages.filter((stage) => stage.label !== "Closed"),
    { label: "Other", color: "text.secondary" }].map(({ label, color }) => ({
    label, color, count: open.filter((project) => projectStage(project) === label).length,
  })).filter(({ count }) => count > 0);
  const peakStage = Math.max(1, ...stageCounts.map(({ count }) => count));
  const peakWeek = Math.max(1, ...report.weeks.map(total));
  const widgets = [
    { key: "open", title: "Open projects", value: open.length, detail: "Current workload", icon: <AccountTreeOutlined fontSize="small" />, color: "primary.main" },
    { key: "attention", title: "Need attention", value: elevated.length, detail: "Late, at risk, held, or intake response", icon: <WarningAmberOutlined fontSize="small" />, color: "warning.main" },
    { key: "intake", title: "In Implementation intake", value: activeIntake.length, detail: "Waiting or awaiting follow-up", icon: <CalendarTodayOutlined fontSize="small" />, color: "info.main" },
    { key: "logged", title: "Recorded effort", value: logged ? hours(logged) : "0 h", detail: `${hours(ownerLogged)} logged by owning departments`, icon: <AccessTime fontSize="small" />, color: "secondary.main" },
  ];
  const matchingProjects = report.projects.filter((project) => {
    switch (selection) {
      case "open": return isActive(project);
      case "attention": return needsAttention(project);
      case "intake": return isIntake(project);
      case "logged": return project.minutes > 0;
      default: return selection === "all" || (isActive(project) && projectStage(project) === selection);
    }
  }).sort((left, right) => Number(needsAttention(right)) - Number(needsAttention(left))
    || right.minutes - left.minutes || left.project_number.localeCompare(right.project_number));
  const pageSize = 8;
  const safePage = Math.min(page, Math.max(0, Math.ceil(matchingProjects.length / pageSize) - 1));
  const activity = [
    { label: "Projects opened", count: report.projects.filter((project) => project.opened_in_period).length },
    { label: "Intake requests sent", count: report.projects.reduce((sum, project) => sum + project.intake_requests_sent, 0) },
    { label: "Projects completed", count: report.projects.filter((project) => project.completed_in_period).length },
  ];

  return (
    <Stack gap={2}>
      <Stack direction={{ xs: "column", sm: "row" }} gap={0.75} alignItems={{ sm: "center" }}>
        <Chip size="small" variant="outlined" label={`Workload as of ${report.snapshot_date}`} />
        <Chip size="small" variant="outlined" label={`Effort and activity · ${report.period_start} to ${report.period_end}`} />
        <Typography variant="caption" color="text.secondary">
          {report.scope.global_scope ? "Company-authorized projects" : "Projects in your authorized reporting scope"}
        </Typography>
      </Stack>
      <Box data-project-metrics sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" }, gap: 1.5 }}>
        {widgets.map((widget) => (
          <Paper key={widget.key} variant="outlined" sx={{ borderRadius: 3, borderColor: selection === widget.key ? widget.color : "divider" }}>
            <ButtonBase onClick={() => select(widget.key)} aria-pressed={selection === widget.key} aria-controls="project-effort-rows"
              sx={{ display: "block", borderRadius: 3, width: "100%", height: "100%", p: 2, textAlign: "start",
                "&:hover": { bgcolor: "action.hover" }, "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main" } }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
                <Typography variant="body2" fontWeight={700}>{widget.title}</Typography>
                <Box sx={{ color: widget.color, display: "flex" }}>{widget.icon}</Box>
              </Stack>
              <Typography variant="h4" fontWeight={800} my={0.5}>{widget.value}</Typography>
              <Typography variant="caption" color="text.secondary">{widget.detail}</Typography>
            </ButtonBase>
          </Paper>
        ))}
      </Box>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) minmax(0, 1.55fr)" } }}>
        <Panel title="What are we working on?" subtitle="Open projects by current workflow stage. Select a bar to view the projects.">
          {!stageCounts.length && <Typography variant="body2" color="text.secondary">No open projects in this scope.</Typography>}
          <Stack gap={0.75}>
            {stageCounts.map(({ label, count, color }) => (
              <ButtonBase key={label} aria-pressed={selection === label} aria-controls="project-effort-rows" onClick={() => select(label)}
                sx={{ display: "block", p: 0.75, borderRadius: 1.5, textAlign: "start",
                  bgcolor: selection === label ? "action.selected" : "transparent",
                  "&:hover": { bgcolor: "action.hover" }, "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main" } }}>
                <Stack direction="row" justifyContent="space-between" gap={1}>
                  <Typography variant="body2">{label}</Typography>
                  <Typography variant="body2" fontWeight={750}>{count}</Typography>
                </Stack>
                <Box aria-hidden sx={{ height: 9, mt: 0.5, borderRadius: 2, bgcolor: "action.hover" }}>
                  <Box sx={{ width: `${count / peakStage * 100}%`, height: "100%", borderRadius: 2, bgcolor: color }} />
                </Box>
              </ButtonBase>
            ))}
          </Stack>
        </Panel>
        <Panel title="Where did the time go?" subtitle="Recorded project hours by week and the logger’s current primary department.">
          {logged === 0 ? <Typography variant="body2" color="text.secondary">No completed time logs in this period. Project activity is shown below.</Typography> : <>
            <Stack direction="row" gap={1.5} flexWrap="wrap" mb={1.5}>
              {splits.map(({ key, label, color }) => (
                <Stack key={key} direction="row" gap={0.5} alignItems="center">
                  <Box sx={{ width: 9, height: 9, borderRadius: 0.5, bgcolor: color }} />
                  <Typography variant="caption">{label}</Typography>
                </Stack>
              ))}
            </Stack>
            <Box role="region" aria-label="Weekly recorded hours" tabIndex={0} sx={{ overflowX: "auto", maxWidth: "100%" }}>
              <Stack direction="row" gap={1} sx={{ minWidth: "max-content", pb: 0.5 }}>
                {report.weeks.map((week) => (
                  <Stack key={week.week_start} sx={{ minWidth: 56, flex: 1 }} alignItems="center" gap={0.5}
                    aria-label={`Week of ${week.week_start}. ${splits.map(({ key, label }) => `${label}: ${hours(week[key])}`).join(". ")}`}>
                    <Typography variant="caption" fontWeight={750}>{hours(total(week))}</Typography>
                    <Stack justifyContent="flex-end" sx={{ height: 100, width: "70%", bgcolor: "action.hover", overflow: "hidden", borderRadius: 1 }}>
                      {splits.map(({ key, color }) => <Box key={key} sx={{ height: `${week[key] / peakWeek * 100}%`, bgcolor: color }} />)}
                    </Stack>
                    <Typography variant="caption" color="text.secondary">{week.week_start.slice(5)}</Typography>
                  </Stack>
                ))}
              </Stack>
            </Box>
          </>}
        </Panel>
      </Box>
      <Panel title="What moved forward?" subtitle="Recorded project events in the selected period. These are counts of work, separate from logged time.">
        <Stack direction={{ xs: "column", sm: "row" }} gap={1.5}>
          {activity.map(({ label, count }) => (
            <Box key={label} sx={{ flex: 1, p: 1.5, bgcolor: "action.hover", borderRadius: 2 }}>
              <Typography variant="h5" fontWeight={800}>{count}</Typography>
              <Typography variant="body2" color="text.secondary">{label}</Typography>
            </Box>
          ))}
        </Stack>
      </Panel>
      <Box id="project-effort-rows">
      <Panel title="Which projects account for the work?" subtitle={selection === "all"
        ? "Current status and period effort by project. Projects needing attention appear first."
        : `Showing ${widgets.find((widget) => widget.key === selection)?.title ?? selection}.`}>
        {selection !== "all" && <Button onClick={() => select(selection)} size="small" sx={{ mb: 1 }}>Show all projects</Button>}
        {matchingProjects.length ? <>
          <TableContainer>
            <Table size="small" aria-label="Project effort breakdown" sx={{ minWidth: 760 }}>
              <TableHead><TableRow sx={{ bgcolor: "action.hover" }}>
                <TableCell>Project</TableCell><TableCell>Stage / status</TableCell><TableCell>Manager / department</TableCell>
                <TableCell>Planned finish</TableCell><TableCell align="right">Logged hours</TableCell><TableCell>Next action</TableCell>
              </TableRow></TableHead>
              <TableBody>{matchingProjects.slice(safePage * pageSize, (safePage + 1) * pageSize).map((project) => {
                const action = isIntake(project) ? { path: "/intake", label: "Review intake" }
                  : isHandover(project) && canOpenHandover ? { path: "/handover", label: "Review handover" }
                  : overdue(project) ? { path: "/schedule", label: "Review schedule" }
                  : needsAttention(project) ? { path: "/register", label: "Review risks" }
                  : { path: "", label: "Open project" };
                return <TableRow key={project.id} hover>
                  <TableCell component="th" scope="row">
                    <Typography fontWeight={750}>{project.name}</Typography>
                    <Typography variant="caption" color="text.secondary">{project.project_number}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{projectStage(project)}</Typography>
                    <Typography variant="caption" color="text.secondary">{project.status.toLowerCase().replaceAll("_", " ")}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{managers.get(project.project_manager_user_id) ?? "Manager unavailable"}</Typography>
                    <Typography variant="caption" color="text.secondary">{departments.get(project.owning_department_id) ?? "Department unavailable"}</Typography>
                  </TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    <Typography variant="body2" color={isActive(project) && overdue(project) ? "error.main" : undefined}>
                      {project.planned_end_date ?? "Not scheduled"}
                    </Typography>
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                    <Typography variant="body2" fontWeight={700}>{hours(project.minutes)}</Typography>
                    <Typography variant="caption" color="text.secondary">{hours(project.owning_department_minutes)} owning dept.</Typography>
                  </TableCell>
                  <TableCell>{canOpenProjects && <Button size="small" component={Link}
                    to={`/projects/${project.id}${action.path}`} endIcon={<ArrowForward fontSize="small" />} sx={{ textTransform: "none" }}>
                    {action.label}
                  </Button>}</TableCell>
                </TableRow>;
              })}</TableBody>
            </Table>
          </TableContainer>
          <TablePagination component="div" count={matchingProjects.length} page={safePage} rowsPerPage={pageSize}
            rowsPerPageOptions={[]} onPageChange={(_, next) => setPage(next)} />
        </> : <Typography variant="body2" color="text.secondary">No projects match this selection.</Typography>}
      </Panel>
      </Box>
    </Stack>
  );
}
