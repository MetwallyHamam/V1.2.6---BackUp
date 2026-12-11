import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { ProjectManagementPage } from "../pages/ProjectManagementPage";
import { ProjectsPage } from "../pages/ProjectsPage";
import { ProjectWorkPackagesPage } from "../pages/ProjectWorkPackagesPage";
import { ProjectWorkspacePage } from "../pages/ProjectWorkspacePage";

vi.mock("../auth/AuthContext", () => ({
  useAuth: () => ({ user: { id: 7 }, hasPermission: () => false }),
}));
vi.mock("../api/client", () => ({
  api: {
    get: vi.fn(async (path: string) => {
      const projects = [
        { id: 1, project_number: "P-001", name: "Clinic rollout", status: "AWAITING_IMPLEMENTATION_ACCEPTANCE",
          health: "ON_TRACK", progress_percent: 0, planned_end_date: null, project_manager_user_id: 7 },
        { id: 2, project_number: "P-002", name: "Upgrade", status: "IN_EXECUTION",
          health: "AT_RISK", progress_percent: 30, planned_end_date: null, project_manager_user_id: 8 },
      ];
      if (path === "/projects/options") return {
        data: { clients: [], managers: [{ id: 7, name: "Delivery lead" }, { id: 8, name: "Portfolio lead" }] },
      };
      if (path === "/projects/1") return { data: projects[0] };
      if (path === "/projects/1/plan") return {
        data: { milestones: [{ id: 19, name: "Readiness checkpoint", status: "PENDING", due_date: null }] },
      };
      return { data: projects };
    }),
  },
  apiErrorMessage: String,
}));

it("groups the priority board by stage or manager and shares search with the list", async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ProjectManagementPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  const board = within(await screen.findByRole("region", { name: "Project board" }));
  const intake = within(board.getByRole("region", { name: "Implementation intake" }));
  expect(intake.getByText("Clinic rollout")).toBeVisible();
  expect(intake.getByRole("link", { name: "Review intake" })).toHaveAttribute("href", "/projects/1/intake");
  expect(within(board.getByRole("region", { name: "Delivery" })).getByText("Upgrade")).toBeVisible();

  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Group board by" }));
  fireEvent.click(await screen.findByRole("option", { name: "Project manager" }));
  expect(within(await board.findByRole("region", { name: "Delivery lead" })).getByText("Clinic rollout")).toBeVisible();

  fireEvent.change(screen.getByRole("textbox", { name: "Search projects" }), { target: { value: "P-002" } });
  expect(board.queryByText("Clinic rollout")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "List" }));
  expect(screen.queryByRole("region", { name: "Project board" })).not.toBeInTheDocument();
  expect(screen.getByText("Upgrade")).toBeVisible();
  expect(screen.queryByText("Clinic rollout")).not.toBeInTheDocument();
});

it("gives the portfolio list and backlog different layouts and scope", async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter><ProjectsPage /></MemoryRouter>
    </QueryClientProvider>,
  );

  const list = within(await screen.findByRole("table", { name: "Project portfolio" }));
  expect(list.getByText("Clinic rollout")).toBeVisible();
  expect(list.getByText("Upgrade")).toBeVisible();
  fireEvent.click(screen.getByRole("tab", { name: "Backlog" }));
  const backlog = within(await screen.findByRole("region", { name: "Planning backlog" }));
  expect(within(backlog.getByRole("region", { name: "Awaiting acceptance" })).getByText("Clinic rollout")).toBeVisible();
  expect(backlog.queryByText("Upgrade")).not.toBeInTheDocument();
  expect(screen.queryByRole("table", { name: "Project portfolio" })).not.toBeInTheDocument();
});

it("shows project views together and opens the same milestone details from the board", async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/projects/1/work-packages"]}>
        <Routes>
          <Route path="projects/:id" element={<ProjectWorkspacePage />}>
            <Route path="work-packages" element={<ProjectWorkPackagesPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

  const nav = within(await screen.findByRole("navigation", { name: "Project views" }));
  expect(nav.getByRole("link", { name: "Overview" })).toBeVisible();
  expect(nav.getByRole("link", { name: "Work packages" })).toHaveAttribute("aria-current", "page");
  expect(nav.getByRole("link", { name: "Schedule" })).toBeVisible();
  expect(nav.getByRole("link", { name: "Intake" })).toBeVisible();
  expect(nav.queryByRole("link", { name: "Support handover" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Board" }));
  const board = within(await screen.findByRole("region", { name: "Work package board" }));
  fireEvent.click(board.getByRole("link", { name: "Readiness checkpoint" }));
  expect(within(await screen.findByRole("region", { name: "Work package details" }))
    .getByRole("heading", { name: "Readiness checkpoint" })).toBeVisible();
});
