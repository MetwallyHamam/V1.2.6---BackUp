import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { api } from "../api/client";
import { ContractCoverageRequestsPage } from "../pages/ContractCoverageRequestsPage";

vi.mock("../api/client", () => ({
  api: { get: vi.fn(), post: vi.fn() },
  apiErrorMessage: String,
}));

it("reviews a scoped coverage request from the Contracts queue", async () => {
  const request = {
    id: 8, contract_id: 21, contract_number: "SUP-21", project_id: 6, project_name: "Clinic rollout",
    client_name: "Clinic", branch_name: "New branch", product_name: "ERP",
    reason: "Extend support to the new branch.", requested_effective_from: "2026-12-12",
  };
  vi.mocked(api.get).mockImplementation(async (path) => ({
    data: path.endsWith("/overlap")
      ? { effective_from: "2026-12-12", contract_numbers: ["SUP-19"] }
      : [request],
  }));
  vi.mocked(api.post).mockImplementation(async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] });
    return { data: { ...request, status: "APPROVED" } };
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter><ContractCoverageRequestsPage /></MemoryRouter>
    </QueryClientProvider>,
  );
  expect(await screen.findByText("New branch · ERP")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Approve coverage" }));
  const dialog = within(screen.getByRole("dialog", { name: "Approve delivery coverage" }));
  expect(await dialog.findByText(/overlaps this request.*SUP-19/)).toBeVisible();
  fireEvent.change(dialog.getByRole("textbox", { name: "Review note" }), {
    target: { value: "Approved for the new branch." },
  });
  fireEvent.click(dialog.getByRole("button", { name: "Confirm approval" }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith("/contracts/delivery-coverage-requests/8/decision", {
    decision: "APPROVED", note: "Approved for the new branch.",
  }));
  expect(await screen.findByText("No pending requests.")).toBeVisible();
  vi.mocked(api.get).mockImplementation(async (path) => ({
    data: path === "/contracts/unassigned-delivery-scopes" ? [{
      ...request, id: 15, branch_name: "Unassigned branch",
    }] : [],
  }));
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Request status" }));
  fireEvent.click(await screen.findByRole("option", { name: "Contract unassigned" }));
  expect(await screen.findByText("Unassigned branch · ERP")).toBeVisible();
  expect(screen.getByRole("link", { name: "Open project" })).toHaveAttribute("href", "/projects/6");
});
