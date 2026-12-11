export type WorkspaceProject = {
  id: number;
  project_number: string;
  name: string;
  status: string;
  health: string;
  progress_percent: number;
  planned_end_date: string | null;
  project_manager_user_id: number;
};

const intakeResponses = new Set(["INTAKE_RETURNED", "INTAKE_PROPOSED", "INTAKE_REJECTED"]);
const handoverStatuses = new Set(["DELIVERY_REVIEW", "HANDOVER_PREPARATION", "HANDOVER_PENDING", "READINESS_REVIEW", "SUPPORT_REVIEW", "STABILIZATION"]);
const closedStatuses = new Set(["COMPLETED", "CANCELLED", "ARCHIVED"]);

export const isIntake = (project: WorkspaceProject) =>
  project.status === "INTAKE" || project.status === "AWAITING_IMPLEMENTATION_ACCEPTANCE" || intakeResponses.has(project.status);
export const isHandover = (project: WorkspaceProject) => handoverStatuses.has(project.status);
export const isActive = (project: WorkspaceProject) => !closedStatuses.has(project.status);

export const projectStages = [
  { label: "Planning", color: "text.secondary", statuses: ["DRAFT", "PLANNING"] },
  { label: "Implementation intake", color: "info.main", statuses: ["INTAKE", "AWAITING_IMPLEMENTATION_ACCEPTANCE", ...intakeResponses] },
  { label: "Delivery", color: "primary.main", statuses: ["READY_FOR_EXECUTION", "IN_EXECUTION", "ACTIVE"] },
  { label: "Support handover", color: "secondary.main", statuses: [...handoverStatuses] },
  { label: "On hold", color: "warning.main", statuses: ["ON_HOLD"] },
  { label: "Closed", color: "success.main", statuses: [...closedStatuses] },
] as const;

export function projectStage(project: WorkspaceProject) {
  return projectStages.find((stage) => stage.statuses.some((status) => status === project.status))?.label ?? "Other";
}

export const teamQueueViews = [
  { key: "priorities", label: "Team priorities", question: "What should we look at first?",
    description: "Projects with overdue or at-risk delivery, intake decisions, upcoming finishes, or handover work.",
    empty: "No visible projects match these priority signals." },
  { key: "attention", label: "Needs attention", question: "What needs intervention?",
    description: "Overdue, at-risk, critical, and on-hold projects, plus intake responses for the project team to review.",
    empty: "No visible projects need intervention." },
  { key: "intake", label: "Intake", question: "Where are we waiting on intake?",
    description: "See which projects are waiting for Implementation and which have a response for the project team.",
    empty: "No visible projects are in Implementation intake." },
  { key: "due", label: "Due soon", question: "Which projects are due in the next 14 days?",
    description: "Projects with a planned finish from today through the next 14 days, ordered by finish date.",
    empty: "No active, non-draft projects have a planned finish in this window." },
  { key: "handover", label: "Handover", question: "What is moving toward Support?",
    description: "Projects in delivery review, handover preparation, Support review, or stabilization.",
    empty: "No visible projects are in the handover stages." },
  { key: "mine", label: "My projects", question: "Which projects do I manage?",
    description: "Projects assigned to you as project manager.",
    empty: "You are not the manager of any visible projects." },
  { key: "all", label: "All visible", question: "What is in our project scope?",
    description: "All projects you can access, including drafts and completed projects.",
    empty: "No projects are visible in your scope." },
] as const;

type TeamQueueView = (typeof teamQueueViews)[number]["key"];

export function buildTeamQueue(projects: WorkspaceProject[], userId: number | undefined, now: Date) {
  const today = now.toLocaleDateString("sv-SE");
  const end = new Date(now);
  end.setDate(end.getDate() + 14);
  const horizon = end.toLocaleDateString("sv-SE");
  const items = projects.map((project) => {
    const active = isActive(project) && project.status !== "DRAFT";
    const due = active && project.planned_end_date !== null && project.planned_end_date >= today && project.planned_end_date <= horizon;
    const overdue = active && project.planned_end_date !== null && project.planned_end_date < today;
    const critical = active && project.health === "CRITICAL";
    const risk = active && project.health === "AT_RISK";
    const onHold = project.status === "ON_HOLD";
    const response = intakeResponses.has(project.status);
    const reason = overdue ? "Past planned finish" : critical ? "Critical delivery health"
      : response ? "Implementation response needs review" : risk ? "Delivery flagged at risk"
      : onHold ? "Delivery on hold" : due ? "Planned finish within 14 days" : null;
    const rank = overdue || critical ? 0 : response ? 1 : risk || onHold ? 2
      : due ? 3 : isIntake(project) ? 4 : isHandover(project) ? 5 : 6;
    return { project, reason, rank, due };
  });
  const byEndDate = (left: (typeof items)[number], right: (typeof items)[number]) =>
    (left.project.planned_end_date ?? "9999").localeCompare(right.project.planned_end_date ?? "9999")
    || left.project.project_number.localeCompare(right.project.project_number);
  items.sort((left, right) => left.rank - right.rank || byEndDate(left, right));
  const queues = {
    priorities: items.filter((item) => item.rank < 6),
    attention: items.filter((item) => item.rank < 3),
    intake: items.filter(({ project }) => isIntake(project)),
    due: items.filter((item) => item.due).sort(byEndDate),
    handover: items.filter(({ project }) => isHandover(project)),
    mine: items.filter(({ project }) => project.project_manager_user_id === userId),
    all: items,
  } satisfies Record<TeamQueueView, typeof items>;
  return queues;
}
