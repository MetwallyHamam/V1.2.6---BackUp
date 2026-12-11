import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { api } from "../api/client";
import { ProjectWorkspaceOverview, type Project } from "../pages/ProjectWorkspacePage";

vi.mock("../auth/AuthContext", () => ({
  useAuth: () => ({
    user: { id: 7, user_type: "EMPLOYEE" },
    hasPermission: (permission: string) => [
      "client.view", "project.manage.assigned", "contract.view", "contract.manage",
    ].includes(permission),
  }),
}));
vi.mock("../api/client", () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
  apiErrorMessage: String,
}));

it("manages contracts and requests coverage for a delivery scope", async () => {
  const path = "/projects/3/delivery-scopes";
  const project: Project = {
    id: 3, name: "Clinic rollout", project_number: "003", description: null, status: "DRAFT",
    progress_percent: 0, row_version: 1, project_manager_user_id: 7,
  };
  const installation = {
    id: 8, name: "Clinic production", client_id: 1, branch_id: 2, product_id: 4,
    product_module_id: 5, environment_id: 6,
  };
  const contract = {
    id: 12, number: "W-012", name: "Clinic warranty", status: "DRAFT",
    start_date: "2026-12-01", end_date: "2027-11-30",
  };
  const nextContract = { id: 13, contract_number: "W-013", contract_status: "DRAFT" };
  const active = {
    ...contract, id: 14, number: "S-014", name: "Clinic support", status: "ACTIVE",
    future: true, coverage_status: "PARTIAL", overlaps: { "S-011": "2026-12-01" },
  };
  const coverageRequests: Record<string, unknown>[] = [];
  const rows: Record<string, unknown>[] = [];
  vi.mocked(api.get).mockImplementation(async (url) => ({
    data: url === path ? [...rows] : url === `${path}/options` ? {
      branch_required: true,
      clients: [{ id: 1, name: "Clinic" }],
      branches: [{ id: 2, name: "North branch", client_id: 1 }],
      products: [{ id: 4, name: "HIS" }],
      modules: [{ id: 5, name: "Registration", product_id: 4 }],
      environments: [{ id: 6, name: "Production" }],
      installations: [installation],
    } : url === `${path}/9/contract-options` ? [contract, active]
      : url === `${path}/9/coverage-requests` ? [...coverageRequests]
      : url === `${path}/9/warranty-draft-options` ? {
        dates: { start_date: "2027-01-01", end_date: "2027-12-31" },
        owners: [{ id: 7, name: "Contracts owner" }],
      }
      : url === "/sla-policies" ? [{ id: 16, name: "Warranty response", is_active: true, targets: [{}] }]
      : url === "/contract-types" ? [{ id: 3, name: "Warranty", code: "WARRANTY" }]
      : url === "/business-calendars" ? [{ id: 4, name: "Standard support" }]
      : { milestones: [] },
  }));
  vi.mocked(api.post).mockImplementation(async (url, body) => {
    if (url === `${path}/9/coverage-requests`) {
      const result = {
        id: 31, status: "PENDING", contract_number: active.number, requested_effective_from: "2026-12-12",
        reason: "Cover the North branch.",
      };
      coverageRequests.push(result);
      return { data: result };
    }
    if (url === `${path}/9/contract-draft`) {
      rows[0] = { ...rows[0], ...nextContract, id: 9, contract_id: nextContract.id };
      return { data: nextContract };
    }
    if (typeof body !== "object" || body === null) throw new Error("Expected a delivery scope payload");
    const result = { ...body, id: 9, kind: "CUSTOMER", client_name: "Clinic", installation_name: installation.name };
    rows.push(result);
    return { data: result };
  });
  vi.mocked(api.put).mockImplementation(async () => {
    rows[0] = {
      ...rows[0], contract_id: contract.id, contract_number: contract.number, contract_status: contract.status,
      contract_start_date: contract.start_date, contract_end_date: contract.end_date,
    };
    return { data: rows[0] };
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/projects/3"]}>
        <Routes>
          <Route path="/projects/:id" element={<Outlet context={project} />}>
            <Route index element={<ProjectWorkspaceOverview />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(await screen.findByText(/no delivery scopes available/i)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Add scope" }));
  const dialog = within(screen.getByRole("dialog", { name: "Add delivery scope" }));
  fireEvent.mouseDown(await dialog.findByRole("combobox", { name: /Customer/ }));
  fireEvent.click(await screen.findByRole("option", { name: "Clinic" }));
  expect(dialog.getByRole("button", { name: "Add scope" })).toBeDisabled();
  fireEvent.mouseDown(dialog.getByRole("combobox", { name: "Installation" }));
  fireEvent.click(await screen.findByRole("option", { name: installation.name }));
  expect(dialog.getByRole("combobox", { name: /Branch/ })).toHaveTextContent("North branch");
  expect(dialog.getByRole("combobox", { name: "Product" })).toHaveTextContent("HIS");
  fireEvent.click(dialog.getByRole("button", { name: "Add scope" }));
  expect(await screen.findByText(/Installation: Clinic production/)).toBeVisible();
  expect(api.post).toHaveBeenCalledWith(path, {
    client_id: 1, branch_id: 2, product_id: 4, product_module_id: 5, environment_id: 6, installation_id: 8,
  });
  fireEvent.click(screen.getByRole("button", { name: "Assign contract" }));
  const assignment = within(screen.getByRole("dialog", { name: "Assign delivery contract" }));
  const picker = assignment.getByRole("combobox", { name: "Contract" });
  await waitFor(() => expect(picker).not.toHaveAttribute("aria-disabled", "true"));
  fireEvent.mouseDown(picker);
  fireEvent.click(await screen.findByRole("option", { name: /Clinic warranty/ }));
  fireEvent.click(assignment.getByRole("button", { name: "Save" }));
  expect(await screen.findByRole("link", { name: "W-012" })).toHaveAttribute("href", "/contracts?contract_id=12");
  expect(screen.getByText(/2026-12-01 – 2027-11-30/)).toBeVisible();
  expect(api.put).toHaveBeenCalledWith(`${path}/9/contract`, {
    contract_id: 12, expected_contract_id: null,
  });
  fireEvent.click(screen.getByRole("button", { name: "Change contract" }));
  fireEvent.click(screen.getByRole("button", { name: "Create new draft" }));
  const draft = within(screen.getByRole("dialog", { name: "Create delivery contract draft" }));
  fireEvent.change(draft.getByLabelText("Contract number"), { target: { value: "W-013" } });
  fireEvent.change(draft.getByLabelText("Contract name"), { target: { value: "Branch warranty" } });
  for (const [field, label] of [
    ["Contract type", "Warranty"], ["Business calendar", "Standard support"],
    ["Warranty SLA", "Warranty response"], ["Renewal owner", "Contracts owner"],
  ]) {
    const select = draft.getByRole("combobox", { name: field });
    await waitFor(() => expect(select).not.toHaveAttribute("aria-disabled", "true"));
    fireEvent.mouseDown(select);
    fireEvent.click(await screen.findByRole("option", { name: label }));
  }
  expect(draft.getByLabelText("Start date")).toHaveValue("2027-01-01");
  expect(draft.getByLabelText("End date")).toHaveValue("2027-12-31");
  fireEvent.click(draft.getByRole("button", { name: "Create and link draft" }));
  expect(await screen.findByRole("link", { name: "W-013" })).toBeVisible();
  expect(api.post).toHaveBeenCalledWith(`${path}/9/contract-draft`, {
    contract_number: "W-013", name: "Branch warranty", contract_type_id: 3, calendar_id: 4,
    start_date: "2027-01-01", end_date: "2027-12-31", expected_contract_id: 12,
    sla_policy_id: 16, renewal_owner_user_id: 7,
  });
  fireEvent.click(screen.getByRole("button", { name: "Coverage requests" }));
  const coverage = within(screen.getByRole("dialog", { name: "Delivery coverage requests" }));
  const coveragePicker = coverage.getByRole("combobox", { name: "Contract to amend" });
  await waitFor(() => expect(coveragePicker).not.toHaveAttribute("aria-disabled", "true"));
  fireEvent.mouseDown(coveragePicker);
  fireEvent.click(await screen.findByRole("option", { name: /Clinic support.*Future term.*Partial scope coverage.*Overlaps S-011/ }));
  fireEvent.change(coverage.getByLabelText("Requested effective date"), { target: { value: "2026-12-12" } });
  fireEvent.change(coverage.getByRole("textbox", { name: "Reason for coverage change" }), {
    target: { value: "Cover the North branch." },
  });
  fireEvent.click(coverage.getByRole("button", { name: "Submit for review" }));
  expect(await coverage.findByText("S-014 · PENDING")).toBeVisible();
  expect(api.post).toHaveBeenCalledWith(`${path}/9/coverage-requests`, {
    contract_id: 14, effective_from: "2026-12-12", reason: "Cover the North branch.",
  });
});
