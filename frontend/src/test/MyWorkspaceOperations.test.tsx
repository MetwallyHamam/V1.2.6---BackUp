import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import { api } from "../api/client";
import { MyWorkspacePage } from "../pages/MyWorkspacePage";

const { auth } = vi.hoisted(() => ({ auth: { canTransition: true } }));

vi.mock("../auth/AuthContext", () => ({
  useAuth: () => ({
    user: { id: 3, full_name: "Assigned engineer", user_type: "EMPLOYEE" },
    hasPermission: (permission: string) =>
      permission === "internal_operation.view" ||
      (permission === "internal_operation.transition" && auth.canTransition),
  }),
}));

vi.mock("../api/client", () => ({
  api: { get: vi.fn(), patch: vi.fn() },
  apiErrorMessage: () => "Update failed",
}));

beforeEach(() => {
  vi.clearAllMocks();
  auth.canTransition = true;
  let status = "SCHEDULED";
  const yesterday = new Date(Date.now() - 86_400_000);
  vi.mocked(api.get).mockImplementation(async (path) => {
    if (path === "/internal-operations") {
      return { data: [{
        id: 4, title: "Weekly client meeting", client_name: "Alfa Scan",
        operation_type: "MEETING", status, assignees: [{ id: 3 }],
        starts_at: yesterday.toISOString(), ends_at: new Date(+yesterday + 4_800_000).toISOString(),
      }] };
    }
    if (path === "/tickets/support-assistant/preferences") return { data: { pinned_ticket_ids: [], custom_tabs: [] } };
    if (path.includes("/my-workspace/tickets")) return { data: { total: 0, items: [] } };
    return { data: [] };
  });
  vi.mocked(api.patch).mockImplementation(async (_path, data) => {
    status = (data as { status: string }).status;
    return { data: {} };
  });
});

function renderWorkspace() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><MyWorkspacePage /></MemoryRouter>
    </QueryClientProvider>,
  );
}

it("shows an overdue assigned meeting and completes it from My Workspace", async () => {
  renderWorkspace();
  expect(await screen.findByText("Weekly client meeting")).toBeInTheDocument();
  expect(screen.getByText("Overdue")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Details" })).toHaveAttribute("href", expect.stringContaining("operation_id=4"));
  fireEvent.click(screen.getByRole("button", { name: "Complete" }));
  await waitFor(() => expect(screen.queryByText("Weekly client meeting")).not.toBeInTheDocument());
  expect(api.patch).toHaveBeenCalledWith("/internal-operations/4", { status: "COMPLETED" }, expect.anything());
});

it("shows the operation without status controls for staff with view access only", async () => {
  auth.canTransition = false;
  renderWorkspace();
  expect(await screen.findByText("Weekly client meeting")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Complete" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Start work" })).not.toBeInTheDocument();
});
