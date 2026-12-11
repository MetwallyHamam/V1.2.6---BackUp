import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it } from "vitest";
import { ProjectEffortDashboard, type ProjectEffortReport } from "../components/ProjectEffortDashboard";

const project: ProjectEffortReport["projects"][number] = {
  id: 1, project_number: "P-001", name: "Hospital rollout", status: "IN_EXECUTION", health: "AT_RISK",
  progress_percent: 40, planned_end_date: "2026-11-20", project_manager_user_id: 7, owning_department_id: 9,
  minutes: 150, owning_department_minutes: 90, other_department_minutes: 60, unknown_department_minutes: 0,
  intake_requests_sent: 1, opened_in_period: true, completed_in_period: false,
};

it("shows recorded time separately from activity and filters the project breakdown", () => {
  render(
    <MemoryRouter>
      <ProjectEffortDashboard report={{
        snapshot_date: "2026-11-27", period_start: "2026-11-01", period_end: "2026-11-27", scope: { global_scope: false },
        projects: [project, { ...project, id: 2, project_number: "P-002", name: "New draft", status: "DRAFT", health: "ON_TRACK",
          minutes: 0, owning_department_minutes: 0, other_department_minutes: 0, intake_requests_sent: 0 }],
        weeks: [{ week_start: "2026-11-16", owning_department_minutes: 90, other_department_minutes: 60, unknown_department_minutes: 0 }],
      }} managers={new Map([[7, "Project manager"]])} departments={new Map([[9, "Project Management"]])}
        canOpenProjects canOpenHandover={false} />
    </MemoryRouter>,
  );
  expect(screen.getByRole("button", { name: /Recorded effort.*2.5 h.*1.5 h/ })).toBeVisible();
  expect(screen.getByRole("region", { name: "Weekly recorded hours" })).toBeVisible();
  expect(within(screen.getByRole("region", { name: "What moved forward?" })).getByText("Intake requests sent")).toBeVisible();
  const table = within(screen.getByRole("table", { name: "Project effort breakdown" }));
  expect(table.getByText("New draft")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Need attention/ }));
  expect(table.queryByText("New draft")).not.toBeInTheDocument();
  expect(table.getByRole("link", { name: "Review schedule" })).toHaveAttribute("href", "/projects/1/schedule");
});
