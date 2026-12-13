import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import { ImplementationWorkspacePage } from "../pages/ImplementationWorkspacePage";

const state = vi.hoisted(() => ({ permissions: new Set<string>(), get: vi.fn() }));
vi.mock("../auth/AuthContext", () => ({ useAuth: () => ({ hasPermission: (permission: string) => state.permissions.has(permission) }) }));
vi.mock("../api/client", () => ({ api: { get: state.get }, apiErrorMessage: String }));

function mount(permissions: string[]) {
  state.permissions = new Set(permissions);
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter><ImplementationWorkspacePage /></MemoryRouter>
  </QueryClientProvider>);
}

afterEach(() => state.get.mockReset());

test("filters an engineer's assigned tasks and keeps team data behind its permissions", async () => {
  state.get.mockResolvedValue({ data: [
    { id: 1, project_id: 8, task_number: "T-1", title: "Validate worklist", status: "IN_PROGRESS", planned_end_date: "2000-01-01" },
    { id: 2, project_id: 8, task_number: "T-2", title: "Configure modality", status: "READY", planned_end_date: null },
  ] });
  mount(["implementation.task.view", "project.portfolio.view", "project_handover.view"]);
  expect(await screen.findByText("Validate worklist")).toBeVisible();
  expect(screen.getByRole("link", { name: "Project handovers" })).toHaveAttribute("href", "/project-handovers");
  fireEvent.click(screen.getByRole("button", { name: /^Overdue tasks/ }));
  expect(screen.queryByText("Configure modality")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Open task T-1" })).toHaveAttribute("href", "/projects/8/work-packages?item=task-1");
  expect(screen.queryByRole("tab", { name: "Capacity" })).not.toBeInTheDocument();
  expect(state.get).toHaveBeenCalledTimes(1);
});

test("shows delivery progress and capacity to managers and filters projects by team", async () => {
  state.get.mockImplementation(async (path: string) => ({ data: {
    "/projects/assignment-requests/inbox": [{ id: 9, project_id: 1, project_name: "North Clinic", project_number: "PRJ-1", status: "PENDING" }],
    "/project-tasks/team-delivery": [
      { project_id: 1, project_number: "PRJ-1", name: "North Clinic", team_name: "Delivery East", status: "IN_PROGRESS", progress_percent: 65 },
      { project_id: 2, project_number: "PRJ-2", name: "South Clinic", team_name: "Delivery West", status: "IN_PROGRESS", progress_percent: 36 },
    ],
    "/project-tasks/capacity-plan": { week_starts: ["2026-12-13"], teams: [
      { team_id: 1, team_name: "Delivery East", member_count: 1,
        weeks: [{ week_start: "2026-12-13", planned_minutes: 3000, capacity_minutes: 2400, overbooked: true }] },
    ], unassigned_projects: [] },
  }[path] }));
  mount(["project.assignment.respond"]);
  expect(await screen.findByRole("link", { name: "Review" })).toHaveAttribute("href", "/implementation-intake?project=1");
  fireEvent.click(screen.getByRole("tab", { name: "Team delivery" }));
  expect(await screen.findByRole("progressbar", { name: "North Clinic progress" })).toHaveAttribute("aria-valuenow", "65");
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Delivery team" }));
  fireEvent.click(await screen.findByRole("option", { name: "Delivery East" }));
  expect(screen.queryByText("South Clinic")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: "Capacity" }));
  const table = await screen.findByRole("table", { name: "Team capacity by week" });
  expect(within(table).getByText("125%")).toBeVisible();
});
