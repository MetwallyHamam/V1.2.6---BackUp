import { describe, expect, it } from "vitest";
import { buildTeamQueue, type WorkspaceProject } from "../pages/projectTeamQueue";

const project = (id: number, fields: Partial<WorkspaceProject> = {}): WorkspaceProject => ({
  id,
  project_number: `P-${id}`,
  name: `Project ${id}`,
  status: "IN_EXECUTION",
  health: "ON_TRACK",
  progress_percent: 20,
  planned_end_date: null,
  project_manager_user_id: 7,
  ...fields,
});
const now = new Date(2026, 10, 27, 12);

describe("Project Workspace team queues", () => {
  it("prioritizes delivery exceptions and separates intake from handover", () => {
    const queues = buildTeamQueue([
      project(1, { status: "AWAITING_IMPLEMENTATION_ACCEPTANCE", project_manager_user_id: 8 }),
      project(2, { status: "INTAKE_RETURNED" }),
      project(3, { planned_end_date: "2026-11-26" }),
      project(4, { status: "SUPPORT_REVIEW" }),
      project(5, { status: "COMPLETED", health: "CRITICAL", planned_end_date: "2026-11-25" }),
      project(6, { status: "ON_HOLD" }),
    ], 7, now);
    const ids = (items: typeof queues.all) => items.map((item) => item.project.id);

    expect(ids(queues.priorities)).toEqual([3, 2, 6, 1, 4]);
    expect(ids(queues.attention)).toEqual([3, 2, 6]);
    expect(queues.attention[0].reason).toBe("Past planned finish");
    expect(ids(queues.intake)).toEqual([2, 1]);
    expect(ids(queues.handover)).toEqual([4]);
    expect(ids(queues.mine)).not.toContain(1);
    expect(ids(queues.all)).toContain(5);
  });

  it("sorts upcoming finishes by date and excludes drafts, overdue, and closed projects", () => {
    const queues = buildTeamQueue([
      project(1, { planned_end_date: "2026-12-11", health: "CRITICAL" }),
      project(2, { planned_end_date: "2026-11-27" }),
      project(3, { planned_end_date: "2026-12-12" }),
      project(4, { planned_end_date: "2026-11-26" }),
      project(5, { status: "DRAFT", planned_end_date: "2026-12-01", health: "AT_RISK" }),
      project(6, { status: "ARCHIVED", planned_end_date: "2026-12-02" }),
      project(7),
    ], 7, now);

    expect(queues.due.map(({ project }) => project.id)).toEqual([2, 1]);
    expect(queues.attention.map(({ project }) => project.id)).toEqual([4, 1]);
  });
});
